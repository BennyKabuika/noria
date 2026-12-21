"use client";

import { useState } from "react";
import type { Copy } from "@/content/landing";

const WEEKS = 45; // working weeks per year
const FTE_HOURS = 1607; // French legal annual working time for one full-time equivalent
const WEEK_HOURS = 35;

/** Savings estimate: hours lost per week × share avoided × headcount, valued at the loaded hourly cost. */
export function RoiCalculator({ t, lang }: { t: Copy["roi"]; lang: "fr" | "en" }) {
  const [employees, setEmployees] = useState(100);
  const [hours, setHours] = useState(5.3);
  const [share, setShare] = useState(40);
  const [cost, setCost] = useState(35);

  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const n0 = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const n1 = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const eur = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

  const saved = employees * hours * (share / 100) * WEEKS;
  const value = saved * cost;
  const fte = saved / FTE_HOURS;
  const pct = ((hours * share) / 100 / WEEK_HOURS) * 100;

  const inputs = [
    { id: "employees", label: t.inputs.employees, value: employees, set: setEmployees, min: 10, max: 2000, step: 10, fmt: n0.format(employees) },
    { id: "hours", label: t.inputs.hours, value: hours, set: setHours, min: 0.5, max: 10, step: 0.1, fmt: `${n1.format(hours)} h` },
    { id: "share", label: t.inputs.share, value: share, set: setShare, min: 10, max: 80, step: 5, fmt: `${share} %`.replace(" %", lang === "fr" ? "\u00a0%" : "%") },
    { id: "cost", label: t.inputs.cost, value: cost, set: setCost, min: 20, max: 120, step: 1, fmt: eur.format(cost) },
  ];

  return (
    <div className="grid overflow-hidden rounded-[28px] bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-7 p-7 sm:p-10">
        {inputs.map((i) => (
          <div key={i.id}>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor={`roi-${i.id}`} className="text-[14px] text-fg-2">
                {i.label}
              </label>
              <output htmlFor={`roi-${i.id}`} className="text-[16px] font-semibold tabular-nums text-fg">
                {i.fmt}
              </output>
            </div>
            <input
              id={`roi-${i.id}`}
              type="range"
              min={i.min}
              max={i.max}
              step={i.step}
              value={i.value}
              onChange={(e) => i.set(Number(e.target.value))}
              className="mt-3 w-full accent-[var(--s-tint)]"
            />
          </div>
        ))}
      </div>
      <div className="flex flex-col justify-between gap-8 bg-inv p-7 text-inv-fg sm:p-10">
        <div>
          <p className="text-[56px] font-extrabold leading-none tracking-[-0.04em] tabular-nums sm:text-[72px]">{eur.format(value)}</p>
          <p className="mt-3 text-[15px] opacity-70">{t.out.value}</p>
        </div>
        <dl className="grid grid-cols-3 gap-4 border-t border-current/15 pt-6">
          {[
            { v: n0.format(saved), l: t.out.hours },
            { v: n1.format(fte), l: t.out.fte },
            { v: lang === "fr" ? `${n1.format(pct)}\u00a0%` : `${n1.format(pct)}%`, l: t.out.pct },
          ].map((o) => (
            <div key={o.l} className="flex flex-col-reverse">
              <dt className="mt-1 text-[12.5px] leading-snug opacity-70">{o.l}</dt>
              <dd className="text-[24px] font-bold tabular-nums sm:text-[28px]">{o.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
