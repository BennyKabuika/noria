import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  Factory,
  FileText,
  GitBranch,
  HeartPulse,
  KeyRound,
  Landmark,
  Laptop,
  Lock,
  MessageSquareQuote,
  Receipt,
  Server,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { DemoVideo } from "@/components/demo-video";
import { HeroAsk } from "@/components/landing/hero-ask";
import { RoiCalculator } from "@/components/landing/roi-calculator";
import { SiteHeader } from "@/components/landing/site-header";
import { SiteFooter } from "@/components/landing/site-footer";
import { TeamTabs } from "@/components/landing/team-tabs";
import { TypeLabel } from "@/components/landing/type-label";
import { type AnswerType, type SectorIcon, type UseCaseIcon, copy, worksWith } from "@/content/landing";
import { sectorHref, solutionsUi, teamHref } from "@/content/solutions";
import { getLang } from "@/lib/i18n";

const USE_CASE_ICONS: Record<UseCaseIcon, typeof Users> = {
  users: Users,
  sparkles: Sparkles,
  receipt: Receipt,
  laptop: Laptop,
  message: MessageSquareQuote,
  building: Building2,
};

const SECTOR_ICONS: Record<SectorIcon, typeof Users> = {
  factory: Factory,
  health: HeartPulse,
  bank: Banknote,
  store: Store,
  public: Landmark,
  consulting: Briefcase,
};

const HIGHLIGHT_ICONS = [Server, Lock, KeyRound, ShieldCheck];

/** Sample bar heights for the dashboard mock (labelled "sample data"). */
const BARS = [34, 42, 38, 55, 61, 48, 22, 18, 52, 66, 71, 63, 58, 25, 20, 60, 74, 69, 77, 64, 28, 24, 70, 82, 79, 86, 73];

/** French typography: non-breaking space before ? : ; ! » and inside "24 h". Harmless for English. */
const nb = (s: string) => s.replace(/ ([?:;!»])/g, "\u00a0$1").replace(/(\d) (h|€|jours?)\b/g, "$1\u00a0$2");

const EYEBROW = "eyebrow text-fg-3";
const H2 = "text-[38px] font-bold leading-[1.02] tracking-[-0.035em] text-fg sm:text-[56px]";
const SECTION = "mx-auto max-w-7xl px-6 pb-32";

