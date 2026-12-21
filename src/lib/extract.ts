import "server-only";

export type ExtractedPage = { page: number | null; text: string };
export type Extraction = { pages: ExtractedPage[]; pageCount: number | null };

export function extensionOf(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

/** Extracts plain text from PDF, DOCX, TXT/MD, CSV and XLSX files. */
export async function extractText(fileName: string, data: Buffer): Promise<Extraction> {
  const ext = extensionOf(fileName);
  switch (ext) {
    case "pdf": {
      // pdfjs-dist v4 legacy build: runs on Node 20+ without a browser.
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const doc = await pdfjs.getDocument({ data: new Uint8Array(data), isEvalSupported: false, useSystemFonts: true }).promise;
      const pages: ExtractedPage[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const content = await (await doc.getPage(i)).getTextContent();
        const text = content.items
          .map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : "") : ""))
          .join("");
        pages.push({ page: i, text: normalize(text) });
      }
      await doc.destroy();
      if (!pages.some((p) => p.text.trim()))
        throw new Error("Aucun texte trouvé dans ce PDF (document scanné ? L'OCR n'est pas encore pris en charge).");
      return { pages, pageCount: doc.numPages };
    }
    case "docx": {
      const mammoth = await import("mammoth");
      // Convert to markdown-ish text keeping headings so sections can be detected.
      const { value: html } = await mammoth.convertToHtml({ buffer: data });
      const text = html
        .replace(/<h([1-6])[^>]*>/g, (_, l) => `\n\n${"#".repeat(Number(l))} `)
        .replace(/<\/h[1-6]>/g, "\n\n")
        .replace(/<li[^>]*>/g, "\n- ")
        .replace(/<\/(p|li|tr)>/g, "\n")
        .replace(/<(td|th)[^>]*>/g, " | ")
        .replace(/<br\s*\/?>/g, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, " ");
      return { pages: [{ page: null, text: normalize(text) }], pageCount: null };
    }
    case "txt":
    case "md":
      return { pages: [{ page: null, text: normalize(data.toString("utf8")) }], pageCount: null };
    case "csv": {
      return { pages: [{ page: null, text: csvToText(data.toString("utf8"), "CSV") }], pageCount: null };
    }
    case "xlsx": {
      const ExcelJS = (await import("exceljs")).default;
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(data as unknown as ArrayBuffer);
      const parts: string[] = [];
      wb.eachSheet((sheet) => {
        const rows: string[][] = [];
        sheet.eachRow({ includeEmpty: false }, (row) => {
          const values = (row.values as unknown[]).slice(1).map(cellText);
          rows.push(values);
        });
        parts.push(rowsToText(rows, sheet.name));
      });
      return { pages: [{ page: null, text: parts.join("\n\n") }], pageCount: null };
    }
    default:
      throw new Error(`Format de fichier non pris en charge : .${ext}`);
  }
}

function cellText(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("result" in o) return cellText(o.result);
    if ("text" in o) return String(o.text);
    if ("richText" in o && Array.isArray(o.richText)) return o.richText.map((r: { text: string }) => r.text).join("");
    if ("hyperlink" in o) return String(o.hyperlink);
  }
  return String(v);
}

function parseCsv(input: string): string[][] {
  const sep = (input.split("\n")[0].match(/;/g)?.length ?? 0) > (input.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && input[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

function csvToText(input: string, title: string) {
  return rowsToText(parseCsv(input), title);
}

/** Tabular data becomes "Header: value" lines so each row is meaningful on its own once chunked. */
function rowsToText(rows: string[][], title: string) {
  if (!rows.length) return "";
  const [header, ...body] = rows;
  const lines = [`## ${title}`];
  if (!body.length) return [...lines, header.join(" | ")].join("\n");
  for (const r of body) {
    lines.push(
      header
        .map((h, i) => (r[i]?.trim() ? `${h.trim() || `Colonne ${i + 1}`}: ${r[i].trim()}` : ""))
        .filter(Boolean)
        .join(" ; "),
    );
  }
  return lines.join("\n");
}

function normalize(t: string) {
  return t
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
