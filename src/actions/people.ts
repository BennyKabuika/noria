"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { PERMISSIONS, apiUser, type Permission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { randomToken } from "@/lib/secrets";
import type { ActionState } from "./auth";

export type InviteState = (ActionState & { inviteUrl?: string }) | null;

async function validDept(companyId: string, id: string | null | undefined) {
  if (!id) return null;
  const db = await getDb();
  const d = await db.query.departments.findFirst({
    where: and(eq(schema.departments.id, id), eq(schema.departments.companyId, companyId)),
  });
  return d?.id ?? null;
}

async function baseUrl() {
  const { headers } = await import("next/headers");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail invalide."),
  name: z.string().trim().max(120).optional(),
  role: z.enum(["employee", "admin"]).default("employee"),
  departmentId: z.string().optional(),
  jobTitle: z.string().trim().max(120).optional(),
});

export async function inviteEmployeeAction(_: InviteState, form: FormData): Promise<InviteState> {
  try {
    const u = await apiUser("employees.manage");
    const data = inviteSchema.parse(Object.fromEntries(form));
    if (data.role === "admin" && u.platformRole !== "admin")
      return { error: "Seul un administrateur peut inviter un administrateur." };
    const db = await getDb();
    const existing = await db.query.users.findFirst({ where: eq(schema.users.email, data.email) });
    if (existing) return { error: "Un compte existe déjà avec cette adresse e-mail." };
    const token = randomToken();
    const [created] = await db
      .insert(schema.users)
      .values({
        companyId: u.companyId,
        email: data.email,
        name: data.name || data.email.split("@")[0],
        platformRole: data.role,
        departmentId: await validDept(u.companyId, data.departmentId),
        jobTitle: data.jobTitle || null,
        inviteToken: token,
        inviteExpiresAt: new Date(Date.now() + 14 * 24 * 3600_000),
        active: true,
      })
      .returning();
    await audit({
      companyId: u.companyId,
      userId: u.id,
      action: "employee.invited",
      targetType: "user",
      targetId: created.id,
      metadata: { email: data.email, role: data.role },
    });
    revalidatePath("/app/employees");
    // No e-mail provider is wired in: the admin shares the link (or an n8n workflow sends it via the webhook).
    return {
      message: `Invitation créée pour ${data.email}. Aucun service d'e-mail n'est configuré : partagez ce lien.`,
      inviteUrl: `${await baseUrl()}/invite/${token}`,
    };
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    return { error: (e as Error).message };
  }
}

export async function regenerateInviteAction(userId: string): Promise<string> {
  const u = await apiUser("employees.manage");
  const db = await getDb();
  const token = randomToken();
  const [row] = await db
    .update(schema.users)
    .set({ inviteToken: token, inviteExpiresAt: new Date(Date.now() + 14 * 24 * 3600_000) })
    .where(and(eq(schema.users.id, userId), eq(schema.users.companyId, u.companyId)))
    .returning();
  if (!row) throw new Error("Collaborateur introuvable");
  await audit({ companyId: u.companyId, userId: u.id, action: "employee.invite_regenerated", targetType: "user", targetId: userId });
  return `${await baseUrl()}/invite/${token}`;
}

export async function updateEmployeeAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser("employees.manage");
    const id = String(form.get("id"));
    const db = await getDb();
    const target = await db.query.users.findFirst({
      where: and(eq(schema.users.id, id), eq(schema.users.companyId, u.companyId)),
    });
    if (!target) return { error: "Collaborateur introuvable." };
    const role = String(form.get("role") ?? target.platformRole);
    if (role !== target.platformRole && u.platformRole !== "admin")
      return { error: "Seul un administrateur peut modifier les rôles." };
    if (target.id === u.id && role !== "admin") return { error: "Vous ne pouvez pas retirer votre propre rôle d'administrateur." };

    await db
      .update(schema.users)
      .set({
        name: String(form.get("name") ?? target.name).trim().slice(0, 120) || target.name,
        jobTitle: String(form.get("jobTitle") ?? "").trim().slice(0, 120) || null,
        platformRole: role === "admin" ? "admin" : "employee",
        departmentId: await validDept(u.companyId, String(form.get("departmentId") ?? "")),
      })
      .where(eq(schema.users.id, id));

    // Permissions (only admins can grant)
    if (u.platformRole === "admin" && form.has("_permissions")) {
      const perms = form.getAll("permissions").map(String).filter((p): p is Permission => p in PERMISSIONS);
      await db.delete(schema.permissions).where(and(eq(schema.permissions.userId, id), eq(schema.permissions.companyId, u.companyId)));
      if (perms.length)
        await db.insert(schema.permissions).values(perms.map((p) => ({ companyId: u.companyId, userId: id, permission: p })));
    }
    await audit({ companyId: u.companyId, userId: u.id, action: "employee.updated", targetType: "user", targetId: id, metadata: { role } });
    revalidatePath("/app/employees");
    return { message: "Collaborateur mis à jour." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function setEmployeeActiveAction(id: string, active: boolean) {
  const u = await apiUser("employees.manage");
  if (id === u.id) throw new Error("Vous ne pouvez pas désactiver votre propre compte.");
  const db = await getDb();
  await db
    .update(schema.users)
    .set({ active })
    .where(and(eq(schema.users.id, id), eq(schema.users.companyId, u.companyId)));
  await audit({
    companyId: u.companyId,
    userId: u.id,
    action: active ? "employee.reactivated" : "employee.deactivated",
    targetType: "user",
    targetId: id,
  });
  revalidatePath("/app/employees");
}

export async function deleteEmployeeAction(id: string) {
  const u = await apiUser();
  if (u.platformRole !== "admin") throw new Error("Réservé aux administrateurs.");
  if (id === u.id) throw new Error("Vous ne pouvez pas supprimer votre propre compte.");
  const db = await getDb();
  await db.delete(schema.users).where(and(eq(schema.users.id, id), eq(schema.users.companyId, u.companyId)));
  await audit({ companyId: u.companyId, userId: u.id, action: "employee.deleted", targetType: "user", targetId: id });
  revalidatePath("/app/employees");
}
