"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { Logo, cn } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { logoutAction } from "@/actions/auth";

export type NavFlags = {
  admin: boolean;
  kb: boolean;
  employees: boolean;
  identity: boolean;
  analytics: boolean;
  ai: boolean;
};

const items = (f: NavFlags) =>
  [
    { href: "/app", label: "Overview", icon: LayoutDashboard, show: f.admin || f.analytics, exact: true },
    { href: "/app/assistant", label: "AI Assistant", icon: Bot, show: true },
    { href: "/app/knowledge", label: "Knowledge Base", icon: BookOpen, show: true },
    { href: "/app/identity", label: "Company Identity", icon: Building2, show: true },
    { href: "/app/employees", label: "Employees", icon: Users, show: f.employees },
    { href: "/app/departments", label: "Departments", icon: Network, show: f.employees },
    { href: "/app/ai-settings", label: "AI Settings", icon: SlidersHorizontal, show: f.ai },
    { href: "/app/analytics", label: "Analytics", icon: BarChart3, show: f.analytics },
    { href: "/app/privacy", label: "Privacy & Data", icon: ShieldCheck, show: true },
    { href: "/app/settings", label: "Settings", icon: Settings, show: true },
  ].filter((i) => i.show);

export function AppShell({
  children,
  flags,
  company,
  user,
}: {
  children: React.ReactNode;
  flags: NavFlags;
  company: { name: string; logo: string | null };
  user: { name: string; email: string; role: string };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="relative flex flex-1 flex-col gap-0.5 overflow-y-auto px-3">
      {items(flags).map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            onClick={() => setOpen(false)}
            className={cn(
              "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors",
              active ? "bg-white/[0.08] text-white ring-1 ring-white/10" : "text-slate-400 hover:bg-white/[0.04] hover:text-white",
            )}
          >
            <i.icon className={cn("h-4 w-4", active ? "text-cyan" : "text-slate-500 group-hover:text-slate-300")} />
            {i.label}
          </Link>
        );
      })}
    </nav>
  );

  const sidebar = (
    <div className="keep-colors relative flex h-full flex-col overflow-hidden bg-ink-990 py-4 text-mist">
      <div className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-cyan/10 blur-3xl" />
      <div className="mb-5 flex items-center justify-between px-5">
        <Link href="/app/assistant">
          <Logo tone="dark" />
        </Link>
        <button className="rounded-md p-1 text-slate-400 lg:hidden" onClick={() => setOpen(false)} aria-label="Fermer">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="relative mx-3 mb-4 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2">
        {company.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={company.logo} alt="" className="h-7 w-7 rounded-md bg-white object-contain p-0.5" />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-brand-400 to-brand-700 text-xs font-semibold text-white">
            {company.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-white">{company.name}</p>
          <p className="text-[11px] text-slate-400">{user.role === "admin" ? "Administrateur" : "Collaborateur"}</p>
        </div>
      </div>
      {nav}
      <div className="relative mx-3 mt-4 flex items-center gap-2.5 border-t border-white/10 px-2 pt-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan/15 text-xs font-semibold text-cyan">
          {user.name
            .split(" ")
            .map((p) => p[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-white">{user.name}</p>
          <p className="truncate text-[11px] text-slate-400">{user.email}</p>
        </div>
        <ThemeToggle bare className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" />
        <form action={logoutAction}>
          <button className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" title="Se déconnecter">
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-fade-in shadow-xl">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-md p-1.5 text-slate-600" aria-label="Menu">
            <Menu className="h-5 w-5" />
          </button>
          <Logo />
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

export function PageContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 py-8 sm:px-8", className)}>{children}</div>;
}
