import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { PageContainer } from "@/components/app-shell";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { GeneralForm, IdentityForm } from "@/components/forms/company-forms";
import { can, requireCompanyUser } from "@/lib/auth";

export const metadata = { title: "Company Identity" };

const blocks = [
  ["vision", "Vision"],
  ["mission", "Mission"],
  ["philosophy", "Philosophie de travail"],
  ["culture", "Culture d'entreprise"],
  ["expectedBehaviors", "Comportements attendus"],
  ["ethics", "Principes éthiques"],
  ["communicationStyle", "Communication"],
  ["generalPolicies", "Politiques générales"],
] as const;

export default async function IdentityPage() {
  const u = await requireCompanyUser();
  const db = await getDb();
  const [profile, values] = await Promise.all([
    db.query.companyProfiles.findFirst({ where: eq(schema.companyProfiles.companyId, u.companyId) }),
    db.select().from(schema.companyValues).where(eq(schema.companyValues.companyId, u.companyId)).orderBy(asc(schema.companyValues.position)),
  ]);
  const editable = can(u, "identity.manage");

  if (!editable) {
    return (
      <PageContainer className="max-w-3xl">
        <PageHeader title={u.company.name} description={u.company.description ?? "Identité institutionnelle de l'entreprise."} />
        {values.length > 0 && (
          <Card className="mb-4 p-5">
            <h2 className="mb-3 text-[15px] font-semibold">Nos valeurs</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {values.map((v) => (
                <div key={v.id} className="rounded-lg border border-slate-200 p-3">
                  <p className="font-medium text-slate-900">{v.name}</p>
                  {v.description && <p className="mt-0.5 text-[13px] text-slate-600">{v.description}</p>}
                </div>
              ))}
            </div>
          </Card>
        )}
        <div className="space-y-4">
          {blocks.map(([k, label]) =>
            profile?.[k] ? (
              <Card key={k} className="p-5">
                <h2 className="mb-1.5 text-[15px] font-semibold">{label}</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{profile[k]}</p>
              </Card>
            ) : null,
          )}
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Company Identity"
        description="Ce profil institutionnel est transmis à l'assistant à chaque question : il façonne ses réponses et son ton."
      />
      <div className="space-y-4">
        <Card>
          <CardHeader title="Identité institutionnelle" description="Vision, mission, valeurs, culture, éthique et politiques générales." />
          <div className="p-5">
            <IdentityForm profile={profile!} values={values} showPolicies />
          </div>
        </Card>
        <Card>
          <CardHeader title="Informations générales" />
          <div className="p-5">
            <GeneralForm company={u.company} />
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}
