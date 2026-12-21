import "server-only";
import OpenAI from "openai";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { EMBEDDING_DIMENSIONS, type AIConfiguration } from "@/db/schema";
import { decryptSecret } from "./secrets";

export class AINotConfiguredError extends Error {
  code = "AI_NOT_CONFIGURED" as const;
  constructor() {
    super(
      "Aucune clé API d'IA n'est configurée. Un administrateur doit renseigner une clé dans « AI Settings » (ou définir OPENAI_API_KEY côté serveur).",
    );
  }
}

export function userError(message: string) {
  return Object.assign(new Error(message), { userFacing: true });
}

export async function getAIConfig(companyId: string): Promise<AIConfiguration> {
  const db = await getDb();
  let cfg = await db.query.aiConfigurations.findFirst({
    where: eq(schema.aiConfigurations.companyId, companyId),
  });
  if (!cfg) {
    [cfg] = await db.insert(schema.aiConfigurations).values({ companyId }).returning();
  }
  return cfg;
}

export type AIKeySource = "company" | "platform" | "none";

export function keySource(cfg: AIConfiguration): AIKeySource {
  if (cfg.apiKeyEncrypted) return "company";
  // A self-hosted endpoint (e.g. Ollama on-premise) works without a key.
  if (process.env.OPENAI_API_KEY || cfg.baseUrl || process.env.OPENAI_BASE_URL) return "platform";
  return "none";
}

/** Base URL actually used for a configuration (null = api.openai.com). */
export function effectiveBaseUrl(cfg: AIConfiguration): string | null {
  return cfg.baseUrl || (cfg.apiKeyEncrypted ? null : process.env.OPENAI_BASE_URL || null);
}

/** True when the AI endpoint runs inside the customer's network (no data leaves the infrastructure). */
export function isLocalEndpoint(cfg: AIConfiguration): boolean {
  const url = effectiveBaseUrl(cfg);
  if (!url) return false;
  try {
    const h = new URL(url).hostname;
    return (
      h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".") ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)
    );
  } catch {
    return false;
  }
}

/** Server-only: builds an OpenAI-compatible client. API keys never leave the server. */
export function getClient(cfg: AIConfiguration): OpenAI {
  let apiKey: string | undefined;
  if (cfg.apiKeyEncrypted) apiKey = decryptSecret(cfg.apiKeyEncrypted);
  else apiKey = process.env.OPENAI_API_KEY || undefined;
  const baseURL = effectiveBaseUrl(cfg) ?? undefined;
  if (!apiKey && baseURL) apiKey = "not-required"; // self-hosted endpoints (Ollama, vLLM) ignore the key
  if (!apiKey) throw new AINotConfiguredError();
  return new OpenAI({ apiKey, baseURL, timeout: 120_000, maxRetries: 2 });
}

/** Embedding providers with a fixed endpoint: URL, label and the model to suggest. */
export const EMBEDDING_PRESETS = {
  mistral: { url: "https://api.mistral.ai/v1", label: "Mistral", model: "mistral-embed" },
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai/", label: "Google Gemini", model: "gemini-embedding-001" },
} as const;
type Preset = keyof typeof EMBEDDING_PRESETS;
const presetOf = (cfg: AIConfiguration) =>
  cfg.embeddingProvider in EMBEDDING_PRESETS ? EMBEDDING_PRESETS[cfg.embeddingProvider as Preset] : null;

/** Base URL used for embeddings (null = api.openai.com). */
export function embeddingBaseUrl(cfg: AIConfiguration): string | null {
  const preset = presetOf(cfg);
  if (preset) return preset.url;
  if (cfg.embeddingProvider === "compatible") return cfg.embeddingBaseUrl;
  return effectiveBaseUrl(cfg);
}

/** Server-only: client for embeddings, which may use a different endpoint than chat. */
export function getEmbeddingClient(cfg: AIConfiguration): OpenAI {
  const preset = presetOf(cfg);
  if (!preset && cfg.embeddingProvider !== "compatible") return getClient(cfg);
  const baseURL = embeddingBaseUrl(cfg);
  if (!baseURL) throw userError("URL de base manquante pour le fournisseur d'embeddings (AI Settings).");
  if (preset && !cfg.embeddingApiKeyEncrypted)
    throw userError(`Aucune clé API ${preset.label} pour les embeddings : renseignez-la dans AI Settings.`);
  const apiKey = cfg.embeddingApiKeyEncrypted ? decryptSecret(cfg.embeddingApiKeyEncrypted) : "not-required";
  return new OpenAI({ apiKey, baseURL, timeout: 120_000, maxRetries: 2, fetch: normalizeErrorFetch });
}

