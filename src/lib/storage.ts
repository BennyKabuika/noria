import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

/** Local file storage, namespaced per company. Swap for S3/GCS in production if needed. */
function root() {
  // Runtime data: scripts/clean-standalone.mjs removes it from build output (the tracer cannot be told to skip it).
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.STORAGE_DIR || "storage");
}

function safeJoin(...parts: string[]) {
  const p = path.resolve(root(), ...parts);
  if (!p.startsWith(root() + path.sep)) throw new Error("Chemin de stockage invalide");
  return p;
}

export async function saveFile(companyId: string, documentId: string, version: number, fileName: string, data: Buffer) {
  const clean = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const rel = path.join(companyId, documentId, `v${version}-${clean}`);
  const abs = safeJoin(rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, data);
  return rel;
}

export async function readFile(rel: string) {
  return fs.readFile(safeJoin(rel));
}

export async function deleteDocumentFiles(companyId: string, documentId: string) {
  await fs.rm(safeJoin(companyId, documentId), { recursive: true, force: true });
}

export async function deleteCompanyFiles(companyId: string) {
  await fs.rm(safeJoin(companyId), { recursive: true, force: true });
}
