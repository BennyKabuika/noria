import { asc, count, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { PageContainer } from "@/components/app-shell";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { OrganizationForm } from "@/components/forms/company-forms";
import { requirePagePermission } from "@/lib/auth";

export const metadata = { title: "Departments" };

export default async function DepartmentsPage() {
  const u = await requirePagePermission("employees.manage");
  const db = await getDb();
  const [departments, roles, profile, members] = await Promise.all([
    db.select().from(schema.departments).where(eq(schema.departments.companyId, u.companyId)).orderBy(asc(schema.departments.createdAt)),
    db.select().from(schema.roles).where(eq(schema.roles.companyId, u.companyId)),
    db.query.companyProfiles.findFirst({ where: eq(schema.companyProfiles.companyId, u.companyId) }),
    db
      .select({ dept: schema.users.departmentId, n: count() })
      .from(schema.users)
      .where(eq(schema.users.companyId, u.companyId))
      .groupBy(schema.users.departmentId),
  ]);
  const countOf = (id: string) => members.find((m) => m.dept === id)?.n ?? 0;

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader title="Departments" description="Structure de l'organisation, responsables, rôles et circuits de validation. Les départements déterminent l'accès aux documents." />
      {departments.length > 0 && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => (
            <Card key={d.id} className="p-4">
              <p className="font-medium text-slate-900">{d.name}</p>
              <p className="mt-0.5 text-[13px] text-slate-500">{d.managerName ? `Responsable : ${d.managerName}` : "Aucun responsable"}</p>
              <p className="mt-2 text-xs text-slate-400">
                {countOf(d.id)} collaborateur{countOf(d.id) > 1 ? "s" : ""}
              </p>
            </Card>
          ))}
        </div>
      )}
      <Card>
        <CardHeader title="Organisation" description="Supprimer un département retire l'affectation des collaborateurs concernés." />
        <div className="p-5">
          <OrganizationForm
            departments={departments}
            roles={roles}
            validationCircuits={profile?.validationCircuits ?? null}
            responsibilities={profile?.responsibilities ?? null}
          />
        </div>
      </Card>
    </PageContainer>
  );
}
