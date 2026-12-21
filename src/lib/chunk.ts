import type { ExtractedPage } from "./extract";

export type Chunk = { content: string; section: string | null; page: number | null };

const TARGET = 1100; // characters per chunk (~275 tokens)
const OVERLAP = 180;

/** Heuristic heading detection: markdown headings, numbered titles ("2.1 Congés"), or short title-like lines. */
function headingOf(line: string): string | null {
  const l = line.trim();
  if (!l || l.length > 110) return null;
  const md = l.match(/^#{1,6}\s+(.+)$/);
  if (md) return md[1].trim();
  if (/^(article|section|chapitre|chapter|titre|partie)\s+[\w.]+/i.test(l)) return l;
  if (/^(\d+(\.\d+)*\.?|[IVX]+\.)\s+\p{Lu}/u.test(l) && !/[.;:]$/.test(l)) return l;
  if (l.length <= 60 && l === l.toUpperCase() && /\p{L}{3,}/u.test(l)) return l;
  return null;
}

export function chunkPages(pages: ExtractedPage[]): Chunk[] {
  const chunks: Chunk[] = [];
  let section: string | null = null;

  for (const p of pages) {
    // Paragraph-level units carrying their section. Headings are detected line by line
    // (PDF text often has no blank lines between paragraphs).
    const units: { text: string; section: string | null }[] = [];
    let para: string[] = [];
    const flushPara = () => {
      const t = para.join("\n").trim();
      if (t) units.push({ text: t, section });
      para = [];
    };
    for (const line of p.text.split("\n")) {
      const h = headingOf(line);
      if (h) {
        flushPara();
        section = h;
      } else if (!line.trim()) flushPara();
      else para.push(line);
    }
    flushPara();

    let buf = "";
    let bufSection: string | null = units[0]?.section ?? section;
    const flush = () => {
      const c = buf.trim();
      if (c.length > 20) chunks.push({ content: c, section: bufSection, page: p.page });
      buf = c.length > OVERLAP ? c.slice(-OVERLAP).replace(/^\S*\s/, "") : "";
    };

    for (const u of units) {
      if (u.section !== bufSection && buf.trim()) {
        flush();
        buf = "";
      }
      bufSection = u.section;
      // Hard-split very long paragraphs on sentence boundaries.
      const pieces = u.text.length > TARGET ? splitLong(u.text) : [u.text];
      for (const piece of pieces) {
        if ((buf + "\n\n" + piece).length > TARGET && buf.trim()) flush();
        buf = buf ? `${buf}\n\n${piece}` : piece;
      }
    }
    if (buf.trim()) {
      const c = buf.trim();
      if (c.length > 20) chunks.push({ content: c, section: bufSection, page: p.page });
    }
  }
  return chunks;
}

function splitLong(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const out: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + " " + s).length > TARGET && cur) {
      out.push(cur);
      cur = s;
    } else cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  // Fallback for text without punctuation.
  return out.flatMap((o) => (o.length > TARGET * 1.5 ? o.match(new RegExp(`[\\s\\S]{1,${TARGET}}`, "g")) ?? [o] : [o]));
}
