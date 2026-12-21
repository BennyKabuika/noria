import { PageContainer } from "@/components/app-shell";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { AssistantBehaviorForm, ModelSettingsForm } from "@/components/forms/ai-forms";
import { requirePagePermission } from "@/lib/auth";
import { getAIConfig, keySource } from "@/lib/ai";
import { decryptSecret, maskSecret } from "@/lib/secrets";
import { companyStats } from "@/lib/analytics";

export const metadata = { title: "AI Settings" };

export default async function AISettingsPage() {
  const u = await requirePagePermission("ai.configure");
  const [cfg, stats] = await Promise.all([getAIConfig(u.companyId), companyStats(u.companyId)]);
  const source = keySource(cfg);
  let masked: string | null = null;
  if (cfg.apiKeyEncrypted) {
    try {
      masked = maskSecret(decryptSecret(cfg.apiKeyEncrypted));
    } catch {
      masked = "clé illisible (APP_SECRET modifié ?)";
    }
  }
  let embeddingKeyMasked: string | null = null;
  if (cfg.embeddingApiKeyEncrypted) {
    try {
      embeddingKeyMasked = maskSecret(decryptSecret(cfg.embeddingApiKeyEncrypted));
    } catch {
      embeddingKeyMasked = "clé illisible (APP_SECRET modifié ?)";
    }
  }
  return (
    <PageContainer className="max-w-5xl">
      <PageHeader
        title="AI Settings"
        description="Comportement, modèles et moteur de recherche de l'assistant. Les connaissances se mettent à jour sans réentraînement : l'assistant lit vos documents à chaque question (RAG)."
      />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Questions", stats.questions],
          ["Passages indexés", stats.chunks],
          ["Taux de satisfaction", stats.liked + stats.disliked ? `${Math.round((stats.liked / (stats.liked + stats.disliked)) * 100)} %` : "—"],
          ["Latence moyenne", stats.avgLatencyMs ? `${(stats.avgLatencyMs / 1000).toFixed(1)} s` : "—"],
        ].map(([l, v]) => (
          <Card key={l} className="p-4">
            <p className="text-[13px] text-slate-500">{l}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{v}</p>
          </Card>
        ))}
      </div>
      <div className="space-y-4">
        <Card>
          <CardHeader title="Comportement de l'assistant" description="Nom, ton, style, règles de réponse, limites et sujets autorisés." />
          <div className="p-5">
            <AssistantBehaviorForm cfg={cfg} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Modèles et clé API" description="Les clés sont chiffrées côté serveur et ne sont jamais exposées au navigateur." />
          <div className="p-5">
            <ModelSettingsForm
              cfg={{
                provider: cfg.provider,
                baseUrl: cfg.baseUrl,
                chatModel: cfg.chatModel,
                embeddingModel: cfg.embeddingModel,
                embeddingProvider: cfg.embeddingProvider,
                embeddingBaseUrl: cfg.embeddingBaseUrl,
                temperature: cfg.temperature,
                topK: cfg.topK,
                minScore: cfg.minScore,
                includeUnapproved: cfg.includeUnapproved,
              }}
              keyStatus={{ source, masked }} embeddingKeyMasked={embeddingKeyMasked} />
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}
