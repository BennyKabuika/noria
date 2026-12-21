import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FileText } from "lucide-react";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { SolutionDemo } from "@/components/landing/solution-demo";
import { copy } from "@/content/landing";
import { getSolution, getSolutions, solutionPhotos, solutionsUi } from "@/content/solutions";
import { getLang } from "@/lib/i18n";

/** French typography: non-breaking space before ? : ; ! ». Harmless for English. */
const nb = (s: string) => s.replace(/ ([?:;!»])/g, "\u00a0$1");

const EYEBROW = "eyebrow text-fg-3";
const H2 = "text-[38px] font-bold leading-[1.02] tracking-[-0.035em] text-fg sm:text-[56px]";
const SECTION = "mx-auto max-w-7xl px-6 pb-32";
/** Illustrative counts for the "unanswered questions" card. */
const GAP_COUNTS = [14, 9, 6];

export async function generateMetadata({ params }: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = getSolution(await getLang(), slug);
  return s ? { title: s.label, description: s.sub } : {};
}

export default async function SolutionPage({ params }: PageProps<"/solutions/[slug]">) {
  const { slug } = await params;
  const lang = await getLang();
  const s = getSolution(lang, slug);
  if (!s) notFound();
  const t = copy[lang];
  const ui = solutionsUi[lang];
  const photo = solutionPhotos[s.slug];
  const others = getSolutions(lang).filter((x) => x.kind === s.kind && x.slug !== s.slug);

  return (
    <div className="site min-h-screen overflow-x-clip">
      <SiteHeader t={t} lang={lang} path={`/solutions/${s.slug}`} />

      <main>
        {/* ---------- Hero: text left, photo right (like the home page hero) ---------- */}
        <section className="mx-auto grid max-w-7xl gap-12 px-6 pb-20 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
          <div>
            <p className="text-[14px] font-medium text-tint">
              {ui.solutions} · {s.kind === "team" ? ui.byTeam : ui.bySector} · {s.label}
            </p>
            <h1 className="mt-5 text-[42px] font-bold leading-[1] tracking-[-0.045em] text-fg sm:text-[60px]">{nb(s.title)}</h1>
            <p className="mt-7 max-w-xl text-[18px] leading-relaxed text-fg-2">{nb(s.sub)}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-inv px-6 text-[15px] font-semibold text-inv-fg transition hover:opacity-85"
              >
                {t.hero.cta} <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/#produit"
                className="inline-flex h-12 items-center justify-center rounded-full border border-line-2 px-6 text-[15px] font-medium text-fg transition hover:bg-surface-2"
              >
                {t.hero.demo}
              </Link>
            </div>
          </div>
          {photo && (
            <figure>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-surface lg:aspect-[7/8]">
                <Image
                  src={`/images/solutions/${s.slug}.jpg`}
                  alt={photo.alt[lang]}
                  fill
                  priority
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-3 text-[12px] text-fg-4">
                {lang === "fr" ? "Photo" : "Photo by"} {photo.by} ·{" "}
                <a href="https://unsplash.com/?utm_source=noria&utm_medium=referral" className="underline-offset-2 hover:underline">
                  Unsplash
                </a>
              </figcaption>
            </figure>
          )}
        </section>

        {/* ---------- Animated example ---------- */}
        <section className="mx-auto max-w-6xl px-6 pb-28">
          <SolutionDemo
            items={s.demo.map((d) => ({ ...d, q: nb(d.q), a: nb(d.a) }))}
            docs={s.docs}
            team={s.label}
            labels={{
              ask: ui.ask,
              searching: ui.searching,
              docsPanel: ui.docsPanel,
              approved: ui.approved,
              sample: ui.sample,
              types: { rule: t.types.rule.label, info: t.types.info.label, reco: t.types.reco.label, none: t.types.none.label },
            }}
          />
        </section>

        {/* ---------- Outcomes: three columns ---------- */}
        <section className={SECTION}>
          <p className={EYEBROW}>{s.label}</p>
          <h2 className={`${H2} mt-4 max-w-4xl`}>{ui.outcomesTitle}</h2>
          <dl className="mt-16 grid gap-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
            {s.outcomes.map((o, i) => (
              <div key={o.title} className={`${i ? "md:pl-10" : ""} ${i < 2 ? "md:pr-10" : ""}`}>
                <dt className="text-[22px] font-bold leading-snug tracking-tight text-fg sm:text-[26px]">{o.title}</dt>
                <dd className="mt-3 text-[15px] leading-relaxed text-fg-3">{nb(o.text)}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------- Uses: sticky title + numbered list ---------- */}
        <section className="mx-auto max-w-7xl px-6 pb-32">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <p className={EYEBROW}>{s.label}</p>
              <h2 className={`${H2} mt-4`}>{ui.usesTitle}</h2>
            </div>
            <ol className="border-t border-line">
              {s.uses.map((u, i) => (
                <li key={u.title} className="grid grid-cols-[auto_1fr] gap-x-6 border-b border-line py-9 sm:gap-x-10">
                  <span className="text-[15px] font-semibold tabular-nums text-fg-4">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-[22px] font-bold leading-snug tracking-tight text-fg sm:text-[26px]">{u.title}</h3>
                    <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-fg-3">{nb(u.text)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- How it works for this team: bento (same as the home page) ---------- */}
        <section className={SECTION}>
          <div className="grid gap-4 md:grid-cols-6">
            <div className="rounded-[22px] bg-surface p-7 md:col-span-4">
              <h3 className="text-[20px] font-bold tracking-tight text-fg">{s.rows[0].title}</h3>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-fg-3">{nb(s.rows[0].text)}</p>
              <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-page">
                {s.docs.slice(0, 3).map((d, i) => (
                  <div key={d} className={`flex items-center gap-3 px-4 py-3.5 ${i ? "border-t border-line" : ""}`}>
                    <FileText className="size-4 shrink-0 text-fg-4" />
                    <span className="min-w-0 flex-1 truncate text-[14px] text-fg">{d}</span>
                    <span className={`text-[12.5px] ${i === 0 ? "font-medium text-fg" : "text-fg-4"}`}>{ui.validation.statuses[i]}</span>
                    {i === 1 ? (
                      <span className="rounded-lg bg-inv px-2.5 py-1 text-[12px] font-semibold text-inv-fg">{ui.validation.approve}</span>
                    ) : (
                      <span className="hidden w-[68px] sm:block" />
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[22px] bg-surface p-7 md:col-span-2">
              <h3 className="text-[17px] font-semibold text-fg">{s.rows[2].title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-fg-3">{nb(s.rows[2].text)}</p>
              <p className="mt-6 text-[12px] text-fg-4">{ui.access.who}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {s.scope.map((c, i) => (
                  <span key={c} className={`rounded-full px-2.5 py-1 text-[12px] ${i === 1 ? "bg-inv font-medium text-inv-fg" : "bg-surface-2 text-fg-3"}`}>
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-[22px] bg-surface p-7 md:col-span-6">
              <div className="grid gap-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:items-center">
                <div>
                  <h3 className="text-[20px] font-bold tracking-tight text-fg">{s.rows[1].title}</h3>
                  <p className="mt-2 max-w-md text-[15px] leading-relaxed text-fg-3">{nb(s.rows[1].text)}</p>
                </div>
                <div className="rounded-2xl border border-line bg-page p-4">
                  <div className="flex items-center justify-between px-1 pb-2">
                    <span className="text-[12.5px] font-medium text-fg">{ui.gaps.title}</span>
                    <span className="text-[12px] text-fg-4">{ui.gaps.period}</span>
                  </div>
                  {s.gaps.map((g, i) => (
                    <div key={g} className="flex items-center gap-3 border-t border-line px-1 py-3">
                      <span className="min-w-0 flex-1 truncate text-[14px] text-fg-2">{nb(g)}</span>
                      <span className="text-[13px] tabular-nums text-fg-4">
                        {GAP_COUNTS[i]} {ui.gaps.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Documents to import first ---------- */}
        <section className={SECTION}>
          <div className="grid gap-10 border-y border-line py-14 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-[30px] font-bold leading-[1.05] tracking-[-0.03em] text-fg sm:text-[40px]">{ui.docsTitle}</h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fg-3">{ui.docsText}</p>
            </div>
            <ul className="flex flex-wrap gap-2 lg:justify-end">
              {s.docs.map((d) => (
                <li key={d} className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-[14px] text-fg-2">
                  <FileText className="size-3.5 text-fg-4" /> {d}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- Cost of hard-to-find information (sourced) ---------- */}
        <section className={SECTION}>
          <p className={EYEBROW}>{t.cost.eyebrow}</p>
          <h2 className={`${H2} mt-4 max-w-4xl`}>{t.cost.title}</h2>
          <dl className="mt-16 grid gap-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
            {t.cost.stats.map((st, i) => (
              <div key={st.value} className={`flex flex-col-reverse justify-end ${i ? "md:pl-10" : ""} ${i < 2 ? "md:pr-10" : ""}`}>
                <dt className="mt-4 max-w-xs text-[15px] leading-relaxed text-fg-3">{nb(st.label)}</dt>
                <dd className="text-[72px] font-bold leading-none tracking-[-0.05em] text-fg sm:text-[96px]">{st.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-[12.5px] text-fg-4">{t.cost.source}</p>
            <Link href="/#gains" className="inline-flex shrink-0 items-center gap-2 text-[14px] font-semibold text-fg underline-offset-4 hover:underline">
              {ui.costLink} <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>

        {/* ---------- Other solutions: editorial list ---------- */}
        <section className={SECTION}>
          <p className={EYEBROW}>{ui.related}</p>
          <ul className="mt-8 border-t border-line">
            {others.map((o) => (
              <li key={o.slug} className="border-b border-line">
                <Link href={`/solutions/${o.slug}`} className="group grid gap-2 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-center md:gap-10">
                  <span className="text-[20px] font-bold tracking-tight text-fg sm:text-[22px]">{o.label}</span>
                  <span className="text-[15px] text-fg-3">{nb(o.title)}</span>
                  <ArrowRight className="hidden size-4 text-fg-4 transition group-hover:translate-x-1 group-hover:text-fg md:block" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <SiteFooter t={t} lang={lang} path={`/solutions/${s.slug}`} />
    </div>
  );
}
