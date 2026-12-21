"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { apiUser } from "@/lib/auth";
import { audit, emitWebhook } from "@/lib/audit";
import { enqueue } from "@/lib/jobs";
import { deleteDocumentFiles } from "@/lib/storage";
import { ACCESS_SCOPES, DOC_CATEGORIES } from "@/lib/constants";
import type { ActionState } from "./auth";

async function ownedDoc(companyId: string, id: string) {
  const db = await getDb();
  const doc = await db.query.documents.findFirst({
    where: and(eq(schema.documents.id, id), eq(schema.documents.companyId, companyId)),
  });
  if (!doc) throw new Error("Document introuvable");
  return doc;
}

export async function updateDocumentAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser("kb.manage");
    const id = String(form.get("id"));
    await ownedDoc(u.companyId, id);
    const category = String(form.get("category") ?? "other");
    const accessScope = String(form.get("accessScope") ?? "all");
    const db = await getDb();
    const deptIds = form.getAll("allowedDepartmentIds").map(String);
    const validDepts = (
      await db.select({ id: schema.departments.id }).from(schema.departments).where(eq(schema.departments.companyId, u.companyId))
    ).map((d) => d.id);
    const owner = String(form.get("ownerDepartmentId") ?? "");
    await db
      .update(schema.documents)
      .set({
        name: String(form.get("name") ?? "").trim().slice(0, 200) || "Sans titre",
        category: category in DOC_CATEGORIES ? category : "other",
        description: String(form.get("description") ?? "").trim().slice(0, 2000) || null,
        effectiveDate: String(form.get("effectiveDate") ?? "") || null,
        ownerDepartmentId: validDepts.includes(owner) ? owner : null,
        accessScope: accessScope in ACCESS_SCOPES ? accessScope : "all",
        allowedDepartmentIds: deptIds.filter((d) => validDepts.includes(d)),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.documents.id, id), eq(schema.documents.companyId, u.companyId)));
    await audit({ companyId: u.companyId, userId: u.id, action: "document.updated", targetType: "document", targetId: id });
    revalidatePath("/app/knowledge");
    return { message: "Document mis à jour." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function setDocumentStatusAction(id: string, status: "draft" | "pending" | "approved" | "archived") {
  const u = await apiUser("kb.manage");
  const doc = await ownedDoc(u.companyId, id);
  const db = await getDb();
  await db
    .update(schema.documents)
    .set({
      status,
      approvedBy: status === "approved" ? u.id : null,
      approvedAt: status === "approved" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(and(eq(schema.documents.id, id), eq(schema.documents.companyId, u.companyId)));
  await audit({
    companyId: u.companyId,
    userId: u.id,
    action: `document.${status}`,
    targetType: "document",
    targetId: id,
    metadata: { name: doc.name, from: doc.status },
  });
  revalidatePath("/app/knowledge");
}

export async function reindexDocumentAction(id: string) {
  const u = await apiUser("kb.manage");
  await ownedDoc(u.companyId, id);
  const db = await getDb();
  await db
    .update(schema.documents)
    .set({ indexStatus: "queued", indexError: null })
    .where(and(eq(schema.documents.id, id), eq(schema.documents.companyId, u.companyId)));
  await enqueue("document.reindex", u.companyId, { documentId: id });
  await audit({ companyId: u.companyId, userId: u.id, action: "document.reindexed", targetType: "document", targetId: id });
  revalidatePath("/app/knowledge");
}

export async function reindexAllAction() {
  const u = await apiUser("kb.manage");
  const db = await getDb();
  const docs = await db
    .select({ id: schema.documents.id })
    .from(schema.documents)
    .where(eq(schema.documents.companyId, u.companyId));
  await db
    .update(schema.documents)
    .set({ indexStatus: "queued", indexError: null })
    .where(eq(schema.documents.companyId, u.companyId));
  for (const d of docs) await enqueue("document.reindex", u.companyId, { documentId: d.id });
  await audit({ companyId: u.companyId, userId: u.id, action: "knowledge.reindexed_all", metadata: { count: docs.length } });
  revalidatePath("/app/knowledge");
}

export async function deleteDocumentAction(id: string) {
  const u = await apiUser("kb.manage");
  const doc = await ownedDoc(u.companyId, id);
  const db = await getDb();
  await db.delete(schema.documents).where(and(eq(schema.documents.id, id), eq(schema.documents.companyId, u.companyId)));
  await deleteDocumentFiles(u.companyId, id);
  await audit({
    companyId: u.companyId,
    userId: u.id,
    action: "document.deleted",
    targetType: "document",
    targetId: id,
    metadata: { name: doc.name },
  });
  revalidatePath("/app/knowledge");
}

/* ---------------- Conversations & feedback (any authenticated employee) ---------------- */

export async function feedbackAction(messageId: string, feedback: "up" | "down" | null, comment?: string) {
  const u = await apiUser();
  const db = await getDb();
  const msg = await db.query.messages.findFirst({
    where: and(eq(schema.messages.id, messageId), eq(schema.messages.companyId, u.companyId)),
  });
  if (!msg) throw new Error("Message introuvable");
  const conv = await db.query.conversations.findFirst({
    where: and(eq(schema.conversations.id, msg.conversationId), eq(schema.conversations.userId, u.id)),
  });
  if (!conv) throw new Error("Message introuvable");
  await db
    .update(schema.messages)
    .set({ feedback, feedbackComment: comment?.slice(0, 1000) || null })
    .where(eq(schema.messages.id, messageId));
  if (feedback === "down") {
    await audit({ companyId: u.companyId, userId: u.id, action: "message.flagged", targetType: "message", targetId: messageId });
    void emitWebhook(u.companyId, "answer.reported", { messageId, comment });
  }
}

export async function deleteConversationAction(id: string) {
  const u = await apiUser();
  const db = await getDb();
  await db
    .delete(schema.conversations)
    .where(and(eq(schema.conversations.id, id), eq(schema.conversations.userId, u.id)));
  revalidatePath("/app/assistant", "layout");
}
