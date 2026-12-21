import { AuthError, apiUser } from "@/lib/auth";
import { addDocumentVersion } from "@/lib/documents";

export const maxDuration = 300;

export async function POST(req: Request, ctx: RouteContext<"/api/documents/[id]/versions">) {
  try {
    const u = await apiUser("kb.manage");
    const { id } = await ctx.params;
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "Aucun fichier reçu." }, { status: 400 });
    await addDocumentVersion(u, id, file, String(form.get("note") ?? ""));
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: e instanceof AuthError ? e.status : 400 });
  }
}
