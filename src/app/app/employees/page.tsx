import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { PageContainer } from "@/components/app-shell";
import { Badge, Card, PageHeader } from "@/components/ui";
import { requirePagePermission, PERMISSIONS } from "@/lib/auth";
import { EmployeeRowActions, InviteButton } from "./client";

export const metadata = { title: "Employees" };

export default async function EmployeesPage() {
  const u = await requirePagePermission("employees.manage");
  const db = await getDb();
  const [users, departments, grants] = await Promise.all([
    db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        role: schema.users.platformRole,
        jobTitle: schema.users.jobTitle,
        departmentId: schema.users.departmentId,
        active: schema.users.active,
        invited: schema.users.inviteToken,
        lastLoginAt: schema.users.lastLoginAt,
        hasPassword: schema.users.passwordHash,
      })
      .from(schema.users)
      .where(eq(schema.users.companyId, u.companyId))
      .orderBy(asc(schema.users.createdAt)),
    db.select({ id: schema.departments.id, name: schema.departments.name }).from(schema.departments).where(eq(schema.departments.companyId, u.companyId)),
    db.select().from(schema.permissions).where(eq(schema.permissions.companyId, u.companyId)),
  ]);
  const deptName = (id: string | null) => departments.find((d) => d.id === id)?.name;

  return (
    <PageContainer>
      <PageHeader
        title="Employees"
        description="Invitez vos collaborateurs, affectez-les à un département et définissez leurs permissions."
        actions={<InviteButton departments={departments} canInviteAdmin={u.platformRole === "admin"} />}
      />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/60 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Collaborateur</th>
                <th className="px-4 py-2.5 font-medium">Département</th>
                <th className="px-4 py-2.5 font-medium">Rôle</th>
                <th className="px-4 py-2.5 font-medium">Statut</th>
                <th className="px-4 py-2.5 font-medium">Dernière connexion</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((e) => {
                const perms = grants.filter((g) => g.userId === e.id).map((g) => g.permission);
                return (
                  <tr key={e.id} className={e.active ? "" : "opacity-60"}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {e.name} {e.id === u.id && <span className="text-xs font-normal text-slate-400">(vous)</span>}
                      </p>
                      <p className="text-xs text-slate-500">
                        {e.email}
                        {e.jobTitle && ` · ${e.jobTitle}`}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-slate-600">{deptName(e.departmentId) ?? "—"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={e.role === "admin" ? "violet" : "gray"}>{e.role === "admin" ? "Administrateur" : "Collaborateur"}</Badge>
                      {perms.length > 0 && e.role !== "admin" && (
                        <p className="mt-1 text-[11px] text-slate-500" title={perms.map((p) => PERMISSIONS[p as keyof typeof PERMISSIONS]).join(", ")}>
                          +{perms.length} permission{perms.length > 1 ? "s" : ""}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {!e.active ? (
                        <Badge tone="red">Désactivé</Badge>
                      ) : e.invited && !e.hasPassword ? (
                        <Badge tone="amber">Invitation envoyée</Badge>
                      ) : (
                        <Badge tone="green">Actif</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-slate-500">{e.lastLoginAt ? new Date(e.lastLoginAt).toLocaleDateString("fr-FR") : "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <EmployeeRowActions
                        employee={{ id: e.id, name: e.name, role: e.role, jobTitle: e.jobTitle, departmentId: e.departmentId, active: e.active, pendingInvite: !!e.invited && !e.hasPassword }}
                        permissions={perms}
                        departments={departments}
                        isSelf={e.id === u.id}
                        isAdmin={u.platformRole === "admin"}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </PageContainer>
  );
}
