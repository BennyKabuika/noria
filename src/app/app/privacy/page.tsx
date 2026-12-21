import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { Cpu, Database, Download, FileLock2, Globe2, HardDrive, ShieldCheck } from "lucide-react";
import { getDb, schema } from "@/db";
import { PageContainer } from "@/components/app-shell";
import { Alert, Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { requireCompanyUser } from "@/lib/auth";
import { getAIConfig } from "@/lib/ai";
import { describeDataFlow } from "@/lib/privacy";
import { RetentionForm } from "../settings/forms";

export const metadata = { title: "Privacy & Data" };

export default async function PrivacyPage() {
  const u = await requireCompanyUser();
  const admin = u.platformRole === "admin";
  const cfg = await getAIConfig(u.companyId);
  const flow = describeDataFlow(cfg);
  const db = await getDb();
  const [{ n: myConversations }] = await db
    .select({ n: count() })
    .from(schema.conversations)
    .where(eq(schema.conversations.userId, u.id));

  const ai =
    flow.aiMode === "local"
      ? { tone: "green" as const, label: "IA locale", text: `Les modèles tournent sur ${flow.aiHost}, dans l'infrastructure de l'entreprise. Aucune donnée n'est transmise à un tiers.` }
      : flow.aiMode === "external"
        ? {
            tone: "amber" as const,
            label: "Fournisseur externe",
            text: `Pour répondre, NORIA envoie à ${flow.aiHost} : votre question, les extraits de documents pertinents (6 au maximum) et les consignes de l'assistant. Lors de l'indexation, le texte des documents est envoyé pour calculer les embeddings. Aucun fichier complet, mot de passe ni donnée de compte n'est transmis.`,
          }
        : { tone: "gray" as const, label: "Non configuré", text: "Aucun moteur IA n'est configuré : aucune donnée n'est transmise." };

  const rows = [
    { icon: HardDrive, title: "Hébergement des données", text: flow.location },
    { icon: Database, title: "Base de données", text: "PostgreSQL de l'instance. Les données de chaque entreprise sont isolées et vérifiées côté serveur à chaque requête." },
    { icon: FileLock2, title: "Documents", text: "Stockés sur le serveur de l'instance. Leur accès suit les permissions définies (tous, départements, administrateurs)." },
    { icon: ShieldCheck, title: "Sécurité", text: "Clés API chiffrées (AES-256-GCM), sessions signées, journal d'audit des actions sensibles conservé un an." },
  ];

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader title="Privacy & Data" description="Où sont vos données, ce qui est envoyé à l'IA et vos droits (RGPD)." />
      <div className="space-y-4">
        <Card>
          <CardHeader title="Où sont les données ?" />
          <div className="grid gap-px bg-slate-100 sm:grid-cols-2">
            {rows.map((r) => (
              <div key={r.title} className="flex gap-3 bg-white p-5">
                <r.icon className="mt-0.5 size-4 shrink-0 text-brand-600" />
                <div>
                  <div className="text-[13px] font-medium text-slate-900">{r.title}</div>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600">{r.text}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Ce qui est envoyé au moteur IA"
            action={<Badge tone={ai.tone}>{ai.label}</Badge>}
          />
          <div className="flex gap-3 p-5">
            {flow.aiMode === "local" ? <Cpu className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Globe2 className="mt-0.5 size-4 shrink-0 text-amber-600" />}
            <p className="text-[13px] leading-relaxed text-slate-600">{ai.text}</p>
          </div>
          {flow.aiMode === "external" && flow.aiHost.includes("openai.com") && (
            <div className="px-5 pb-5">
              <Alert tone="blue">
                OpenAI n&apos;utilise pas les données envoyées via son API pour entraîner ses modèles (selon ses conditions API). Pour que rien ne
                quitte l&apos;infrastructure, configurez une IA locale (Ollama) : voir le guide d&apos;installation.
              </Alert>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Mes données" description={`${myConversations} conversation(s) enregistrée(s) à votre nom.`} />
          <div className="flex flex-wrap items-center gap-3 p-5">
            <a
              href="/api/privacy/export"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50"
            >
              <Download className="size-4" /> Télécharger mes données (JSON)
            </a>
            <p className="text-[13px] text-slate-500">
              Droit d&apos;accès et de portabilité. Vous pouvez supprimer vos conversations depuis l&apos;historique de l&apos;assistant ; pour
              supprimer votre compte, adressez-vous à votre administrateur.
            </p>
          </div>
        </Card>

        {admin && (
          <Card>
            <CardHeader
              title="Conservation des conversations"
              description="Les conversations plus anciennes que la durée choisie sont supprimées automatiquement chaque jour."
            />
            <div className="p-5">
              <RetentionForm days={u.company.retentionDays} />
            </div>
          </Card>
        )}

        {admin && (
          <Card>
            <CardHeader title="Documents de conformité" />
            <ul className="space-y-2 p-5 text-[13px] text-slate-600">
              <li>
                <Link className="font-medium text-brand-700 hover:underline" href="/legal/dpa">Accord de traitement des données (DPA, art. 28 RGPD)</Link> — modèle à signer avec l&apos;éditeur.
              </li>
              <li>
                <Link className="font-medium text-brand-700 hover:underline" href="/legal/notice">Notice d&apos;information des collaborateurs</Link> — à diffuser avant l&apos;ouverture de l&apos;assistant.
              </li>
            </ul>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
