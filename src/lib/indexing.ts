import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { chunkPages } from "./chunk";
import { describeAIError, embed, getAIConfig, userError } from "./ai";
import { extractText, type ExtractedPage } from "./extract";
import { readFile } from "./storage";

const PAGE_BREAK = "\f";

export function serializePages(pages: ExtractedPage[]) {
  // Page numbers are implicit (1..n) for paginated formats.
  return pages.map((p) => p.text).join(PAGE_BREAK);
}

function deserializePages(text: string, paginated: boolean): ExtractedPage[] {
  if (!paginated) return [{ page: null, text }];
  return text.split(PAGE_BREAK).map((t, i) => ({ page: i + 1, text: t }));
}

/**
 * Re-indexes the latest version of a document:
 * extracted text → chunks → embeddings (pgvector). Always company-scoped.
 * Knowledge updates never require retraining: the model reads fresh passages at question time.
 */
export async function indexDocument(companyId: string, documentId: string) {
  const db = await getDb();
  const doc = await db.query.documents.findFirst({
    where: and(eq(schema.documents.id, documentId), eq(schema.documents.companyId, companyId)),
  });
  if (!doc) throw new Error("Document introuvable");
  const version = await db.query.documentVersions.findFirst({
    where: and(eq(schema.documentVersions.documentId, documentId), eq(schema.documentVersions.companyId, companyId)),
    orderBy: desc(schema.documentVersions.version),
  });
  if (!version?.extractedText) {
    await db
      .update(schema.documents)
      .set({ indexStatus: "failed", indexError: "Aucun texte extrait pour ce document." })
      .where(eq(schema.documents.id, documentId));
    return;
  }

  await db
    .update(schema.documents)
    .set({ indexStatus: "processing", indexError: null, updatedAt: new Date() })
    .where(eq(schema.documents.id, documentId));

  try {
    const pages = deserializePages(version.extractedText, version.pageCount != null);
    const chunks = chunkPages(pages);

    // Replace previous chunks (embeddings cascade).
    await db.delete(schema.documentChunks).where(eq(schema.documentChunks.documentId, documentId));
    const inserted = chunks.length
      ? await db
          .insert(schema.documentChunks)
          .values(
            chunks.map((c, i) => ({
              companyId,
              documentId,
              versionId: version.id,
              chunkIndex: i,
              content: c.content,
              section: c.section,
              page: c.page,
              tokenEstimate: Math.ceil(c.content.length / 4),
            })),
          )
          .returning({ id: schema.documentChunks.id })
      : [];

    await db
      .update(schema.documents)
      .set({ chunkCount: inserted.length })
      .where(eq(schema.documents.id, documentId));

    if (!inserted.length) throw userError("Le document ne contient pas assez de texte exploitable.");

    const cfg = await getAIConfig(companyId);
    // Prefix with document context so passages stay meaningful in isolation.
    const inputs = chunks.map(
      (c) => `Document: ${doc.name}${c.section ? `\nSection: ${c.section}` : ""}\n\n${c.content}`,
    );
    const vectors = await embed(cfg, inputs);
    const rows = inserted.map((c, i) => ({
      companyId,
      documentId,
      chunkId: c.id,
      model: cfg.embeddingModel,
      embedding: vectors[i],
    }));
    for (let i = 0; i < rows.length; i += 100) {
      await db.insert(schema.knowledgeEmbeddings).values(rows.slice(i, i + 100));
    }
    await db
      .update(schema.documents)
      .set({ indexStatus: "indexed", indexError: null, updatedAt: new Date() })
      .where(eq(schema.documents.id, documentId));
  } catch (e) {
    await db
      .update(schema.documents)
      .set({ indexStatus: "failed", indexError: describeAIError(e), updatedAt: new Date() })
      .where(eq(schema.documents.id, documentId));
  }
}

/** Background step 1: read the stored file, extract its text, then index it. */
export async function ingestVersion(companyId: string, documentId: string, versionId: string) {
  const db = await getDb();
  const version = await db.query.documentVersions.findFirst({
    where: and(
      eq(schema.documentVersions.id, versionId),
      eq(schema.documentVersions.companyId, companyId),
      eq(schema.documentVersions.documentId, documentId),
    ),
  });
  if (!version) return; // document deleted meanwhile
  await db
    .update(schema.documents)
    .set({ indexStatus: "processing", indexError: null, updatedAt: new Date() })
    .where(and(eq(schema.documents.id, documentId), eq(schema.documents.companyId, companyId)));
  try {
    const data = await readFile(version.storagePath);
    const extraction = await extractText(version.fileName, data);
    await db
      .update(schema.documentVersions)
      .set({ extractedText: serializePages(extraction.pages), pageCount: extraction.pageCount })
      .where(eq(schema.documentVersions.id, versionId));
  } catch (e) {
    await db
      .update(schema.documents)
      .set({ indexStatus: "failed", indexError: `Extraction impossible : ${(e as Error).message}`.slice(0, 1000), updatedAt: new Date() })
      .where(eq(schema.documents.id, documentId));
    return;
  }
  await indexDocument(companyId, documentId);
}
