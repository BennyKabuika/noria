import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { AlertTriangle, BookOpen, CheckCircle2, MessageSquare, MessagesSquare, PartyPopper, TrendingUp, Users } from "lucide-react";
import { PageContainer } from "@/components/app-shell";
import { Alert, Badge, Card, CardHeader, PageHeader, Stat, buttonClass } from "@/components/ui";
import { DailyBars } from "@/components/charts";
import { can, requireCompanyUser } from "@/lib/auth";
import { companyStats, questionsPerDay, unsatisfiedQuestions } from "@/lib/analytics";
import { getAIConfig, keySource } from "@/lib/ai";
import { getDb, schema } from "@/db";
import { ANSWER_TYPES } from "@/lib/constants";

export const metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: PageProps<"/app">) {
  const u = await requireCompanyUser();
  if (!can(u, "analytics.view")) redirect("/app/assistant");
  const sp = await searchParams;
  const db = await getDb();
  const [stats, daily, unsatisfied, cfg, logs] = await Promise.all([
    companyStats(u.companyId),
    questionsPerDay(u.companyId, 30),
    unsatisfiedQuestions(u.companyId, 6),
    getAIConfig(u.companyId),
    db
      .select({ action: schema.auditLogs.action, createdAt: schema.auditLogs.createdAt, name: schema.users.name })
      .from(schema.auditLogs)
      .leftJoin(schema.users, eq(schema.users.id, schema.auditLogs.userId))
      .where(eq(schema.auditLogs.companyId, u.companyId))
      .orderBy(desc(schema.auditLogs.createdAt))
      .limit(8),
  ]);
  const noKey = keySource(cfg) === "none";

  return (
    <PageContainer>
      <PageHeader
        title={`Bonjour ${u.name.split(" ")[0]}`}
        description={`Vue d'ensemble de l'espace ${u.company.name}.`}
        actions={
          <>
            <Link href="/app/knowledge" className={buttonClass("secondary")}>
              Importer un document
            </Link>
            <Link href="/app/assistant" className={buttonClass("primary")}>
              Ouvrir l&apos;assistant
            </Link>
          </>
        }
      />

      <div className="space-y-3">
        {sp.welcome && (
          <Alert tone="green" title="Votre espace NORIA est prêt">
            <span className="inline-flex items-center gap-1.5">
              <PartyPopper className="h-4 w-4" /> L&apos;assistant « {cfg.assistantName} » est initialisé. Invitez vos collaborateurs
              et validez vos documents pour qu&apos;ils deviennent des sources officielles.
            </span>
          </Alert>
        )}
        {noKey && (
          <Alert tone="red" title="Moteur IA non configuré">
            Aucune clé API n&apos;est définie : l&apos;indexation et l&apos;assistant ne peuvent pas fonctionner.{" "}
            <Link href="/app/ai-settings" className="font-semibold underline">
              Configurer dans AI Settings
            </Link>
          </Alert>
        )}
        {stats.pending > 0 && (
          <Alert tone="amber">
            {stats.pending} document{stats.pending > 1 ? "s" : ""} en attente de validation — non utilisé{stats.pending > 1 ? "s" : ""} comme source officielle.{" "}
            <Link href="/app/knowledge?status=pending" className="font-semibold underline">
              Examiner
            </Link>
          </Alert>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collaborateurs" value={stats.employees} icon={<Users className="h-4 w-4" />} hint={stats.invited ? `${stats.invited} invitation(s) en attente` : "comptes actifs"} />
        <Stat label="Documents" value={stats.documents} icon={<BookOpen className="h-4 w-4" />} hint={`${stats.indexed} indexés · ${stats.chunks} passages`} />
        <Stat label="Documents validés" value={stats.approved} icon={<CheckCircle2 className="h-4 w-4" />} hint={`${stats.pending} en attente · ${stats.draft} brouillons`} />
        <Stat label="Questions posées" value={stats.questions} icon={<MessageSquare className="h-4 w-4" />} hint={`${stats.liked} 👍 · ${stats.disliked} 👎`} />
        <Stat label="Conversations" value={stats.conversations} icon={<MessagesSquare className="h-4 w-4" />} />
        <Stat label="Taux d'utilisation" value={`${stats.usageRate} %`} icon={<TrendingUp className="h-4 w-4" />} hint={`${stats.activeUsers30d} utilisateur(s) actif(s) sur 30 j`} />
        <Stat label="Réponses insatisfaisantes" value={stats.unsatisfied} icon={<AlertTriangle className="h-4 w-4" />} hint="non trouvées, signalées ou en erreur" />
        <Stat label="Temps de réponse moyen" value={stats.avgLatencyMs ? `${(stats.avgLatencyMs / 1000).toFixed(1)} s` : "—"} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Questions par jour" description="30 derniers jours" />
          <div className="p-5">
            <DailyBars data={daily} />
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Questions sans réponse satisfaisante"
            action={
              <Link href="/app/analytics" className="text-xs font-medium text-brand-700 hover:underline">
                Tout voir
              </Link>
            }
          />
          {unsatisfied.length === 0 ? (
            <p className="px-5 py-10 text-center text-[13px] text-slate-500">Aucune pour l&apos;instant.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {unsatisfied.map((q) => (
                <li key={q.id} className="px-5 py-3">
                  <p className="line-clamp-2 text-[13px] text-slate-800">{q.question ?? "—"}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    {q.error ? (
                      <Badge tone="red">Erreur</Badge>
                    ) : q.feedback === "down" ? (
                      <Badge tone="red">Signalée</Badge>
                    ) : (
                      <Badge tone={ANSWER_TYPES[q.answer_type ?? ""]?.tone}>{ANSWER_TYPES[q.answer_type ?? ""]?.label}</Badge>
                    )}
                    {q.user_name}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Activité récente" description="Journal d'audit" />
        <ul className="divide-y divide-slate-100">
          {logs.map((l, i) => (
            <li key={i} className="flex items-center justify-between px-5 py-2.5 text-[13px]">
              <span>
                <span className="font-medium text-slate-800">{l.name ?? "Système"}</span>{" "}
                <span className="font-mono text-xs text-slate-500">{l.action}</span>
              </span>
              <span className="text-xs text-slate-400">{new Date(l.createdAt).toLocaleString("fr-FR")}</span>
            </li>
          ))}
        </ul>
      </Card>
    </PageContainer>
  );
}
