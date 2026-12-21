"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, notInArray } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { apiUser, destroySession } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { deleteCompanyFiles } from "@/lib/storage";
import { randomToken } from "@/lib/secrets";
import type { ActionState } from "./auth";

const str = (max = 5000) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

function fail(e: unknown): ActionState {
  if (e instanceof z.ZodError) return { error: e.issues[0].message };
  return { error: (e as Error).message || "Erreur inattendue" };
}

/* ---------------- Company general information ---------------- */

const generalSchema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(120),
  industry: str(120),
  description: str(4000),
  size: str(20),
  country: str(80),
  language: z.string().trim().max(5).default("fr"),
  website: str(300),
});

export async function saveGeneralAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser("identity.manage");
    const data = generalSchema.parse(Object.fromEntries(form));
    if (data.website && !/^https?:\/\//.test(data.website)) data.website = `https://${data.website}`;
    let logo: string | undefined;
    const file = form.get("logo");
    if (file instanceof File && file.size > 0) {
      if (!/^image\/(png|jpe?g|svg\+xml|webp)$/.test(file.type)) return { error: "Logo : format PNG, JPG, SVG ou WEBP." };
      if (file.size > 400_000) return { error: "Logo trop lourd (400 Ko maximum)." };
      logo = `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
    }
    const db = await getDb();
    await db
      .update(schema.companies)
      .set({ ...data, ...(logo ? { logo } : {}), updatedAt: new Date() })
      .where(eq(schema.companies.id, u.companyId));
    await advanceOnboarding(u.companyId, 2, form);
    await audit({ companyId: u.companyId, userId: u.id, action: "company.updated" });
    revalidatePath("/app", "layout");
    return { message: "Informations enregistrées." };
  } catch (e) {
    return fail(e);
  }
}

/* ---------------- Institutional identity ---------------- */

const identitySchema = z.object({
  vision: str(),
  mission: str(),
  philosophy: str(),
  culture: str(),
  expectedBehaviors: str(),
  ethics: str(),
  communicationStyle: str(),
  generalPolicies: str(10000),
});

export async function saveIdentityAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser("identity.manage");
    const raw = Object.fromEntries(form);
    const data = identitySchema.parse(raw);
    const db = await getDb();
    // Only update fields that were actually present in the form.
    const patch = Object.fromEntries(Object.entries(data).filter(([k]) => k in raw));
    await db
      .update(schema.companyProfiles)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(schema.companyProfiles.companyId, u.companyId));

    // Values: arrays valueName[] / valueDescription[]
    if (form.has("valueName")) {
      const names = form.getAll("valueName").map(String);
      const descs = form.getAll("valueDescription").map(String);
      const values = names
        .map((n, i) => ({ name: n.trim().slice(0, 120), description: descs[i]?.trim().slice(0, 1000) || null }))
        .filter((v) => v.name);
      await db.transaction(async (tx) => {
        await tx.delete(schema.companyValues).where(eq(schema.companyValues.companyId, u.companyId));
        if (values.length)
          await tx
            .insert(schema.companyValues)
            .values(values.map((v, i) => ({ ...v, companyId: u.companyId, position: i })));
      });
    }
    await advanceOnboarding(u.companyId, 3, form);
    await audit({ companyId: u.companyId, userId: u.id, action: "identity.updated", metadata: { fields: Object.keys(patch) } });
    revalidatePath("/app", "layout");
    return { message: "Identité institutionnelle enregistrée." };
  } catch (e) {
    return fail(e);
  }
}

/* ---------------- Organisation (onboarding step 3) ---------------- */

export async function saveOrganizationAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser("employees.manage");
    const db = await getDb();
    const ids = form.getAll("deptId").map(String);
    const names = form.getAll("deptName").map(String);
    const managers = form.getAll("deptManager").map(String);
    const descs = form.getAll("deptDescription").map(String);
    const rows = names
      .map((n, i) => ({
        id: /^[0-9a-f-]{36}$/i.test(ids[i] ?? "") ? ids[i] : null,
        name: n.trim().slice(0, 120),
        managerName: managers[i]?.trim().slice(0, 120) || null,
        description: descs[i]?.trim().slice(0, 1000) || null,
      }))
      .filter((r) => r.name);

    await db.transaction(async (tx) => {
      const keep = rows.map((r) => r.id).filter((x): x is string => !!x);
      await tx
        .delete(schema.departments)
        .where(
          and(
            eq(schema.departments.companyId, u.companyId),
            ...(keep.length ? [notInArray(schema.departments.id, keep)] : []),
          ),
        );
      for (const r of rows) {
        if (r.id)
          await tx
            .update(schema.departments)
            .set({ name: r.name, managerName: r.managerName, description: r.description })
            .where(and(eq(schema.departments.id, r.id), eq(schema.departments.companyId, u.companyId)));
        else
          await tx
            .insert(schema.departments)
            .values({ companyId: u.companyId, name: r.name, managerName: r.managerName, description: r.description });
      }
      await tx
        .update(schema.companyProfiles)
        .set({
          validationCircuits: String(form.get("validationCircuits") ?? "").slice(0, 5000) || null,
          responsibilities: String(form.get("responsibilities") ?? "").slice(0, 5000) || null,
          updatedAt: new Date(),
        })
        .where(eq(schema.companyProfiles.companyId, u.companyId));
    });

    // Roles
    if (form.has("roleTitle")) {
      const titles = form.getAll("roleTitle").map(String);
      const resp = form.getAll("roleResponsibilities").map(String);
      const roleRows = titles
        .map((t, i) => ({ title: t.trim().slice(0, 120), responsibilities: resp[i]?.trim().slice(0, 2000) || null }))
        .filter((r) => r.title);
      await db.transaction(async (tx) => {
        await tx.delete(schema.roles).where(eq(schema.roles.companyId, u.companyId));
        if (roleRows.length) await tx.insert(schema.roles).values(roleRows.map((r) => ({ ...r, companyId: u.companyId })));
      });
    }
    await advanceOnboarding(u.companyId, 4, form);
    await audit({ companyId: u.companyId, userId: u.id, action: "organization.updated" });
    revalidatePath("/app", "layout");
    return { message: "Organisation enregistrée." };
  } catch (e) {
    return fail(e);
  }
}

/* ---------------- Onboarding flow ---------------- */

async function advanceOnboarding(companyId: string, toStep: number, form: FormData) {
  if (form.get("_onboarding") !== "1") return;
  const db = await getDb();
  const c = await db.query.companies.findFirst({ where: eq(schema.companies.id, companyId) });
  if (c && !c.onboardingCompleted && c.onboardingStep < toStep)
    await db.update(schema.companies).set({ onboardingStep: toStep }).where(eq(schema.companies.id, companyId));
}

export async function setOnboardingStepAction(step: number) {
  const u = await apiUser();
  if (u.platformRole !== "admin") return;
  const db = await getDb();
  await db
    .update(schema.companies)
    .set({ onboardingStep: Math.min(Math.max(step, 1), 5) })
    .where(eq(schema.companies.id, u.companyId));
  revalidatePath("/onboarding");
}

export async function completeOnboardingAction() {
  const u = await apiUser("ai.configure");
  const db = await getDb();
  await db
    .update(schema.companies)
    .set({ onboardingCompleted: true, onboardingStep: 5, updatedAt: new Date() })
    .where(eq(schema.companies.id, u.companyId));
  await audit({ companyId: u.companyId, userId: u.id, action: "onboarding.completed" });
  redirect("/app?welcome=1");
}

/* ---------------- Settings ---------------- */

export async function saveWebhookAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser();
    if (u.platformRole !== "admin") return { error: "Réservé aux administrateurs." };
    const url = String(form.get("webhookUrl") ?? "").trim();
    if (url) {
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        return { error: "URL invalide." };
      }
      if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:")
        return { error: "Le webhook doit utiliser HTTPS." };
    }
    const db = await getDb();
    const c = await db.query.companies.findFirst({ where: eq(schema.companies.id, u.companyId) });
    await db
      .update(schema.companies)
      .set({ webhookUrl: url || null, webhookSecret: c?.webhookSecret ?? randomToken(24) })
      .where(eq(schema.companies.id, u.companyId));
    await audit({ companyId: u.companyId, userId: u.id, action: "settings.webhook_updated" });
    revalidatePath("/app/settings");
    return { message: url ? "Webhook enregistré." : "Webhook désactivé." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCompanyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const u = await apiUser();
  if (u.platformRole !== "admin") return { error: "Réservé aux administrateurs." };
  if (String(form.get("confirm") ?? "").trim() !== u.company.name)
    return { error: "Saisissez exactement le nom de l'entreprise pour confirmer." };
  const db = await getDb();
  await audit({ companyId: null, userId: u.id, action: "company.deleted", targetType: "company", targetId: u.companyId, metadata: { name: u.company.name } });
  await db.delete(schema.companies).where(eq(schema.companies.id, u.companyId)); // cascades all tenant data
  await deleteCompanyFiles(u.companyId);
  await destroySession();
  redirect("/");
}

/* ---------------- SSO & privacy (GDPR) ---------------- */

const domainRe = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

export async function saveSsoAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser();
    if (u.platformRole !== "admin") return { error: "Réservé aux administrateurs." };
    const domains = String(form.get("ssoDomains") ?? "")
      .split(/[\s,;]+/)
      .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
      .filter(Boolean);
    const bad = domains.find((d) => !domainRe.test(d));
    if (bad) return { error: `Domaine invalide : ${bad}` };
    const generic = ["gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "icloud.com", "live.com"];
    if (domains.some((d) => generic.includes(d))) return { error: "Les domaines de messagerie grand public ne peuvent pas être utilisés." };
    const db = await getDb();
    // A domain can only belong to one company on the instance.
    const others = await db.select({ id: schema.companies.id, d: schema.companies.ssoDomains }).from(schema.companies);
    const taken = domains.find((d) => others.some((o) => o.id !== u.companyId && o.d.includes(d)));
    if (taken) return { error: `Le domaine ${taken} est déjà déclaré par un autre espace.` };
    const autoProvision = form.get("ssoAutoProvision") === "on";
    const enforced = form.get("ssoEnforced") === "on";
    if ((autoProvision || enforced) && domains.length === 0) return { error: "Déclarez au moins un domaine." };
    await db
      .update(schema.companies)
      .set({ ssoDomains: [...new Set(domains)], ssoAutoProvision: autoProvision, ssoEnforced: enforced, updatedAt: new Date() })
      .where(eq(schema.companies.id, u.companyId));
    await audit({ companyId: u.companyId, userId: u.id, action: "settings.sso_updated", metadata: { domains, autoProvision, enforced } });
    revalidatePath("/app/settings");
    return { message: "Paramètres SSO enregistrés." };
  } catch (e) {
    return fail(e);
  }
}

export async function saveRetentionAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const u = await apiUser();
    if (u.platformRole !== "admin") return { error: "Réservé aux administrateurs." };
    const raw = String(form.get("retentionDays") ?? "");
    const days = raw === "" ? null : Number(raw);
    if (days !== null && (!Number.isInteger(days) || days < 7 || days > 3650))
      return { error: "Durée invalide (entre 7 et 3650 jours)." };
    const db = await getDb();
    await db.update(schema.companies).set({ retentionDays: days, updatedAt: new Date() }).where(eq(schema.companies.id, u.companyId));
    await audit({ companyId: u.companyId, userId: u.id, action: "privacy.retention_updated", metadata: { days } });
    if (days) {
      const { enqueue } = await import("@/lib/jobs");
      await enqueue("retention.purge", null);
    }
    revalidatePath("/app/privacy");
    return { message: days ? `Les conversations seront supprimées après ${days} jours.` : "Conservation illimitée." };
  } catch (e) {
    return fail(e);
  }
}
