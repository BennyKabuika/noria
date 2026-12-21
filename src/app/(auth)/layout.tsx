import Link from "next/link";
import { NoriaMark } from "@/components/brand";
import { Logo } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,540px)]">
      <aside className="noria-dark keep-colors relative hidden overflow-hidden p-12 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="noria-glow absolute inset-0" />
        <div aria-hidden className="noria-grid absolute inset-0" />
        <div aria-hidden className="hero-mark pointer-events-none absolute -right-40 top-1/2 -translate-y-1/2 opacity-[0.12]">
          <NoriaMark size={620} tone="dark" />
        </div>
        <Link href="/" className="relative">
          <Logo tone="dark" />
        </Link>
        <div className="relative max-w-lg">
          <p className="eyebrow text-cyan">Your company&apos;s intelligence</p>
          <p className="mt-5 text-[44px] font-bold leading-[1.02] tracking-[-0.035em] text-white">
            Votre culture.
            <br />
            Vos règles.
            <br />
            <span className="text-gradient">Une seule voix.</span>
          </p>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-slate-400">
            Un assistant qui répond à partir de vos documents validés, cite ses sources et signale ce qu&apos;il ne sait pas.
          </p>
        </div>
        <p className="eyebrow relative text-slate-500">Hébergé chez vous · Vos données restent les vôtres</p>
      </aside>
      <main className="relative flex items-center justify-center bg-white px-6 py-12">
        <ThemeToggle bare className="absolute right-5 top-5 size-9 rounded-full border border-slate-200 text-slate-500 hover:text-slate-900" />
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-10 inline-block lg:hidden">
            <Logo />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
