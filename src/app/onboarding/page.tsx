import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { getAIConfig } from "@/lib/ai";
import { Wizard } from "./wizard";

export const metadata = { title: "Configuration de l'espace" };

export default async function OnboardingPage() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (!u.companyId || !u.company || u.platformRole !== "admin") redirect("/app");
  const db = await getDb();
  const [profile, values, departments, roles, docs, cfg] = await Promise.all([
    db.query.companyProfiles.findFirst({ where: eq(schema.companyProfiles.companyId, u.companyId) }),
    db.select().from(schema.companyValues).where(eq(schema.companyValues.companyId, u.companyId)).orderBy(asc(schema.companyValues.position)),
    db.select().from(schema.departments).where(eq(schema.departments.companyId, u.companyId)).orderBy(asc(schema.departments.createdAt)),
    db.select().from(schema.roles).where(eq(schema.roles.companyId, u.companyId)),
    db
      .select({ id: schema.documents.id, name: schema.documents.name, indexStatus: schema.documents.indexStatus, indexError: schema.documents.indexError })
      .from(schema.documents)
      .where(eq(schema.documents.companyId, u.companyId)),
    getAIConfig(u.companyId),
  ]);

  return (
    <Wizard
      initialStep={u.company.onboardingCompleted ? 1 : u.company.onboardingStep}
      company={u.company}
      profile={profile!}
      values={values}
      departments={departments}
      roles={roles}
      docs={docs}
      cfg={cfg}
      aiReady={!!cfg.apiKeyEncrypted || !!process.env.OPENAI_API_KEY}
    />
  );
}
