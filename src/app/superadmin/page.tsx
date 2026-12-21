import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { LogOut } from "lucide-react";
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/actions/auth";
import { Badge, Card, CardHeader, Logo, Stat } from "@/components/ui";
import { CompanyActions } from "./client";

export const metadata = { title: "Super administration" };

type Row = Record<string, unknown>;

export default async function SuperAdminPage() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (u.platformRole !== "superadmin") redirect("/app");
  const db = await getDb();
  const companies = (
    await db.execute(sql`
      SELECT c.id, c.name, c.slug, c.plan, c.status, c.industry, c.created_at, c.onboarding_completed,
        (SELECT count(*) FROM users u WHERE u.company_id = c.id) AS users,
        (SELECT count(*) FROM documents d WHERE d.company_id = c.id) AS documents,
        (SELECT count(*) FROM messages m WHERE m.company_id = c.id AND m.role = 'user') AS questions,
        (SELECT max(m.created_at) FROM messages m WHERE m.company_id = c.id) AS last_activity
      FROM companies c ORDER BY c.created_at DESC`)
  ).rows as Row[];
  const g = (
    await db.execute(sql`SELECT
      (SELECT count(*) FROM companies) AS companies,
      (SELECT count(*) FROM companies WHERE status = 'active') AS active,
      (SELECT count(*) FROM users WHERE company_id IS NOT NULL) AS users,
      (SELECT count(*) FROM documents) AS documents,
      (SELECT count(*) FROM document_chunks) AS chunks,
      (SELECT count(*) FROM messages WHERE role = 'user') AS questions,
      (SELECT count(*) FROM messages WHERE role = 'user' AND created_at > now() - interval '7 days') AS questions7d`)
  ).rows[0] as Row;
  const n = (v: unknown) => Number(v ?? 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="flex items-center gap-3">
            <Logo /> <Badge tone="violet">Super admin</Badge>
          </span>
          <form action={logoutAction}>
            <button className="flex items-center gap-1.5 text-[13px] text-slate-500 hover:text-slate-800">
              <LogOut className="h-4 w-4" /> Déconnexion
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="mb-6 text-[22px] font-semibold tracking-tight">Plateforme NORIA</h1>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="Entreprises" value={n(g.companies)} hint={`${n(g.active)} actives`} />
          <Stat label="Utilisateurs" value={n(g.users)} />
          <Stat label="Documents" value={n(g.documents)} hint={`${n(g.chunks)} passages`} />
          <Stat label="Questions" value={n(g.questions)} />
          <Stat label="Questions (7 j)" value={n(g.questions7d)} />
        </div>
        <Card className="mt-6 overflow-hidden">
          <CardHeader title="Entreprises inscrites" description="Les données des entreprises ne sont pas consultables ici : seules les métriques agrégées le sont." />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/60 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Entreprise</th>
                  <th className="px-4 py-2.5 font-medium">Offre</th>
                  <th className="px-4 py-2.5 font-medium">Statut</th>
                  <th className="px-4 py-2.5 text-right font-medium">Utilisateurs</th>
                  <th className="px-4 py-2.5 text-right font-medium">Documents</th>
                  <th className="px-4 py-2.5 text-right font-medium">Questions</th>
                  <th className="px-4 py-2.5 font-medium">Dernière activité</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <tr key={String(c.id)}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{String(c.name)}</p>
                      <p className="text-xs text-slate-500">
                        {String(c.industry ?? "—")} · créée le {new Date(String(c.created_at)).toLocaleDateString("fr-FR")}
                        {!c.onboarding_completed && " · onboarding en cours"}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-600">{String(c.plan)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={c.status === "active" ? "green" : "red"}>{c.status === "active" ? "Active" : "Suspendue"}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{n(c.users)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{n(c.documents)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{n(c.questions)}</td>
                    <td className="px-4 py-3 text-[13px] text-slate-500">{c.last_activity ? new Date(String(c.last_activity)).toLocaleDateString("fr-FR") : "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <CompanyActions id={String(c.id)} name={String(c.name)} status={String(c.status)} plan={String(c.plan)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </main>
    </div>
  );
}
