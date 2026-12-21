import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getAIConfig, keySource } from "@/lib/ai";
import type { SessionUser } from "@/lib/auth";

export async function loadAssistant(u: SessionUser & { companyId: string }, conversationId?: string) {
  const db = await getDb();
  const [conversations, cfg] = await Promise.all([
    db
      .select({ id: schema.conversations.id, title: schema.conversations.title, updatedAt: schema.conversations.updatedAt })
      .from(schema.conversations)
      .where(and(eq(schema.conversations.userId, u.id), eq(schema.conversations.companyId, u.companyId)))
      .orderBy(desc(schema.conversations.updatedAt))
      .limit(100),
    getAIConfig(u.companyId),
  ]);
  let messages: (typeof schema.messages.$inferSelect)[] = [];
  if (conversationId) {
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return null;
    messages = await db
      .select()
      .from(schema.messages)
      .where(and(eq(schema.messages.conversationId, conversationId), eq(schema.messages.companyId, u.companyId)))
      .orderBy(asc(schema.messages.createdAt));
  }
  return {
    conversations: conversations.map((c) => ({ ...c, updatedAt: c.updatedAt.toISOString() })),
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role as "user" | "assistant",
      content: m.content,
      answerType: m.answerType,
      sources: m.sources,
      feedback: m.feedback,
      error: m.error,
    })),
    assistantName: cfg.assistantName,
    aiReady: keySource(cfg) !== "none",
  };
}
