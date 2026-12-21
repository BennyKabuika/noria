import { AuthError, apiUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { exportUserData } from "@/lib/privacy";

/** GDPR art. 15 & 20: a collaborator downloads everything NORIA stores about them. */
export async function GET() {
  try {
    const u = await apiUser();
    const data = await exportUserData(u.id, u.companyId);
    await audit({ companyId: u.companyId, userId: u.id, action: "privacy.data_exported" });
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="noria-mes-donnees-${new Date().toISOString().slice(0, 10)}.json"`,
        "cache-control": "no-store",
      },
    });
  } catch (e) {
    if (e instanceof AuthError) return new Response(e.message, { status: e.status });
    return new Response("Erreur", { status: 500 });
  }
}
