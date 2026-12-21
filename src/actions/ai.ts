"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { apiUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { EMBEDDING_PRESETS, describeAIError, embed, getAIConfig, getClient } from "@/lib/ai";
import { encryptSecret } from "@/lib/secrets";
import { LANGUAGES } from "@/lib/constants";
import type { ActionState } from "./auth";

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

// The assistant's name is set by NORIA (super admin), not by the company admin, so it is not part of this form.
const behaviorSchema = z.object({
  tone: z.string().trim().min(1).max(200),
  style: z.string().trim().min(1).max(200),
  formality: z.string().trim().min(1).max(100),
  language: z.string().refine((l) => l in LANGUAGES, "Langue invalide"),
  behaviorRules: opt(5000),
  limits: opt(5000),
  allowedTopics: opt(3000),
  customInstructions: opt(5000),
});

export async function saveAssistantBehaviorAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser("ai.configure");
    const data = behaviorSchema.parse(Object.fromEntries(form));
    const db = await getDb();
    await getAIConfig(u.companyId);
    await db
      .update(schema.aiConfigurations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.aiConfigurations.companyId, u.companyId));
    if (form.get("_onboarding") === "1") {
      await db.update(schema.companies).set({ onboardingStep: 5 }).where(eq(schema.companies.id, u.companyId));
    }
    await audit({ companyId: u.companyId, userId: u.id, action: "ai.behavior_updated" });
    revalidatePath("/app/ai-settings");
    return { message: "Comportement de l'assistant enregistré." };
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    return { error: (e as Error).message };
  }
}

// Groq (fast inference, OpenAI-compatible) is exposed at a fixed endpoint.
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

const modelSchema = z.object({
  provider: z.enum(["openai", "compatible", "groq"]),
  baseUrl: opt(300),
  chatModel: z.string().trim().min(1).max(100),
  embeddingModel: z.string().trim().min(1).max(100),
  temperature: z.coerce.number().min(0).max(1.5),
  topK: z.coerce.number().int().min(1).max(15),
  minScore: z.coerce.number().min(0).max(0.95),
  includeUnapproved: z.string().optional().transform((v) => v === "on"),
  apiKey: z.string().trim().max(400).optional(),
  clearKey: z.string().optional(),
  embeddingProvider: z.enum(["same", "mistral", "gemini", "compatible"]).default("same"),
  embeddingBaseUrl: opt(300),
  embeddingApiKey: z.string().trim().max(400).optional(),
  clearEmbeddingKey: z.string().optional(),
});

export async function saveModelSettingsAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser("ai.configure");
    const { apiKey, clearKey, embeddingApiKey, clearEmbeddingKey, ...data } = modelSchema.parse(Object.fromEntries(form));
    if (data.provider === "compatible" && !data.baseUrl)
      return { error: "Une URL de base est requise pour un fournisseur compatible OpenAI." };
    if (data.baseUrl && !/^https?:\/\//.test(data.baseUrl)) return { error: "URL de base invalide." };
    if (data.embeddingProvider === "compatible" && !data.embeddingBaseUrl)
      return { error: "Une URL de base est requise pour le fournisseur d'embeddings." };
    if (data.embeddingBaseUrl && !/^https?:\/\//.test(data.embeddingBaseUrl))
      return { error: "URL de base des embeddings invalide." };
    if (data.embeddingProvider !== "compatible") data.embeddingBaseUrl = null;
    if (data.embeddingProvider in EMBEDDING_PRESETS && data.embeddingModel.startsWith("text-embedding-")) {
      const p = EMBEDDING_PRESETS[data.embeddingProvider as keyof typeof EMBEDDING_PRESETS];
      return { error: `« ${data.embeddingModel} » est un modèle OpenAI : avec ${p.label}, utilisez « ${p.model} ».` };
    }
    // openai → api.openai.com (null) ; groq → fixed Groq endpoint ; compatible → the URL the admin entered.
    const baseUrl = data.provider === "groq" ? GROQ_BASE_URL : data.provider === "openai" ? null : data.baseUrl;
    const db = await getDb();
    const before = await getAIConfig(u.companyId);
    const patch: Partial<typeof schema.aiConfigurations.$inferInsert> = {
      ...data,
      baseUrl,
      updatedAt: new Date(),
    };
    if (apiKey) patch.apiKeyEncrypted = encryptSecret(apiKey);
    if (clearKey === "1") patch.apiKeyEncrypted = null;
    if (embeddingApiKey) patch.embeddingApiKeyEncrypted = encryptSecret(embeddingApiKey);
    if (clearEmbeddingKey === "1" || data.embeddingProvider === "same") patch.embeddingApiKeyEncrypted = null;
    await db.update(schema.aiConfigurations).set(patch).where(eq(schema.aiConfigurations.companyId, u.companyId));
    await audit({
      companyId: u.companyId,
      userId: u.id,
      action: "ai.model_settings_updated",
      metadata: { chatModel: data.chatModel, embeddingModel: data.embeddingModel, keyChanged: !!apiKey || clearKey === "1" },
    });
    revalidatePath("/app/ai-settings");
    const embeddingChanged =
      before.embeddingModel !== data.embeddingModel ||
      before.embeddingProvider !== data.embeddingProvider ||
      (before.embeddingBaseUrl ?? null) !== (data.embeddingBaseUrl ?? null);
    return {
      message: embeddingChanged
        ? "Paramètres enregistrés. Le modèle d'embedding a changé : relancez l'indexation de la base de connaissances."
        : "Paramètres enregistrés.",
    };
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    return { error: (e as Error).message };
  }
}

export async function testAIConnectionAction(): Promise<{ ok: boolean; message: string }> {
  try {
    const u = await apiUser("ai.configure");
    const cfg = await getAIConfig(u.companyId);
    const client = getClient(cfg);
    const t0 = Date.now();
    const res = await client.chat.completions.create({
      model: cfg.chatModel,
      messages: [{ role: "user", content: "Réponds uniquement: OK" }],
    });
    await embed(cfg, ["test"]);
    return {
      ok: true,
      message: `Connexion réussie (${Date.now() - t0} ms) — chat « ${cfg.chatModel} » : « ${res.choices[0]?.message?.content?.trim()} », embeddings « ${cfg.embeddingModel} » OK.`,
    };
  } catch (e) {
    return { ok: false, message: describeAIError(e) };
  }
}
