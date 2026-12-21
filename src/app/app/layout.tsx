import { AppShell } from "@/components/app-shell";
import { can, requireCompanyUser } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const u = await requireCompanyUser();
  return (
    <AppShell
      flags={{
        admin: u.platformRole === "admin",
        kb: can(u, "kb.manage"),
        employees: can(u, "employees.manage"),
        identity: can(u, "identity.manage"),
        analytics: can(u, "analytics.view"),
        ai: can(u, "ai.configure"),
      }}
      company={{ name: u.company.name, logo: u.company.logo }}
      user={{ name: u.name, email: u.email, role: u.platformRole }}
    >
      {children}
    </AppShell>
  );
}
