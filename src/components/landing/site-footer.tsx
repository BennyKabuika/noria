import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { NoriaMark } from "@/components/brand";
import { Logo } from "@/components/ui";
import type { Copy } from "@/content/landing";
import type { Lang } from "@/lib/i18n";

/** Closing call to action and column footer, shared by the home page and the solution pages. */
export function SiteFooter({ t, lang, path = "/" }: { t: Copy; lang: Lang; path?: string }) {
  return (
    <>
        {/* ---------- Final CTA (dark in both themes) ---------- */}
        <section className="mx-auto max-w-7xl px-6 pb-24">
          <div className="relative overflow-hidden rounded-[28px] bg-ink-990 px-8 py-20 sm:px-16">
            <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 opacity-[0.14]">
              <NoriaMark size={460} tone="dark" />
            </div>
            <h2 className="relative max-w-2xl text-[38px] font-bold leading-[1.02] tracking-[-0.035em] text-white sm:text-[56px]">
              {t.cta.title[0]} {t.cta.title[1]}
            </h2>
            <Link
              href="/signup"
              className="relative mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ink-950 transition hover:bg-mist"
            >
              {t.cta.button} <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      {/* ---------- Footer: columns ---------- */}
      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-fg-3">{t.footer.tagline}</p>
          </div>
          {[
            {
              title: t.footer.product,
              links: [
                ["/#produit", t.nav.demo],
                ["/#exemples", t.nav.examples],
                ["/#equipes", t.nav.teams],
                ["/#securite", t.nav.security],
              ],
            },
            {
              title: t.footer.resources,
              links: [
                ["/#gains", t.roi.eyebrow],
                ["/legal/dpa", t.footer.dpa],
                ["/legal/notice", t.footer.notice],
                ["/#faq", t.nav.faq],
              ],
            },
            {
              title: t.footer.account,
              links: [
                ["/login", t.nav.login],
                ["/signup", t.nav.signup],
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <p className="text-[13px] font-semibold text-fg">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map(([href, label]) => (
                  <li key={href}>
                    {href.startsWith("/#") ? (
                      <a href={href} className="text-[14px] text-fg-3 transition hover:text-fg">
                        {label}
                      </a>
                    ) : (
                      <Link href={href} className="text-[14px] text-fg-3 transition hover:text-fg">
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-6 text-[12.5px] text-fg-4 sm:flex-row">
            <span>© {new Date().getFullYear()} NORIA · Your Company&apos;s Intelligence</span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-3.5" /> {t.footer.hosted}
            </span>
            <span className="flex items-center gap-2">
              { }
              <a href={`/lang/fr?next=${encodeURIComponent(path)}`} className={lang === "fr" ? "font-semibold text-fg" : "hover:text-fg"}>
                Français
              </a>
              ·
              { }
              <a href={`/lang/en?next=${encodeURIComponent(path)}`} className={lang === "en" ? "font-semibold text-fg" : "hover:text-fg"}>
                English
              </a>
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
