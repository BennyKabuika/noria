import "server-only";
import { and, eq, inArray, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { can, type SessionUser } from "./auth";
import { ALLOWED_EXTENSIONS, DOC_CATEGORIES, MAX_UPLOAD_BYTES } from "./constants";
import { extensionOf } from "./extract";
import { enqueue } from "./jobs";
import { saveFile } from "./storage";
import { audit } from "./audit";

/**
 * Server-side access filter for documents. Applied before ANY document listing or vector search.
 * - always scoped to the user's company
 * - employees never see drafts/pending unless they manage the knowledge base
 * - department-restricted documents only for members of those departments
 * - "admins" scope only for admins or users granted docs.confidential
 */
export function documentAccessFilter(u: SessionUser & { companyId: string }, opts: { includeUnapproved?: boolean } = {}): SQL {
  const d = schema.documents;
  const parts: SQL[] = [sql`${d.companyId} = ${u.companyId}`, sql`${d.status} <> 'archived'`];
  const manager = can(u, "kb.manage");
  if (!manager && !opts.includeUnapproved) parts.push(sql`${d.status} = 'approved'`);
  if (!can(u, "docs.confidential") && u.platformRole !== "admin") {
    const dept = u.departmentId;
    parts.push(
      dept
        ? sql`(${d.accessScope} = 'all' OR (${d.accessScope} = 'departments' AND ${d.allowedDepartmentIds} @> ${JSON.stringify([dept])}::jsonb) OR ${d.ownerDepartmentId} = ${dept})`
        : sql`${d.accessScope} = 'all'`,
    );
  }
  return sql.join(parts, sql` AND `);
}

export type UploadMeta = {
  name?: string;
  category?: string;
  description?: string;
  status?: string;
  effectiveDate?: string | null;
  ownerDepartmentId?: string | null;
  accessScope?: string;
  allowedDepartmentIds?: string[];
};

export function validateFile(file: File) {
  const ext = extensionOf(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext))
    throw new Error(`Format .${ext} non pris en charge. Formats acceptés : PDF, DOCX, TXT, CSV, XLSX.`);
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Fichier trop volumineux (20 Mo maximum).");
  if (file.size === 0) throw new Error("Le fichier est vide.");
}

async function cleanDepartmentIds(companyId: string, ids: (string | null | undefined)[]) {
  const valid = ids.filter((x): x is string => !!x && /^[0-9a-f-]{36}$/i.test(x));
  if (!valid.length) return [];
  const db = await getDb();
  const rows = await db
    .select({ id: schema.departments.id })
    .from(schema.departments)
    .where(and(eq(schema.departments.companyId, companyId), inArray(schema.departments.id, valid)));
  return rows.map((r) => r.id);
}

export async function createDocumentFromFile(u: SessionUser & { companyId: string }, file: File, meta: UploadMeta) {
  validateFile(file);
  const db = await getDb();
  const buffer = Buffer.from(await file.arrayBuffer());

  // Never auto-approve imported content: default to "pending" validation.
  const status = meta.status === "draft" ? "draft" : "pending";
  const [owner] = await cleanDepartmentIds(u.companyId, [meta.ownerDepartmentId]);
  const allowed = await cleanDepartmentIds(u.companyId, meta.allowedDepartmentIds ?? []);

  const [doc] = await db
    .insert(schema.documents)
    .values({
      companyId: u.companyId,
      name: (meta.name?.trim() || file.name.replace(/\.[^.]+$/, "")).slice(0, 200),
      category: meta.category && meta.category in DOC_CATEGORIES ? meta.category : "other",
      description: meta.description?.slice(0, 2000) || null,
      status,
      effectiveDate: meta.effectiveDate || null,
      ownerDepartmentId: owner ?? null,
      accessScope: ["all", "departments", "admins"].includes(meta.accessScope ?? "") ? meta.accessScope! : "all",
      allowedDepartmentIds: allowed,
      createdBy: u.id,
      version: 1,
      indexStatus: "queued",
    })
    .returning();

  const storagePath = await saveFile(u.companyId, doc.id, 1, file.name, buffer);
  const [ver] = await db
    .insert(schema.documentVersions)
    .values({
      companyId: u.companyId,
      documentId: doc.id,
      version: 1,
      fileName: file.name,
      mimeType: file.type || null,
      sizeBytes: file.size,
      storagePath,
      uploadedBy: u.id,
      note: "Version initiale",
    })
    .returning({ id: schema.documentVersions.id });
  await audit({
    companyId: u.companyId,
    userId: u.id,
    action: "document.uploaded",
    targetType: "document",
    targetId: doc.id,
    metadata: { name: doc.name, fileName: file.name },
  });
  // Extraction + embeddings run in the background worker: the upload returns immediately.
  await enqueue("document.ingest", u.companyId, { documentId: doc.id, versionId: ver.id });
  return doc;
}

export async function addDocumentVersion(
  u: SessionUser & { companyId: string },
  documentId: string,
  file: File,
  note?: string,
) {
  validateFile(file);
  const db = await getDb();
  const doc = await db.query.documents.findFirst({
    where: and(eq(schema.documents.id, documentId), eq(schema.documents.companyId, u.companyId)),
  });
  if (!doc) throw new Error("Document introuvable");
  const buffer = Buffer.from(await file.arrayBuffer());
  const version = doc.version + 1;
  const storagePath = await saveFile(u.companyId, doc.id, version, file.name, buffer);
  const [ver] = await db
    .insert(schema.documentVersions)
    .values({
      companyId: u.companyId,
      documentId: doc.id,
      version,
      fileName: file.name,
      mimeType: file.type || null,
      sizeBytes: file.size,
      storagePath,
      uploadedBy: u.id,
      note: note?.slice(0, 500) || null,
    })
    .returning({ id: schema.documentVersions.id });
  // A new version must be validated again before it is treated as official.
  await db
    .update(schema.documents)
    .set({ version, status: "pending", approvedAt: null, approvedBy: null, indexStatus: "queued", indexError: null, updatedAt: new Date() })
    .where(eq(schema.documents.id, doc.id));
  await audit({
    companyId: u.companyId,
    userId: u.id,
    action: "document.version_added",
    targetType: "document",
    targetId: doc.id,
    metadata: { version },
  });
  await enqueue("document.ingest", u.companyId, { documentId: doc.id, versionId: ver.id });
}