export default async function Home() {
  const lang = await getLang();
  const t = copy[lang];

  return (
    <div className="site min-h-screen overflow-x-clip">
      <SiteHeader t={t} lang={lang} />

      <main>
        {/* ---------- Hero: text left, animated logo right ---------- */}
        <section className="relative overflow-hidden">
          {/* Animated 3D logo (video/logo-loop.html): the dark version is rendered on black and blended with "screen";
              the light version (logo-loop.html#light) is rendered on the light page colour and shown as is. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-25 [mask-image:radial-gradient(closest-side,black_55%,transparent)] lg:left-[48%] lg:opacity-80 lg:light:opacity-100"
          >
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster="/video/noria-logo-loop.jpg"
              className="only-dark h-full w-full scale-110 object-cover mix-blend-screen motion-reduce:hidden"
            >
              <source src="/video/noria-logo-loop.webm" type="video/webm" />
              <source src="/video/noria-logo-loop.mp4" type="video/mp4" />
            </video>
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster="/video/noria-logo-loop-light.jpg"
              className="only-light h-full w-full scale-110 object-cover motion-reduce:hidden"
            >
              <source src="/video/noria-logo-loop-light.webm" type="video/webm" />
              <source src="/video/noria-logo-loop-light.mp4" type="video/mp4" />
            </video>
          </div>
          <div className="relative mx-auto max-w-7xl px-6 pb-24 pt-16 sm:pt-24">
            <div className="max-w-[720px]">
              <p className="text-[14px] font-medium text-tint">{t.hero.eyebrow}</p>
              <h1 className="mt-5 text-[48px] font-bold leading-[0.98] tracking-[-0.045em] text-fg sm:text-[72px] lg:text-[78px]">
                {t.hero.title[0]}
                <br />
                {t.hero.title[1]}
                <br />
                <span className="text-tint">{t.hero.titleAccent}</span>
              </h1>
              <p className="mt-7 max-w-xl text-[18px] leading-relaxed text-fg-2">{t.hero.sub}</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/signup"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-inv px-6 text-[15px] font-semibold text-inv-fg transition hover:opacity-85"
                >
                  {t.hero.cta} <ArrowRight className="size-4" />
                </Link>
                <a
                  href="#produit"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-line-2 px-6 text-[15px] font-medium text-fg transition hover:bg-surface-2"
                >
                  {t.hero.demo}
                </a>
              </div>
              <div className="mt-12 max-w-xl">
                <HeroAsk label={t.hero.askLabel} questions={t.hero.questions.map(nb)} foot={t.hero.askFoot} />
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Works with: marquee ---------- */}
        <section aria-label={t.worksWithLabel} className="border-y border-line py-8">
          <p className="text-center text-[13px] text-fg-4">{t.worksWithLabel}</p>
          <div className="mt-5 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            <ul className="marquee flex w-max gap-10">
              {[...worksWith, ...worksWith].map((w, i) => (
                <li key={i} aria-hidden={i >= worksWith.length} className="shrink-0 text-[15px] font-semibold text-fg-3">
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- Demo video ---------- */}
        <section id="produit" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-28">
          <div className="mb-10 grid gap-6 md:grid-cols-2 md:items-end">
            <div>
              <p className={EYEBROW}>{t.demo.eyebrow}</p>
              <h2 className={`${H2} mt-4`}>{t.demo.title}</h2>
            </div>
            <p className="max-w-md text-[16px] leading-relaxed text-fg-3 md:justify-self-end">{t.demo.text}</p>
          </div>
          <div className="overflow-hidden rounded-[24px] border border-line bg-ink-990 shadow-[0_30px_80px_-40px_rgb(16_27_53_/_0.5)]">
            <DemoVideo src="/video/noria-demo.mp4" poster="/video/noria-demo-poster.jpg" />
          </div>
          <p className="mt-4 text-[12.5px] text-fg-4">{t.demo.note}</p>
        </section>

        {/* ---------- Cost of hard-to-find information: sourced figures ---------- */}
        <section className={SECTION}>
          <p className={EYEBROW}>{t.cost.eyebrow}</p>
          <h2 className={`${H2} mt-4 max-w-4xl`}>{t.cost.title}</h2>
          <dl className="mt-16 grid gap-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
            {t.cost.stats.map((s, i) => (
              <div key={s.value} className={`flex flex-col-reverse justify-end ${i ? "md:pl-10" : ""} ${i < 2 ? "md:pr-10" : ""}`}>
                <dt className="mt-4 max-w-xs text-[15px] leading-relaxed text-fg-3">{s.label}</dt>
                <dd className="text-[72px] font-bold leading-none tracking-[-0.05em] text-fg sm:text-[96px]">{s.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-12 text-[12.5px] text-fg-4">{t.cost.source}</p>
        </section>

        {/* ---------- Savings calculator ---------- */}
        <section id="gains" className={`${SECTION} scroll-mt-20`}>
          <div className="mb-12 grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <p className={EYEBROW}>{t.roi.eyebrow}</p>
              <h2 className={`${H2} mt-4`}>{t.roi.title}</h2>
            </div>
            <p className="max-w-md text-[16px] leading-relaxed text-fg-3 lg:justify-self-end">{t.roi.text}</p>
          </div>
          <RoiCalculator t={t.roi} lang={lang} />
          <p className="mt-5 max-w-3xl text-[12.5px] leading-relaxed text-fg-4">{t.roi.note}</p>
        </section>

        {/* ---------- Facts: sentence with inline figures ---------- */}
        <section className="border-y border-line bg-surface py-24">
          <div className="mx-auto max-w-6xl px-6">
            <p className={EYEBROW}>{t.facts.eyebrow}</p>
            <p className="mt-6 text-[28px] font-semibold leading-[1.35] tracking-[-0.02em] text-fg-3 sm:text-[42px]">
              {t.facts.parts.map((p, i) =>
                "n" in p ? (
                  <span key={i} className="mx-1 inline-block font-bold tabular-nums text-fg">
                    {p.n}
                  </span>
                ) : (
                  <span key={i}>{p.t}</span>
                ),
              )}
            </p>
          </div>
        </section>

        {/* ---------- Principles: sticky title + numbered list ---------- */}
        <section className="mx-auto max-w-7xl px-6 py-32">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <p className={EYEBROW}>{t.pillars.eyebrow}</p>
              <h2 className={`${H2} mt-4`}>{t.pillars.title}</h2>
              <p className="mt-6 max-w-md text-[16px] leading-relaxed text-fg-3">{t.pillars.text}</p>
            </div>
            <ol className="border-t border-line">
              {t.pillars.items.map((p) => (
                <li key={p.n} className="grid grid-cols-[auto_1fr] gap-x-6 border-b border-line py-9 sm:gap-x-10">
                  <span className="text-[15px] font-semibold tabular-nums text-fg-4">{p.n}</span>
                  <div>
                    <p className="text-[14px] font-medium text-tint">{p.title}</p>
                    <h3 className="mt-2 text-[22px] font-bold leading-snug tracking-tight text-fg sm:text-[26px]">{p.lead}</h3>
                    <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-fg-3">{p.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Use cases: horizontal carousel ---------- */}
        <section id="exemples" className="scroll-mt-20 pb-32">
          <div className="mx-auto max-w-7xl px-6">
            <p className={EYEBROW}>{t.examples.eyebrow}</p>
            <div className="mt-4 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <h2 className={H2}>
                {t.examples.title} <span className="text-fg-4">{t.examples.titleMuted}</span>
              </h2>
              <p className="inline-flex shrink-0 items-center gap-2 text-[13px] text-fg-4">
                {t.examples.scroll} <ArrowRight className="size-4" />
              </p>
            </div>
          </div>
          <div className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 [scrollbar-width:thin] xl:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
            {t.examples.items.map((c) => {
              const Icon = USE_CASE_ICONS[c.icon as UseCaseIcon];
              const type = c.type as AnswerType;
              return (
                <article key={c.team} className="flex w-[300px] shrink-0 snap-start flex-col rounded-[22px] bg-surface p-6 sm:w-[360px]">
                  <p className="inline-flex items-center gap-2 text-[13px] text-fg-3">
                    <Icon className="size-4" /> {c.team}
                  </p>
                  <p className="mt-5 ml-8 rounded-2xl rounded-br-md bg-inv px-4 py-3 text-[14.5px] leading-snug text-inv-fg">{nb(c.q)}</p>
                  <div className="mt-5">
                    <TypeLabel type={type} label={t.types[type].label} />
                    <p className="mt-2 text-[14.5px] leading-relaxed text-fg">{nb(c.a)}</p>
                  </div>
                  <p className="mt-auto inline-flex items-center gap-2 pt-6 text-[12.5px] text-fg-4">
                    <FileText className="size-3.5 shrink-0" /> {c.src}
                  </p>
                </article>
              );
            })}
          </div>
          <dl className="mx-auto mt-10 grid max-w-7xl gap-x-10 gap-y-5 px-6 sm:grid-cols-3">
            {(["rule", "info", "none"] as const).map((k) => (
              <div key={k}>
                <dt>
                  <TypeLabel type={k} label={t.types[k].label} />
                </dt>
                <dd className="mt-1.5 text-[14px] leading-relaxed text-fg-3">{t.types[k].text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------- Teams: vertical tabs ---------- */}
        <section id="equipes" className={`${SECTION} scroll-mt-20`}>
          <p className={EYEBROW}>{t.teams.eyebrow}</p>
          <h2 className={`${H2} mt-4`}>
            {t.teams.title} <span className="text-fg-4">{t.teams.titleMuted}</span>
          </h2>
          <div className="mt-14">
            <TeamTabs teams={t.teams.items.map((x) => ({ ...x, href: teamHref(x.id) }))} docsLabel={t.teams.docsLabel} moreLabel={solutionsUi[lang].more} />
          </div>
        </section>

        {/* ---------- How it works: bento of product fragments ---------- */}
        <section id="fonctionnement" className={`${SECTION} scroll-mt-20`}>
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <p className={EYEBROW}>{t.how.eyebrow}</p>
              <h2 className={`${H2} mt-4 max-w-3xl`}>{t.how.title}</h2>
            </div>
            <ol className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-fg-2">
              {t.how.steps.map((s) => (
                <li key={s.n}>
                  <span className="mr-2 tabular-nums text-fg-4">{s.n}</span>
                  {s.title}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-6">
            <div className="rounded-[22px] bg-surface p-7 md:col-span-4 md:row-span-2">
              <h3 className="text-[20px] font-bold tracking-tight text-fg">{t.how.validation.title}</h3>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-fg-3">{t.how.validation.text}</p>
              <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-page">
                {t.how.validation.docs.map((d, i) => (
                  <div key={d.name} className={`flex items-center gap-3 px-4 py-3.5 ${i ? "border-t border-line" : ""}`}>
                    <FileText className="size-4 shrink-0 text-fg-4" />
                    <span className="min-w-0 flex-1 truncate text-[14px] text-fg">{d.name}</span>
                    <span className={`text-[12.5px] ${d.tone === "ok" ? "font-medium text-fg" : "text-fg-4"}`}>{d.status}</span>
                    {d.tone === "wait" ? (
                      <span className="rounded-lg bg-inv px-2.5 py-1 text-[12px] font-semibold text-inv-fg">{t.how.validation.approve}</span>
                    ) : (
                      <span className="w-[68px]" />
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[22px] bg-surface p-7 md:col-span-2">
              <h3 className="text-[17px] font-semibold text-fg">{t.how.cite.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-fg-3">{t.how.cite.text}</p>
              <p className="mt-6 inline-flex max-w-full items-center gap-2 text-[12.5px] text-fg-2 underline decoration-line-2 underline-offset-4">
                <FileText className="size-3.5 shrink-0" /> <span className="truncate">{t.how.cite.chip}</span>
              </p>
            </div>
            <div className="rounded-[22px] bg-surface p-7 md:col-span-2">
              <h3 className="text-[17px] font-semibold text-fg">{t.how.perms.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-fg-3">{t.how.perms.text}</p>
              <div className="mt-6 flex flex-wrap gap-1.5">
                {t.how.perms.chips.map((c, i) => (
                  <span key={c} className={`rounded-full px-2.5 py-1 text-[12px] ${i === 1 ? "bg-inv font-medium text-inv-fg" : "bg-surface-2 text-fg-3"}`}>
                    {c}
                  </span>
                ))}
              </div>
            </div>
            {[
              { icon: Building2, ...t.how.identity },
              { icon: GitBranch, ...t.how.versions },
              { icon: MessageSquareQuote, ...t.how.loop },
            ].map((f) => (
              <div key={f.title} className="rounded-[22px] bg-surface p-7 md:col-span-2">
                <f.icon className="size-5 text-fg-3" />
                <h3 className="mt-5 text-[17px] font-semibold text-fg">{f.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-fg-3">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- Sectors: editorial list ---------- */}
        <section id="secteurs" className={`${SECTION} scroll-mt-20`}>
          <p className={EYEBROW}>{t.sectors.eyebrow}</p>
          <h2 className={`${H2} mt-4 max-w-4xl`}>
            {t.sectors.title} <span className="text-fg-4">{t.sectors.titleMuted}</span>
          </h2>
          <ul className="mt-14 border-t border-line">
            {t.sectors.items.map((s) => {
              const Icon = SECTOR_ICONS[s.icon as SectorIcon];
              return (
                <li key={s.name} className="border-b border-line">
                  <Link
                    href={sectorHref(s.icon)}
                    className="group grid gap-3 py-7 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1fr)] md:items-center md:gap-10"
                  >
                  <div className="flex items-center gap-4">
                    <Icon className="size-5 shrink-0 text-fg-4" />
                    <h3 className="text-[20px] font-bold tracking-tight text-fg underline-offset-4 group-hover:underline sm:text-[24px]">{s.name}</h3>
                  </div>
                  <p className="text-[15px] leading-relaxed text-fg-3">{s.text}</p>
                  <p className="text-[14.5px] italic leading-snug text-fg-2 md:text-right">
                    {lang === "fr" ? `«\u00a0${nb(s.q)}\u00a0»` : `“${s.q}”`}
                  </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ---------- Analytics: dashboard mock + metric list ---------- */}
        <section id="pilotage" className={`${SECTION} scroll-mt-20`}>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
            <div className="order-2 rounded-[24px] bg-surface p-5 sm:p-7 lg:order-1">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-fg">Analytics</span>
                <span className="text-[12px] text-fg-4">{t.analytics.mock.sample}</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3">
                {t.analytics.mock.kpis.map((k) => (
                  <div key={k.label} className="rounded-2xl bg-page p-4">
                    <p className="text-[11.5px] text-fg-4">{k.label}</p>
                    <p className="mt-1 text-[22px] font-bold tracking-tight tabular-nums text-fg sm:text-[26px]">{k.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1.4fr_1fr]">
                <div className="rounded-2xl bg-page p-4">
                  <p className="text-[11.5px] text-fg-4">{t.analytics.mock.chart}</p>
                  <div className="mt-4 flex h-28 items-end gap-[3px]" aria-hidden>
                    {BARS.map((h, i) => (
                      <span key={i} className="flex-1 rounded-t-[2px] bg-tint" style={{ height: `${h}%`, opacity: 0.35 + h / 160 }} />
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl bg-page p-4">
                  <p className="text-[11.5px] text-fg-4">{t.analytics.mock.missing}</p>
                  <ul className="mt-3 space-y-2">
                    {t.analytics.mock.missingItems.map((m) => (
                      <li key={m} className="truncate text-[12.5px] text-fg-2">
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <p className={EYEBROW}>{t.analytics.eyebrow}</p>
              <h2 className={`${H2} mt-4 sm:text-[48px]`}>
                {t.analytics.title} <span className="text-fg-4">{t.analytics.titleMuted}</span>
              </h2>
              <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5">
                {t.analytics.metrics.map((m) => (
                  <div key={m.title}>
                    <dt className="text-[14.5px] font-semibold text-fg">{m.title}</dt>
                    <dd className="mt-0.5 text-[14px] text-fg-3">{m.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* ---------- Security: full-bleed dark band ---------- */}
        <section id="securite" className="force-dark scroll-mt-16 bg-ink-990 py-28">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid gap-10 lg:grid-cols-2 lg:items-end">
              <div>
                <p className="eyebrow text-tint">{t.security.eyebrow}</p>
                <h2 className={`${H2} mt-4`}>{t.security.title}</h2>
              </div>
              <p className="max-w-lg text-[16px] leading-relaxed text-fg-3 lg:justify-self-end">{t.security.text}</p>
            </div>
            <div className="mt-16 grid gap-10 border-t border-line pt-12 sm:grid-cols-2 lg:grid-cols-4">
              {t.security.highlights.map((h, i) => {
                const Icon = HIGHLIGHT_ICONS[i];
                return (
                  <div key={h.title}>
                    <Icon className="size-5 text-fg-3" />
                    <h3 className="mt-4 text-[17px] font-semibold text-fg">{h.title}</h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-fg-3">{h.text}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-14 grid gap-4 md:grid-cols-3">
              {t.security.columns.map((col) => (
                <div key={col.title} className="rounded-[22px] bg-surface p-7">
                  <h3 className="text-[16px] font-semibold text-fg">{col.title}</h3>
                  <ul className="mt-5 space-y-3">
                    {col.items.map((it) => (
                      <li key={it} className="flex gap-2.5 text-[14px] leading-snug text-fg-3">
                        <Check className="mt-0.5 size-4 shrink-0 text-fg-2" /> {it}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Rollout: timeline ---------- */}
        <section className="mx-auto max-w-7xl px-6 py-32">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div>
              <p className={EYEBROW}>{t.rollout.eyebrow}</p>
              <h2 className={`${H2} mt-4`}>
                {t.rollout.title} <span className="text-fg-4">{t.rollout.titleMuted}</span>
              </h2>
              <p className="mt-6 max-w-sm text-[14px] leading-relaxed text-fg-4">{t.rollout.note}</p>
            </div>
            <ol className="relative border-l border-line pl-8">
              {t.rollout.steps.map((r, i) => (
                <li key={r.when} className={`relative ${i < t.rollout.steps.length - 1 ? "pb-10" : ""}`}>
                  <span className="absolute -left-[37px] top-1.5 size-[9px] rounded-full bg-fg" />
                  <p className="text-[13px] font-medium text-tint">{r.when}</p>
                  <h3 className="mt-1 text-[20px] font-semibold tracking-tight text-fg">{r.title}</h3>
                  <p className="mt-1.5 max-w-lg text-[15px] leading-relaxed text-fg-3">{r.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- FAQ: two columns ---------- */}
        <section id="faq" className={`${SECTION} scroll-mt-20`}>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <p className={EYEBROW}>{t.faq.eyebrow}</p>
              <h2 className="mt-4 text-[34px] font-bold leading-[1.05] tracking-[-0.035em] text-fg sm:text-[44px]">{t.faq.title}</h2>
              <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-fg-3">{t.faq.more}</p>
              <Link href="/signup" className="mt-6 inline-flex items-center gap-2 text-[14px] font-semibold text-fg underline-offset-4 hover:underline">
                {t.hero.cta} <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="divide-y divide-line border-y border-line">
              {t.faq.items.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[16.5px] font-medium text-fg">
                    {nb(f.q)}
                    <ChevronDown className="size-4 shrink-0 text-fg-4 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-fg-3">{nb(f.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

      </main>

      <SiteFooter t={t} lang={lang} />
    </div>
  );
}
