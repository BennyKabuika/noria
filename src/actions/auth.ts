"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { clientIp, createSession, destroySession, getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

export type ActionState = { error?: string; message?: string } | null;

const attempts = new Map<string, { n: number; until: number }>();
function rateLimited(key: string) {
  const now = Date.now();
  const a = attempts.get(key);
  if (a && a.until > now && a.n >= 8) return true;
  return false;
}
function recordFailure(key: string) {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || a.until < now) attempts.set(key, { n: 1, until: now + 15 * 60_000 });
  else a.n++;
}

function slugify(s: string) {
  return (
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "entreprise"
  );
}

const passwordSchema = z
  .string()
  .min(10, "Le mot de passe doit contenir au moins 10 caractères.")
  .max(200);

const signupSchema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom.").max(120),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
  password: passwordSchema,
  companyName: z.string().trim().min(2, "Indiquez le nom de l'entreprise.").max(120),
});

export async function signupAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password, companyName } = parsed.data;
  const db = await getDb();
  const exists = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (exists) return { error: "Un compte existe déjà avec cette adresse e-mail." };

  const passwordHash = await bcrypt.hash(password, 12);
  let slug = slugify(companyName);
  if (await db.query.companies.findFirst({ where: eq(schema.companies.slug, slug) })) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 7)}`;
  }

  const userId = await db.transaction(async (tx) => {
    const [company] = await tx.insert(schema.companies).values({ name: companyName, slug }).returning();
    await tx.insert(schema.companyProfiles).values({ companyId: company.id });
    await tx.insert(schema.aiConfigurations).values({ companyId: company.id });
    const [user] = await tx
      .insert(schema.users)
      .values({ companyId: company.id, email, name, passwordHash, platformRole: "admin" })
      .returning();
    return { user: user.id, company: company.id };
  });

  await audit({
    companyId: userId.company,
    userId: userId.user,
    action: "company.created",
    targetType: "company",
    targetId: userId.company,
    ip: await clientIp(),
  });
  await createSession(userId.user);
  redirect("/onboarding");
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
  password: z.string().min(1, "Mot de passe requis."),
  next: z.string().optional(),
});

export async function loginAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email, password, next } = parsed.data;
  const ip = (await clientIp()) ?? "local";
  const key = `${email}|${ip}`;
  if (rateLimited(key)) return { error: "Trop de tentatives. Réessayez dans 15 minutes." };

  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  const ok = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) {
    recordFailure(key);
    return { error: "Identifiants incorrects." };
  }
  if (!user.active) return { error: "Ce compte a été désactivé. Contactez votre administrateur." };
  if (user.companyId) {
    const company = await db.query.companies.findFirst({ where: eq(schema.companies.id, user.companyId) });
    if (company?.status !== "active") return { error: "L'espace de cette entreprise est suspendu." };
    // When SSO is enforced, collaborators must sign in with Microsoft / Google (admins keep a fallback).
    if (company.ssoEnforced && user.platformRole === "employee")
      return { error: "Votre entreprise impose la connexion via Microsoft 365 ou Google Workspace." };
  }
  attempts.delete(key);
  await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));
  await audit({ companyId: user.companyId, userId: user.id, action: "auth.login", ip });
  await createSession(user.id);

  if (user.platformRole === "superadmin") redirect("/superadmin");
  const safeNext = next && next.startsWith("/app") && !next.startsWith("//") ? next : null;
  redirect(safeNext ?? "/app");
}

export async function logoutAction() {
  const u = await getCurrentUser();
  if (u) await audit({ companyId: u.companyId, userId: u.id, action: "auth.logout" });
  await destroySession();
  redirect("/login");
}

const inviteSchema = z.object({
  token: z.string().min(10),
  name: z.string().trim().min(2, "Indiquez votre nom.").max(120),
  password: passwordSchema,
});

export async function acceptInviteAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = inviteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(schema.users.inviteToken, parsed.data.token) });
  if (!user || !user.inviteExpiresAt || user.inviteExpiresAt < new Date())
    return { error: "Cette invitation est invalide ou a expiré." };
  await db
    .update(schema.users)
    .set({
      name: parsed.data.name,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
      inviteToken: null,
      inviteExpiresAt: null,
      active: true,
      lastLoginAt: new Date(),
    })
    .where(eq(schema.users.id, user.id));
  await audit({ companyId: user.companyId, userId: user.id, action: "employee.invite_accepted" });
  await createSession(user.id);
  redirect("/app/assistant");
}

export async function changePasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  const u = await getCurrentUser();
  if (!u) return { error: "Non authentifié" };
  const current = String(form.get("current") ?? "");
  const next = passwordSchema.safeParse(form.get("next"));
  if (!next.success) return { error: next.error.issues[0].message };
  if (!u.passwordHash || !(await bcrypt.compare(current, u.passwordHash)))
    return { error: "Mot de passe actuel incorrect." };
  const db = await getDb();
  await db
    .update(schema.users)
    .set({ passwordHash: await bcrypt.hash(next.data, 12) })
    .where(eq(schema.users.id, u.id));
  await audit({ companyId: u.companyId, userId: u.id, action: "auth.password_changed" });
  return { message: "Mot de passe mis à jour." };
}
