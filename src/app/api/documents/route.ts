import { AuthError, apiUser } from "@/lib/auth";
import { createDocumentFromFile } from "@/lib/documents";

export const maxDuration = 300;

/** Multipart upload: one or more `files` + shared metadata. Requires kb.manage. */
export async function POST(req: Request) {
  let u;
  try {
    u = await apiUser("kb.manage");
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: e instanceof AuthError ? e.status : 401 });
  }
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) return Response.json({ error: "Aucun fichier reçu." }, { status: 400 });

  const meta = {
    name: files.length === 1 ? String(form.get("name") ?? "") : "",
    category: String(form.get("category") ?? "other"),
    description: String(form.get("description") ?? ""),
    status: String(form.get("status") ?? "pending"),
    effectiveDate: (form.get("effectiveDate") as string) || null,
    ownerDepartmentId: (form.get("ownerDepartmentId") as string) || null,
    accessScope: String(form.get("accessScope") ?? "all"),
    allowedDepartmentIds: form.getAll("allowedDepartmentIds").map(String),
  };

  const results: { file: string; ok: boolean; id?: string; error?: string; indexStatus?: string }[] = [];
  for (const file of files) {
    try {
      const doc = await createDocumentFromFile(u, file, meta);
      results.push({ file: file.name, ok: true, id: doc.id });
    } catch (e) {
      results.push({ file: file.name, ok: false, error: (e as Error).message });
    }
  }
  return Response.json({ results });
}
