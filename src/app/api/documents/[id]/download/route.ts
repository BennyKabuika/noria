import { and, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { AuthError, apiUser } from "@/lib/auth";
import { documentAccessFilter } from "@/lib/documents";
import { readFile } from "@/lib/storage";
import { audit } from "@/lib/audit";

export async function GET(req: Request, ctx: RouteContext<"/api/documents/[id]/download">) {
  try {
    const u = await apiUser();
    const { id } = await ctx.params;
    const db = await getDb();
    // Same server-side access rules as search.
    const [doc] = await db
      .select()
      .from(schema.documents)
      .where(and(eq(schema.documents.id, id), sql`${documentAccessFilter(u)}`));
    if (!doc) return new Response("Introuvable", { status: 404 });
    const v = new URL(req.url).searchParams.get("version");
    const version = await db.query.documentVersions.findFirst({
      where: and(
        eq(schema.documentVersions.documentId, doc.id),
        eq(schema.documentVersions.companyId, u.companyId),
        ...(v ? [eq(schema.documentVersions.version, Number(v))] : []),
      ),
      orderBy: desc(schema.documentVersions.version),
    });
    if (!version) return new Response("Introuvable", { status: 404 });
    const data = await readFile(version.storagePath);
    await audit({ companyId: u.companyId, userId: u.id, action: "document.downloaded", targetType: "document", targetId: doc.id });
    return new Response(new Uint8Array(data), {
      headers: {
        "content-type": version.mimeType || "application/octet-stream",
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(version.fileName)}`,
        "cache-control": "private, no-store",
      },
    });
  } catch (e) {
    return new Response((e as Error).message, { status: e instanceof AuthError ? e.status : 500 });
  }
}
