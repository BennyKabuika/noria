import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createSession, clientIp } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { appUrl, completeSso, isProvider, SSO_STATE_COOKIE } from "@/lib/sso";

/** SSO callback: validates the ID token, then links or provisions the NORIA account. */
export async function GET(req: Request, ctx: RouteContext<"/api/auth/sso/[provider]/callback">) {
  const { provider } = await ctx.params;
  const base = appUrl(req);
  const fail = (msg: string) => {
    const u = new URL("/login", base);
    u.searchParams.set("sso_error", msg);
    const r = NextResponse.redirect(u);
    r.cookies.delete({ name: SSO_STATE_COOKIE, path: "/api/auth/sso" });
    return r;
  };
  if (!isProvider(provider)) return fail("Fournisseur inconnu.");

  const jar = await cookies();
  let result: Awaited<ReturnType<typeof completeSso>>;
  try {
    result = await completeSso(req, provider, jar.get(SSO_STATE_COOKIE)?.value);
  } catch (e) {
    return fail((e as Error).message || "Connexion SSO impossible.");
  }
  const { identity, next } = result;
  const db = await getDb();

  // 1. Already linked to this provider identity, 2. otherwise matched by e-mail.
  let user =
    (await db.query.users.findFirst({
      where: and(eq(schema.users.ssoProvider, identity.provider), eq(schema.users.ssoSubject, identity.subject)),
    })) ?? (await db.query.users.findFirst({ where: eq(schema.users.email, identity.email) }));

  if (user && user.platformRole === "superadmin") return fail("Le super administrateur doit se connecter par mot de passe.");
  if (user && user.ssoProvider && (user.ssoProvider !== identity.provider || user.ssoSubject !== identity.subject))
    return fail("Ce compte NORIA est déjà relié à une autre identité SSO.");

  const domain = identity.email.split("@")[1];
  if (!user) {
    // 3. Auto-provisioning: the company declared this e-mail domain and allows automatic account creation.
    const companies = await db.select().from(schema.companies).where(eq(schema.companies.ssoAutoProvision, true));
    const company = companies.find((c) => c.status === "active" && c.ssoDomains.includes(domain));
    if (!company)
      return fail("Aucun compte NORIA pour cette adresse. Demandez une invitation à votre administrateur.");
    [user] = await db
      .insert(schema.users)
      .values({
        companyId: company.id,
        email: identity.email,
        name: identity.name || identity.email.split("@")[0],
        platformRole: "employee",
        ssoProvider: identity.provider,
        ssoSubject: identity.subject,
      })
      .returning();
    await audit({ companyId: company.id, userId: user.id, action: "auth.sso_provisioned", metadata: { provider: identity.provider } });
  }

  if (!user.active) return fail("Ce compte a été désactivé. Contactez votre administrateur.");
  const company = user.companyId
    ? await db.query.companies.findFirst({ where: eq(schema.companies.id, user.companyId) })
    : null;
  if (!company || company.status !== "active") return fail("L'espace de cette entreprise est suspendu.");
  // Existing accounts may only use SSO if the e-mail domain belongs to their company (prevents account takeover).
  if (!user.ssoProvider && !company.ssoDomains.includes(domain))
    return fail("Le domaine de cette adresse n'est pas déclaré pour le SSO de votre entreprise.");

  await db
    .update(schema.users)
    .set({
      ssoProvider: identity.provider,
      ssoSubject: identity.subject,
      lastLoginAt: new Date(),
      // A pending invitation is consumed by the first SSO sign-in.
      inviteToken: null,
      inviteExpiresAt: null,
    })
    .where(eq(schema.users.id, user.id));
  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "auth.login",
    ip: await clientIp(),
    metadata: { method: `sso:${identity.provider}` },
  });
  await createSession(user.id);
  jar.delete({ name: SSO_STATE_COOKIE, path: "/api/auth/sso" });
  const dest = !company.onboardingCompleted && user.platformRole === "admin" ? "/onboarding" : (next ?? "/app");
  return NextResponse.redirect(new URL(dest, base));
}