/**
 * Some providers (Mistral…) return errors as `{ message, type }` instead of OpenAI's `{ error: { message } }`:
 * the SDK then reports "status code (no body)". Rewrap them so the real message reaches the admin.
 */
async function normalizeErrorFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init);
  if (res.ok) return res;
  const text = await res.text();
  let body = text;
  try {
    const j = JSON.parse(text);
    if (j && typeof j === "object" && !("error" in j) && typeof j.message === "string")
      body = JSON.stringify({ error: { message: j.message, type: j.type ?? null, code: j.code ?? null } });
  } catch {
    // not JSON: pass through unchanged
  }
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

export async function embed(cfg: AIConfiguration, inputs: string[]): Promise<number[][]> {
  const client = getEmbeddingClient(cfg);
  // `dimensions` is an OpenAI-only parameter: other servers (Groq, Mistral…) reject it with a 400.
  const sendDimensions = !embeddingBaseUrl(cfg) && cfg.embeddingModel.startsWith("text-embedding-3");
  const out: number[][] = [];
  const batchSize = 64;
  for (let i = 0; i < inputs.length; i += batchSize) {
    const batch = inputs.slice(i, i + batchSize);
    const res = await client.embeddings.create({
      model: cfg.embeddingModel,
      input: batch,
      // Explicit floats: some OpenAI-compatible servers ignore base64 encoding.
      encoding_format: "float",
      // text-embedding-3-* support dimension reduction; smaller models are padded below.
      ...(sendDimensions ? { dimensions: EMBEDDING_DIMENSIONS } : {}),
    });
    for (const d of res.data) {
      // Gemini embeddings (3072 dims) are Matryoshka-trained: Google's recommended reduction is to keep the
      // first N values and re-normalize, which preserves search quality.
      if (cfg.embeddingProvider === "gemini" && d.embedding.length > EMBEDDING_DIMENSIONS) {
        out.push(normalize(d.embedding.slice(0, EMBEDDING_DIMENSIONS)));
        continue;
      }
      if (d.embedding.length > EMBEDDING_DIMENSIONS)
        throw userError(
          `Le modèle d'embedding « ${cfg.embeddingModel} » renvoie ${d.embedding.length} dimensions ; NORIA accepte ${EMBEDDING_DIMENSIONS} au maximum.`,
        );
      // Smaller local models (768 / 1024 dims) are zero-padded: cosine similarity is unchanged.
      out.push(
        d.embedding.length < EMBEDDING_DIMENSIONS
          ? [...d.embedding, ...new Array(EMBEDDING_DIMENSIONS - d.embedding.length).fill(0)]
          : d.embedding,
      );
    }
  }
  return out;
}

function normalize(v: number[]): number[] {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
}

/** Turns provider errors into actionable French messages. */
export function describeAIError(e: unknown): string {
  if (e instanceof AINotConfiguredError) return e.message;
  if (e instanceof OpenAI.APIConnectionError)
    return "Impossible de joindre le fournisseur d'IA. Vérifiez l'URL de base et la connectivité réseau.";
  if (e instanceof OpenAI.APIError) {
    if (e.status === 401) return "Clé API refusée par le fournisseur d'IA (401). Vérifiez la clé dans AI Settings.";
    if (e.status === 404) return `Modèle introuvable chez le fournisseur (404) : ${e.message}`;
    if (e.status === 402)
      return `Le fournisseur d'IA refuse pour une raison de facturation (402) : ${e.message.replace(/^402\s*/, "").trim()} Vérifiez l'offre ou les crédits du compte dans sa console.`;
    if (e.status === 429) return "Quota ou limite de débit atteint chez le fournisseur d'IA (429). Réessayez plus tard.";
    return `Erreur du fournisseur d'IA (${e.status ?? "réseau"}) : ${e.message}`;
  }
  // Our own validation errors are safe to show; anything else (DB, network…) is logged, not exposed.
  if (e instanceof Error && (e as { userFacing?: boolean }).userFacing) return e.message;
  console.error("[ai] unexpected error", e);
  if (e instanceof Error && /fetch failed|ECONNREFUSED|ENOTFOUND/i.test(e.message + String((e as { cause?: unknown }).cause ?? "")))
    return "Impossible de joindre le fournisseur d'IA. Vérifiez l'URL de base et la connectivité réseau.";
  return "Une erreur interne est survenue pendant le traitement. L'incident a été journalisé.";
}
