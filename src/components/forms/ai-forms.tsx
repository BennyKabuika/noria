"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, PlugZap, XCircle } from "lucide-react";
import { saveAssistantBehaviorAction, saveModelSettingsAction, testAIConnectionAction } from "@/actions/ai";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/client";
import { LANGUAGES } from "@/lib/constants";

type Behavior = {
  assistantName: string;
  tone: string;
  style: string;
  formality: string;
  language: string;
  behaviorRules: string | null;
  limits: string | null;
  allowedTopics: string | null;
  customInstructions: string | null;
};

export function AssistantBehaviorForm({
  cfg,
  onboarding,
  onSaved,
  submitLabel = "Enregistrer",
}: {
  cfg: Behavior;
  onboarding?: boolean;
  onSaved?: () => void;
  submitLabel?: string;
}) {
  const [state, action] = useActionState(saveAssistantBehaviorAction, null);
  const last = useRef(state);
  useEffect(() => {
    if (state && state !== last.current && state.message) onSaved?.();
    last.current = state;
  }, [state, onSaved]);

  return (
    <form action={action} className="space-y-5">
      {onboarding && <input type="hidden" name="_onboarding" value="1" />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom de l'assistant" hint="Défini par NORIA ; non modifiable ici.">
          <Input defaultValue={cfg.assistantName} disabled />
        </Field>
        <Field label="Langue">
          <Select name="language" defaultValue={cfg.language}>
            {Object.entries(LANGUAGES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ton">
          <Select name="tone" defaultValue={cfg.tone}>
            {["professionnel et bienveillant", "chaleureux et enthousiaste", "neutre et factuel", "pédagogue et patient", "direct et concis", cfg.tone]
              .filter((v, i, a) => a.indexOf(v) === i)
              .map((t) => (
                <option key={t}>{t}</option>
              ))}
          </Select>
        </Field>
        <Field label="Niveau de formalité">
          <Select name="formality" defaultValue={cfg.formality}>
            {["vouvoiement", "tutoiement", "adapté à l'interlocuteur", cfg.formality]
              .filter((v, i, a) => a.indexOf(v) === i)
              .map((t) => (
                <option key={t}>{t}</option>
              ))}
          </Select>
        </Field>
      </div>
      <Field label="Style de communication">
        <Input name="style" defaultValue={cfg.style} />
      </Field>
      <Field label="Règles de comportement" hint="Une règle par ligne. Ex. : Toujours proposer le contact RH pour les questions de rémunération.">
        <Textarea name="behaviorRules" rows={4} defaultValue={cfg.behaviorRules ?? ""} />
      </Field>
      <Field label="Limites" hint="Ce que l'assistant ne doit jamais faire. Ex. : Ne donne pas d'avis juridique ; ne commente pas les salaires individuels.">
        <Textarea name="limits" rows={3} defaultValue={cfg.limits ?? ""} />
      </Field>
      <Field label="Sujets autorisés" hint="Laissez vide pour autoriser tous les sujets liés à l'entreprise.">
        <Textarea name="allowedTopics" rows={3} defaultValue={cfg.allowedTopics ?? ""} placeholder="RH, procédures internes, service client, informatique, culture d'entreprise…" />
      </Field>
      {!onboarding && (
        <Field label="Instructions complémentaires">
          <Textarea name="customInstructions" rows={3} defaultValue={cfg.customInstructions ?? ""} />
        </Field>
      )}
      <FormMessage state={state} />
      <div className="flex justify-end">
        <SubmitButton pendingText="Enregistrement…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

// Mirrors EMBEDDING_PRESETS in lib/ai.ts (server-only module, so not importable here).
const EMB_PRESETS: Record<string, { url: string; label: string; model: string }> = {
  mistral: { url: "https://api.mistral.ai/v1", label: "Mistral", model: "mistral-embed" },
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai/", label: "Google Gemini", model: "gemini-embedding-001" },
};

type ModelCfg = {
  provider: string;
  baseUrl: string | null;
  chatModel: string;
  embeddingModel: string;
  embeddingProvider: string;
  embeddingBaseUrl: string | null;
  temperature: number;
  topK: number;
  minScore: number;
  includeUnapproved: boolean;
};

export function ModelSettingsForm({
  cfg,
  keyStatus,
  embeddingKeyMasked,
}: {
  cfg: ModelCfg;
  keyStatus: { source: "company" | "platform" | "none"; masked: string | null };
  embeddingKeyMasked: string | null;
}) {
  const [state, action] = useActionState(saveModelSettingsAction, null);
  const [provider, setProvider] = useState(cfg.provider);
  const [embProvider, setEmbProvider] = useState(cfg.embeddingProvider);
  const [embModel, setEmbModel] = useState(
    cfg.embeddingModel.startsWith("text-embedding-") && EMB_PRESETS[cfg.embeddingProvider]
      ? EMB_PRESETS[cfg.embeddingProvider].model
      : cfg.embeddingModel,
  );
  const changeEmbProvider = (p: string) => {
    setEmbProvider(p);
    // OpenAI model names do not exist elsewhere: suggest the provider's embedding model.
    const preset = EMB_PRESETS[p];
    if (preset && (embModel.startsWith("text-embedding-") || Object.values(EMB_PRESETS).some((x) => x.model === embModel)))
      setEmbModel(preset.model);
  };
  const [test, setTest] = useState<{ ok: boolean; message: string } | null>(null);
  const [testing, startTest] = useTransition();

  return (
    <form action={action} className="space-y-5">
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-[13px]">
        {keyStatus.source === "company" && (
          <p className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Clé API de l&apos;entreprise configurée ({keyStatus.masked}) — chiffrée (AES-256-GCM), jamais envoyée au navigateur.
          </p>
        )}
        {keyStatus.source === "platform" && (
          <p className="flex items-center gap-2 text-brand-700">
            <CheckCircle2 className="h-4 w-4" /> Clé de la plateforme utilisée (OPENAI_API_KEY côté serveur). Vous pouvez définir votre propre clé.
          </p>
        )}
        {keyStatus.source === "none" && (
          <p className="flex items-center gap-2 text-red-700">
            <XCircle className="h-4 w-4" /> Aucune clé API configurée : l&apos;indexation et l&apos;assistant sont indisponibles.
          </p>
        )}
      </div>
      {provider === "groq" && embProvider === "same" && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
          Groq fournit le chat (modèles « llama-… », « mixtral-… ») pour tester gratuitement. Groq ne propose pas d&apos;embeddings :
          l&apos;indexation des documents (la recherche) nécessite un fournisseur d&apos;embeddings séparé : choisissez-en un dans
          la section « Embeddings » ci-dessous (Google Gemini propose une offre gratuite).
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Fournisseur">
          <Select name="provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="openai">OpenAI</option>
            <option value="groq">Groq — compatible OpenAI</option>
            <option value="compatible">Compatible OpenAI (Mistral, Azure, Ollama, vLLM…)</option>
          </Select>
        </Field>
        {provider === "compatible" ? (
          <Field label="URL de base de l'API">
            <Input name="baseUrl" defaultValue={cfg.baseUrl ?? ""} placeholder="https://api.mistral.ai/v1" />
          </Field>
        ) : provider === "groq" ? (
          <Field label="URL de base de l'API" hint="Préconfigurée pour Groq (api.groq.com).">
            <Input value="https://api.groq.com/openai/v1" disabled />
          </Field>
        ) : (
          <div />
        )}
        <Field label="Clé API" hint={keyStatus.source === "company" ? "Laissez vide pour conserver la clé actuelle." : "Stockée chiffrée côté serveur."}>
          <Input name="apiKey" type="password" autoComplete="off" placeholder={keyStatus.masked ?? "sk-…"} />
        </Field>
        <div className="flex items-end">
          {keyStatus.source === "company" && (
            <label className="flex items-center gap-2 pb-2 text-[13px] text-slate-600">
              <input type="checkbox" name="clearKey" value="1" className="rounded" /> Supprimer la clé de l&apos;entreprise
            </label>
          )}
        </div>
        <Field label="Modèle de chat">
          <Input name="chatModel" defaultValue={cfg.chatModel} list="chat-models" required />
          <datalist id="chat-models">
            <option value="gpt-4o-mini" />
            <option value="gpt-4o" />
            <option value="gpt-4.1-mini" />
            <option value="gpt-4.1" />
            <option value="llama-3.3-70b-versatile" />
            <option value="llama-3.1-8b-instant" />
          </datalist>
        </Field>
        <div className="space-y-4 rounded-lg border border-slate-200 p-4 sm:col-span-2">
          <p className="text-[13px] font-medium text-slate-800">Embeddings (indexation et recherche dans les documents)</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Fournisseur d'embeddings">
              <Select name="embeddingProvider" value={embProvider} onChange={(e) => changeEmbProvider(e.target.value)}>
                <option value="same">Le même que le chat</option>
                <option value="gemini">Google Gemini (offre gratuite)</option>
                <option value="mistral">Mistral (pay-as-you-go)</option>
                <option value="compatible">Autre compatible OpenAI</option>
              </Select>
            </Field>
            {embProvider === "compatible" ? (
              <Field label="URL de base des embeddings">
                <Input name="embeddingBaseUrl" defaultValue={cfg.embeddingBaseUrl ?? ""} placeholder="https://…/v1" />
              </Field>
            ) : EMB_PRESETS[embProvider] ? (
              <Field label="URL de base des embeddings" hint={`Préconfigurée pour ${EMB_PRESETS[embProvider].label}.`}>
                <Input value={EMB_PRESETS[embProvider].url} disabled />
              </Field>
            ) : (
              <div />
            )}
            <Field
              label="Modèle d'embedding"
              hint="1536 dimensions au maximum (les modèles plus petits, ex. 768, sont acceptés)."
            >
              <Input name="embeddingModel" value={embModel} onChange={(e) => setEmbModel(e.target.value)} list="emb-models" required />
              <datalist id="emb-models">
                <option value="text-embedding-3-small" />
                <option value="gemini-embedding-001" />
                <option value="mistral-embed" />
              </datalist>
            </Field>
            {embProvider !== "same" && (
              <Field label="Clé API des embeddings" hint={embeddingKeyMasked ? "Laissez vide pour conserver la clé actuelle." : "Stockée chiffrée côté serveur."}>
                <Input name="embeddingApiKey" type="password" autoComplete="off" placeholder={embeddingKeyMasked ?? "clé…"} />
                {embeddingKeyMasked && (
                  <label className="mt-2 flex items-center gap-2 text-[13px] text-slate-600">
                    <input type="checkbox" name="clearEmbeddingKey" value="1" className="rounded" /> Supprimer cette clé
                  </label>
                )}
              </Field>
            )}
          </div>
        </div>
        <Field label="Température" hint="0 = factuel, 1 = créatif.">
          <Input name="temperature" type="number" step="0.05" min="0" max="1.5" defaultValue={cfg.temperature} />
        </Field>
        <Field label="Passages récupérés (top-k)">
          <Input name="topK" type="number" min="1" max="15" defaultValue={cfg.topK} />
        </Field>
        <Field label="Score de similarité minimum" hint="Les passages sous ce seuil sont ignorés.">
          <Input name="minScore" type="number" step="0.05" min="0" max="0.95" defaultValue={cfg.minScore} />
        </Field>
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 text-[13px]">
        <input type="checkbox" name="includeUnapproved" defaultChecked={cfg.includeUnapproved} className="mt-0.5 rounded" />
        <span>
          <span className="font-medium text-slate-800">Utiliser aussi les documents non validés</span>
          <span className="block text-slate-500">
            Les brouillons et documents en attente pourront être cités, toujours signalés comme « information non vérifiée ». Désactivé par défaut.
          </span>
        </span>
      </label>
      <FormMessage state={state} />
      {test && (
        <p className={`rounded-lg border px-3 py-2 text-[13px] ${test.ok ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>
          {test.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={testing}
          onClick={() => startTest(async () => setTest(await testAIConnectionAction()))}
        >
          <PlugZap className="h-4 w-4" /> {testing ? "Test…" : "Tester la connexion"}
        </Button>
        <SubmitButton pendingText="Enregistrement…">Enregistrer</SubmitButton>
      </div>
    </form>
  );
}
