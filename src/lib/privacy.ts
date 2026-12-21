import "server-only";
import { and, eq, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { AIConfiguration } from "@/db/schema";
import { effectiveBaseUrl, isLocalEndpoint, keySource } from "./ai";

/** GDPR storage limitation: deletes conversations older than each company's retention period. */
export async function purgeExpiredData() {
  const db = await getDb();
  const companies = await db
    .select({ id: schema.companies.id, days: schema.companies.retentionDays })
    .from(schema.companies)
    .where(isNotNull(schema.companies.retentionDays));
  for (const c of companies) {
    if (!c.days || c.days < 1) continue;
    const cutoff = new Date(Date.now() - c.days * 86_400_000);
    const old = await db
      .select({ id: schema.conversations.id })
      .from(schema.conversations)
      .where(and(eq(schema.conversations.companyId, c.id), lt(schema.conversations.updatedAt, cutoff)));
    if (old.length === 0) continue;
    // Messages are removed by ON DELETE CASCADE.
    await db.delete(schema.conversations).where(
      inArray(
        schema.conversations.id,
        old.map((o) => o.id),
      ),
    );
    await db.insert(schema.auditLogs).values({
      companyId: c.id,
      action: "privacy.retention_purge",
      metadata: { conversations: old.length, retentionDays: c.days },
    });
  }
  // Audit logs are kept one year (legal traceability), then removed.
  await db.execute(sql`DELETE FROM audit_logs WHERE created_at < now() - interval '365 days'`);
}

/** GDPR right of access / portability: everything NORIA stores about one person. */
export async function exportUserData(userId: string, companyId: string) {
  const db = await getDb();
  const user = await db.query.users.findFirst({
    where: and(eq(schema.users.id, userId), eq(schema.users.companyId, companyId)),
    columns: { id: true, email: true, name: true, jobTitle: true, platformRole: true, createdAt: true, lastLoginAt: true, ssoProvider: true },
  });
  const conversations = await db.query.conversations.findMany({
    where: and(eq(schema.conversations.userId, userId), eq(schema.conversations.companyId, companyId)),
  });
  const ids = conversations.map((c) => c.id);
  const msgs = ids.length
    ? await db
        .select({
          conversationId: schema.messages.conversationId,
          role: schema.messages.role,
          content: schema.messages.content,
          answerType: schema.messages.answerType,
          createdAt: schema.messages.createdAt,
        })
        .from(schema.messages)
        .where(inArray(schema.messages.conversationId, ids))
        .orderBy(schema.messages.createdAt)
    : [];
  const activity = await db
    .select({ action: schema.auditLogs.action, createdAt: schema.auditLogs.createdAt })
    .from(schema.auditLogs)
    .where(and(eq(schema.auditLogs.userId, userId), eq(schema.auditLogs.companyId, companyId)));
  return {
    exportedAt: new Date().toISOString(),
    user,
    conversations: conversations.map((c) => ({
      title: c.title,
      createdAt: c.createdAt,
      messages: msgs
        .filter((m) => m.conversationId === c.id)
        .map((m) => ({ role: m.role, content: m.content, answerType: m.answerType, createdAt: m.createdAt })),
    })),
    activity,
  };
}

export type DataFlow = {
  location: string;
  aiMode: "local" | "external" | "none";
  aiHost: string;
  keySource: ReturnType<typeof keySource>;
};

/** Describes where data lives and what leaves the infrastructure (shown in the privacy page). */
export function describeDataFlow(cfg: AIConfiguration): DataFlow {
  const base = effectiveBaseUrl(cfg);
  const src = keySource(cfg);
  let host = "api.openai.com";
  if (base) {
    try {
      host = new URL(base).host;
    } catch {
      host = base;
    }
  }
  return {
    location: process.env.NORIA_DATA_LOCATION || "Serveur de l'instance NORIA",
    aiMode: src === "none" ? "none" : isLocalEndpoint(cfg) ? "local" : "external",
    aiHost: host,
    keySource: src,
  };
}
