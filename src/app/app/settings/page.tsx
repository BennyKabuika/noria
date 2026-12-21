import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { PageContainer } from "@/components/app-shell";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { requireCompanyUser } from "@/lib/auth";
import { enabledProviders } from "@/lib/sso";
import { DeleteCompanyForm, PasswordForm, SsoForm, WebhookForm } from "./forms";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const u = await requireCompanyUser();
  const admin = u.platformRole === "admin";
  const db = await getDb();
  const logs = admin
    ? await db
        .select({ action: schema.auditLogs.action, createdAt: schema.auditLogs.createdAt, name: schema.users.name, targetType: schema.auditLogs.targetType })
        .from(schema.auditLogs)
        .leftJoin(schema.users, eq(schema.users.id, schema.auditLogs.userId))
        .where(eq(schema.auditLogs.companyId, u.companyId))
        .orderBy(desc(schema.auditLogs.createdAt))
        .limit(50)
    : [];

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader title="Settings" description="Votre compte et les paramètres de l'espace." />
      <div className="space-y-4">
        <Card>
          <CardHeader title="Mon compte" description={`${u.name} · ${u.email}`} />
          <div className="p-5">
            {u.ssoProvider ? (
              <p className="text-[13px] text-slate-600">
                Vous vous connectez via <strong className="text-slate-900">{u.ssoProvider === "microsoft" ? "Microsoft 365" : "Google Workspace"}</strong>.
                {!u.passwordHash && " Votre mot de passe est géré par votre entreprise."}
              </p>
            ) : null}
            {u.passwordHash ? <PasswordForm /> : null}
          </div>
        </Card>
        {admin && (
          <>
            <Card>
              <CardHeader
                title="Authentification unique (SSO)"
                description="Les collaborateurs se connectent avec leur compte professionnel Microsoft 365 ou Google Workspace, sans nouveau mot de passe."
              />
              <div className="p-5">
                <SsoForm
                  domains={u.company.ssoDomains}
                  autoProvision={u.company.ssoAutoProvision}
                  enforced={u.company.ssoEnforced}
                  providers={enabledProviders().map((p) => p.label)}
                />
              </div>
            </Card>
            <Card>
              <CardHeader
                title="Automatisations (n8n, Make, Zapier)"
                description="NORIA envoie un POST JSON signé (HMAC-SHA256, en-tête X-Noria-Signature) pour chaque événement : document importé/validé, collaborateur invité, réponse signalée…"
              />
              <div className="p-5">
                <WebhookForm url={u.company.webhookUrl} secret={u.company.webhookSecret} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Journal d'audit" description="50 dernières actions importantes." />
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-[13px]">
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((l, i) => (
                      <tr key={i}>
                        <td className="px-5 py-2 text-slate-800">{l.name ?? "Système"}</td>
                        <td className="px-5 py-2 font-mono text-xs text-slate-600">{l.action}</td>
                        <td className="px-5 py-2 text-right text-xs text-slate-400">{new Date(l.createdAt).toLocaleString("fr-FR")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card className="border-red-200">
              <CardHeader title="Zone de danger" description="Supprimer l'espace efface définitivement l'entreprise, ses collaborateurs, documents, index et conversations." />
              <div className="p-5">
                <DeleteCompanyForm name={u.company.name} />
              </div>
            </Card>
          </>
        )}
      </div>
    </PageContainer>
  );
}
