"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { deleteCompanyFiles } from "@/lib/storage";

async function requireSuper() {
  const u = await getCurrentUser();
  if (!u || u.platformRole !== "superadmin") throw new Error("Accès refusé");
  return u;
}

export async function setCompanyStatusAction(id: string, status: "active" | "suspended") {
  const u = await requireSuper();
  const db = await getDb();
  await db.update(schema.companies).set({ status, updatedAt: new Date() }).where(eq(schema.companies.id, id));
  await audit({ companyId: id, userId: u.id, action: `superadmin.company_${status}` });
  revalidatePath("/superadmin");
}

export async function setCompanyPlanAction(id: string, plan: string) {
  const u = await requireSuper();
  if (!["trial", "starter", "business", "enterprise"].includes(plan)) throw new Error("Offre invalide");
  const db = await getDb();
  await db.update(schema.companies).set({ plan, updatedAt: new Date() }).where(eq(schema.companies.id, id));
  await audit({ companyId: id, userId: u.id, action: "superadmin.plan_changed", metadata: { plan } });
  revalidatePath("/superadmin");
}

export async function deleteCompanyBySuperAction(id: string) {
  const u = await requireSuper();
  const db = await getDb();
  await db.delete(schema.companies).where(eq(schema.companies.id, id));
  await deleteCompanyFiles(id);
  await audit({ companyId: null, userId: u.id, action: "superadmin.company_deleted", targetId: id });
  revalidatePath("/superadmin");
}
