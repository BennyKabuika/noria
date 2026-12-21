import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "./session-token";
import type { Company, User } from "@/db/schema";

export const PERMISSIONS = {
  "kb.manage": "Gérer la base de connaissances",
  "docs.confidential": "Accéder aux documents réservés à la direction",
  "employees.manage": "Gérer les collaborateurs",
  "identity.manage": "Modifier l'identité institutionnelle",
  "analytics.view": "Consulter les statistiques",
  "ai.configure": "Configurer l'assistant IA",
} as const;
export type Permission = keyof typeof PERMISSIONS;

export type SessionUser = User & { company: Company | null; grants: Permission[] };

export class AuthError extends Error {
  constructor(
    message: string,
    public status = 401,
  ) {
    super(message);
  }
}

export async function createSession(userId: string) {
  const token = await signSession({ uid: userId });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // On-premise instances served over plain HTTP on an internal network cannot use Secure cookies.
    secure: process.env.NODE_ENV === "production" && !(process.env.APP_URL ?? "").startsWith("http://"),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Loads the user from the database on every request so deactivation takes effect immediately. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = await verifySession(token);
  if (!payload) return null;
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, payload.uid) });
  if (!user || !user.active) return null;
  let company: Company | null = null;
  if (user.companyId) {
    company = (await db.query.companies.findFirst({ where: eq(schema.companies.id, user.companyId) })) ?? null;
    if (!company || company.status !== "active") return null;
  }
  const grants = user.companyId
    ? (
        await db
          .select({ p: schema.permissions.permission })
          .from(schema.permissions)
          .where(and(eq(schema.permissions.userId, user.id), eq(schema.permissions.companyId, user.companyId)))
      ).map((r) => r.p as Permission)
    : [];
  return { ...user, company, grants };
}

export function isAdmin(u: SessionUser) {
  return u.platformRole === "admin";
}

export function can(u: SessionUser, p: Permission): boolean {
  return u.platformRole === "admin" || u.grants.includes(p);
}

/** For pages: redirect when not signed in or not part of a company. */
export async function requireCompanyUser(): Promise<SessionUser & { company: Company; companyId: string }> {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (u.platformRole === "superadmin") redirect("/superadmin");
  if (!u.company || !u.companyId) redirect("/login");
  if (!u.company.onboardingCompleted && u.platformRole === "admin") redirect("/onboarding");
  return u as SessionUser & { company: Company; companyId: string };
}

export async function requirePagePermission(p: Permission) {
  const u = await requireCompanyUser();
  if (!can(u, p)) redirect("/app/assistant");
  return u;
}

/** For server actions / route handlers: throws instead of redirecting. */
export async function apiUser(p?: Permission) {
  const u = await getCurrentUser();
  if (!u || !u.companyId || !u.company) throw new AuthError("Non authentifié", 401);
  if (p && !can(u, p)) throw new AuthError("Permission refusée", 403);
  return u as SessionUser & { company: Company; companyId: string };
}

export async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() ?? h.get("x-real-ip") ?? null;
}
