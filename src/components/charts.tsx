"use client";

import { useState } from "react";

/** Single-series column chart: one hue, rounded data-ends, 2px gaps, per-bar hover tooltip, table view. */
export function DailyBars({ data, label = "questions" }: { data: { day: string; n: number }[]; label?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...data.map((d) => d.n));
  const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const total = data.reduce((s, d) => s + d.n, 0);

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-2xl font-semibold tabular-nums text-slate-900">
          {total} <span className="text-sm font-normal text-slate-500">{label} sur {data.length} jours</span>
        </p>
        <button onClick={() => setTable(!table)} className="text-xs font-medium text-slate-500 hover:text-slate-800">
          {table ? "Voir le graphique" : "Voir le tableau"}
        </button>
      </div>
      {table ? (
        <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200">
          <table className="w-full text-[13px]">
            <thead className="sticky top-0 bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-3 py-1.5 font-medium">Jour</th>
                <th className="px-3 py-1.5 text-right font-medium">Nombre</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.day} className="border-t border-slate-100">
                  <td className="px-3 py-1.5">{fmt(d.day)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{d.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <div className="flex h-44 items-end gap-[2px] border-b border-slate-200" onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => (
              <div
                key={d.day}
                className="flex h-full flex-1 cursor-default items-end"
                onMouseEnter={() => setHover(i)}
                aria-label={`${fmt(d.day)} : ${d.n}`}
              >
                <div
                  className={`w-full rounded-t-[4px] transition-colors ${hover === i ? "bg-brand-600" : "bg-brand-400"}`}
                  style={{ height: d.n ? `${Math.max(3, (d.n / max) * 100)}%` : "0%" }}
                />
              </div>
            ))}
          </div>
          {hover != null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-ink-950 px-2 py-1 text-xs text-white shadow"
              style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}
            >
              {fmt(data[hover].day)} · <span className="font-semibold tabular-nums">{data[hover].n}</span>
            </div>
          )}
          <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
            <span>{data[0] && fmt(data[0].day)}</span>
            <span>{data.at(-1) && fmt(data.at(-1)!.day)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** Horizontal ranked bars with direct labels (text in text ink, bar carries magnitude). */
export function RankBars({ data, empty = "Aucune donnée" }: { data: { name: string; n: number }[]; empty?: string }) {
  if (!data.length) return <p className="py-6 text-center text-[13px] text-slate-500">{empty}</p>;
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.name} title={`${d.name} : ${d.n}`}>
          <div className="mb-1 flex justify-between gap-3 text-[13px]">
            <span className="truncate text-slate-700">{d.name}</span>
            <span className="tabular-nums font-medium text-slate-900">{d.n}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-brand-400" style={{ width: `${(d.n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
