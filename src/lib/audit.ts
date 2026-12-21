import "server-only";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export async function audit(entry: {
  companyId: string | null;
  userId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}) {
  try {
    const db = await getDb();
    await db.insert(schema.auditLogs).values({
      companyId: entry.companyId,
      userId: entry.userId ?? null,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      metadata: entry.metadata ?? {},
      ip: entry.ip ?? null,
    });
  } catch (e) {
    console.error("[audit] failed", e);
  }
  if (entry.companyId) void emitWebhook(entry.companyId, entry.action, entry);
}

/**
 * Outgoing webhooks (n8n / Zapier / Make compatible).
 * POST JSON { event, companyId, data, sentAt } with an HMAC-SHA256 signature in `X-Noria-Signature`.
 */
export async function emitWebhook(companyId: string, event: string, data: unknown) {
  try {
    const db = await getDb();
    const company = await db.query.companies.findFirst({ where: eq(schema.companies.id, companyId) });
    if (!company?.webhookUrl) return;
    const body = JSON.stringify({ event, companyId, data, sentAt: new Date().toISOString() });
    const sig = crypto
      .createHmac("sha256", company.webhookSecret ?? "")
      .update(body)
      .digest("hex");
    await fetch(company.webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json", "x-noria-event": event, "x-noria-signature": sig },
      body,
      signal: AbortSignal.timeout(5000),
    });
  } catch (e) {
    console.warn("[webhook] delivery failed", (e as Error).message);
  }
}
