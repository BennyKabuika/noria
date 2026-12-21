import Link from "next/link";
import { ArrowRight, ChevronDown, Menu, Play } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/ui";
import type { Copy } from "@/content/landing";
import { sectorHref, teamHref } from "@/content/solutions";
import type { Lang } from "@/lib/i18n";

type Item = { href: string; title: string; text?: string };

function MenuLink({ item }: { item: Item }) {
  const cls = "group/item block rounded-xl px-3 py-2.5 transition hover:bg-surface-2";
  const body = (
    <>
      <span className="block text-[14px] font-medium text-fg">{item.title}</span>
      {item.text && <span className="mt-0.5 block text-[12.5px] text-fg-3">{item.text}</span>}
    </>
  );
  const href = item.href.startsWith("#") ? `/${item.href}` : item.href;
  return (
    <Link href={href} className={cls}>
      {body}
    </Link>
  );
}

/** Opens on hover and on keyboard focus (CSS only, works before hydration). */
function Dropdown({ label, children, width }: { label: string; children: React.ReactNode; width: string }) {
  return (
    <li className="group relative">
      <button type="button" className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-[14px] text-fg-2 transition group-hover:text-fg group-focus-within:text-fg">
        {label}
        <ChevronDown className="size-3.5 transition group-hover:rotate-180 group-focus-within:rotate-180" />
      </button>
      <div
        className={`invisible absolute -left-3 top-full z-30 pt-3 opacity-0 transition duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 ${width}`}
      >
        <div className="rounded-2xl border border-line bg-page p-3 shadow-[0_24px_60px_-20px_rgb(16_27_53_/_0.35)]">{children}</div>
      </div>
    </li>
  );
}

export function SiteHeader({ t, lang, path = "/" }: { t: Copy; lang: Lang; path?: string }) {
  const other = lang === "fr" ? "en" : "fr";
  const teams: Item[] = t.teams.items.map((x) => ({ href: teamHref(x.id), title: x.label }));
  const sectors: Item[] = t.sectors.items.map((x) => ({ href: sectorHref(x.icon), title: x.name }));

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-inv text-inv-fg">
        <Link href="/#gains" className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-6 py-2.5 text-[13px]">
          <span className="opacity-80">{t.announce.text}</span>
          <span className="inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline">
            {t.announce.link} <ArrowRight className="size-3.5" />
          </span>
        </Link>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-page/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-6">
            <Link href="/" aria-label="NORIA" className="shrink-0">
              <Logo />
            </Link>
            <nav aria-label="Navigation principale" className="hidden lg:block">
              <ul className="flex items-center">
                <Dropdown label={t.menu.product} width="w-[640px]">
                  <div className="grid grid-cols-[220px_1fr] gap-3">
                    <Link href="/#produit" className="group/demo relative flex flex-col justify-end overflow-hidden rounded-xl bg-ink-990 p-4 text-white">
                      {/* eslint-disable-next-line @next/next/no-img-element -- static poster from /public */}
                      <img src="/video/noria-demo-poster.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60 transition group-hover/demo:scale-105" />
                      <span className="relative flex size-8 items-center justify-center rounded-full bg-white text-ink-950">
                        <Play className="size-3.5 fill-current" />
                      </span>
                      <span className="relative mt-16 block text-[15px] font-semibold">{t.menu.overview.title}</span>
                      <span className="relative block text-[12.5px] text-white/70">{t.menu.overview.text}</span>
                    </Link>
                    <div>
                      {t.menu.productItems.map((i) => (
                        <MenuLink key={i.href} item={i} />
                      ))}
                    </div>
                  </div>
                </Dropdown>
                <Dropdown label={t.menu.solutions} width="w-[560px]">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { title: t.menu.byTeam, items: teams },
                      { title: t.menu.bySector, items: sectors },
                    ].map((col) => (
                      <div key={col.title}>
                        <p className="px-3 pb-1 pt-2 text-[12px] font-medium text-fg-4">{col.title}</p>
                        {col.items.map((i) => (
                          <Link key={i.title} href={i.href} className="block rounded-lg px-3 py-1.5 text-[14px] text-fg-2 transition hover:bg-surface-2 hover:text-fg">
                            {i.title}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                </Dropdown>
                <Dropdown label={t.menu.resources} width="w-[340px]">
                  {t.menu.resourceItems.map((i) => (
                    <MenuLink key={i.href} item={i} />
                  ))}
                </Dropdown>
                <li>
                  <Link href="/#securite" className="rounded-full px-3 py-2 text-[14px] text-fg-2 transition hover:text-fg">
                    {t.nav.security}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`/lang/${other}?next=${encodeURIComponent(path)}`}
              hrefLang={other}
              title={t.meta.switchTo}
              className="inline-flex h-9 items-center rounded-full px-2.5 text-[13px] font-medium text-fg-2 transition hover:bg-surface-2 hover:text-fg"
            >
              {t.meta.switchCode}
            </a>
            <ThemeToggle label={t.meta.theme} className="border-0" />
            <Link href="/login" className="hidden px-3 py-2 text-[14px] text-fg-2 hover:text-fg sm:block">
              {t.nav.login}
            </Link>
            <Link href="/signup" className="hidden h-10 items-center rounded-full bg-inv px-5 text-[14px] font-semibold text-inv-fg transition hover:opacity-85 min-[420px]:inline-flex">
              {t.nav.signup}
            </Link>
            {/* Mobile menu */}
            <details className="group relative lg:hidden">
              <summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-full text-fg-2 hover:bg-surface-2" aria-label="Menu">
                <Menu className="size-5" />
              </summary>
              <div className="absolute right-0 top-full mt-3 max-h-[75vh] w-[min(88vw,340px)] overflow-y-auto rounded-2xl border border-line bg-page p-3 shadow-xl">
                {t.menu.productItems.map((i) => (
                  <MenuLink key={i.href + i.title} item={i} />
                ))}
                {[
                  { title: t.menu.byTeam, items: teams },
                  { title: t.menu.bySector, items: sectors },
                ].map((col) => (
                  <div key={col.title} className="mt-2 border-t border-line pt-2">
                    <p className="px-3 pb-1 pt-1 text-[12px] font-medium text-fg-4">{col.title}</p>
                    {col.items.map((i) => (
                      <MenuLink key={i.href} item={i} />
                    ))}
                  </div>
                ))}
                <div className="mt-2 border-t border-line pt-2">
                  {t.menu.resourceItems.map((i) => (
                    <MenuLink key={i.href + i.title} item={i} />
                  ))}
                </div>
                <div className="mt-2 border-t border-line pt-2">
                  <MenuLink item={{ href: "/login", title: t.nav.login }} />
                  <MenuLink item={{ href: "/signup", title: t.nav.signup }} />
                </div>
              </div>
            </details>
          </div>
        </div>
      </header>
    </>
  );
}
