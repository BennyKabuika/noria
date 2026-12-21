import { PageContainer } from "@/components/app-shell";
import { Badge, Card, CardHeader, PageHeader, Stat } from "@/components/ui";
import { DailyBars, RankBars } from "@/components/charts";
import { requirePagePermission } from "@/lib/auth";
import { answerTypeBreakdown, companyStats, questionsPerDay, topDocuments, unsatisfiedQuestions, usageByDepartment } from "@/lib/analytics";
import { ANSWER_TYPES } from "@/lib/constants";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const u = await requirePagePermission("analytics.view");
  const [stats, daily, types, docs, depts, unsatisfied] = await Promise.all([
    companyStats(u.companyId),
    questionsPerDay(u.companyId, 60),
    answerTypeBreakdown(u.companyId),
    topDocuments(u.companyId),
    usageByDepartment(u.companyId),
    unsatisfiedQuestions(u.companyId, 30),
  ]);
  const typeLabel = (t: string) => ANSWER_TYPES[t]?.label ?? (t === "error" ? "Erreur technique" : "Non classé");

  return (
    <PageContainer>
      <PageHeader title="Analytics" description="Usage de l'assistant, qualité des réponses et lacunes de la base de connaissances." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Questions" value={stats.questions} />
        <Stat label="Conversations" value={stats.conversations} />
        <Stat label="Utilisateurs actifs (30 j)" value={stats.activeUsers30d} hint={`${stats.usageRate} % des collaborateurs`} />
        <Stat label="Réponses insatisfaisantes" value={stats.unsatisfied} hint={stats.questions ? `${Math.round((stats.unsatisfied / stats.questions) * 100)} % des questions` : undefined} />
      </div>
      <Card className="mt-4">
        <CardHeader title="Questions par jour" description="60 derniers jours" />
        <div className="p-5">
          <DailyBars data={daily} />
        </div>
      </Card>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Types de réponses" />
          <div className="p-5">
            <RankBars data={types.map((t) => ({ name: typeLabel(t.type), n: t.n }))} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Documents les plus cités" />
          <div className="p-5">
            <RankBars data={docs} empty="Aucune source citée pour l'instant" />
          </div>
        </Card>
        <Card>
          <CardHeader title="Questions par département" />
          <div className="p-5">
            <RankBars data={depts} />
          </div>
        </Card>
      </div>
      <Card className="mt-4">
        <CardHeader title="Questions sans réponse satisfaisante" description="À utiliser pour compléter la base de connaissances." />
        {unsatisfied.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-slate-500">Aucune pour l&apos;instant.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="border-b border-slate-100 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2 font-medium">Question</th>
                  <th className="px-5 py-2 font-medium">Motif</th>
                  <th className="px-5 py-2 font-medium">Collaborateur</th>
                  <th className="px-5 py-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unsatisfied.map((q) => (
                  <tr key={q.id}>
                    <td className="max-w-md px-5 py-2.5 text-slate-800">
                      {q.question}
                      {q.feedback_comment && <p className="mt-0.5 text-xs italic text-slate-500">« {q.feedback_comment} »</p>}
                    </td>
                    <td className="px-5 py-2.5">
                      {q.error ? (
                        <Badge tone="red">Erreur</Badge>
                      ) : q.feedback === "down" ? (
                        <Badge tone="red">Signalée incorrecte</Badge>
                      ) : (
                        <Badge tone={ANSWER_TYPES[q.answer_type ?? ""]?.tone}>{typeLabel(q.answer_type ?? "")}</Badge>
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-slate-600">{q.user_name}</td>
                    <td className="px-5 py-2.5 text-slate-500">{new Date(q.created_at).toLocaleDateString("fr-FR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageContainer>
  );
}
