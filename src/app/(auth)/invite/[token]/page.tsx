import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { InviteForm } from "../../forms";
import { Alert } from "@/components/ui";
import { SsoButtons } from "@/components/sso-buttons";

export const metadata = { title: "Invitation" };

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(schema.users.inviteToken, token) });
  const valid = user && user.inviteExpiresAt && user.inviteExpiresAt > new Date();
  const company =
    valid && user.companyId
      ? await db.query.companies.findFirst({ where: eq(schema.companies.id, user.companyId) })
      : null;

  if (!valid || !company)
    return (
      <Alert tone="red" title="Invitation invalide">
        Ce lien d&apos;invitation est invalide ou a expiré. Demandez un nouveau lien à votre administrateur.
      </Alert>
    );

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Rejoindre {company.name}</h1>
      <p className="mb-8 mt-1.5 text-sm text-slate-500">
        Invitation pour <span className="font-medium text-slate-700">{user.email}</span>
      </p>
      {/* SSO is offered only when the invited address belongs to a domain the company declared. */}
      {company.ssoDomains.includes(user.email.split("@")[1]) && <SsoButtons />}
      {!(company.ssoEnforced && user.platformRole === "employee" && company.ssoDomains.includes(user.email.split("@")[1])) && (
        <InviteForm token={token} name={user.name} />
      )}
    </>
  );
}
