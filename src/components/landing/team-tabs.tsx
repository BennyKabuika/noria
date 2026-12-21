"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, FileText } from "lucide-react";

export type Team = {
  id: string;
  label: string;
  pitch: string;
  uses: { title: string; text: string }[];
  docs: string[];
  href: string;
};

/** Landing page: teams listed vertically on the left (large type), details of the selected one on the right. */
export function TeamTabs({ teams, docsLabel, moreLabel }: { teams: Team[]; docsLabel: string; moreLabel: string }) {
  const [active, setActive] = useState(teams[0].id);
  const team = teams.find((t) => t.id === active) ?? teams[0];

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
      <div role="tablist" aria-orientation="vertical" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-col lg:gap-0 lg:overflow-visible">
        {teams.map((t) => {
          const on = t.id === active;
          return (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              onClick={() => setActive(t.id)}
              className={`group flex shrink-0 items-center justify-between gap-4 text-left transition lg:border-b lg:border-line lg:py-4 ${
                on
                  ? "rounded-full bg-inv px-4 py-2 text-inv-fg lg:rounded-none lg:bg-transparent lg:px-0 lg:text-fg"
                  : "rounded-full border border-line px-4 py-2 text-fg-3 hover:text-fg lg:rounded-none lg:border-x-0 lg:border-t-0 lg:px-0"
              }`}
            >
              <span className="text-[14px] font-medium lg:text-[26px] lg:font-bold lg:tracking-tight">{t.label}</span>
              <ArrowRight className={`hidden size-5 shrink-0 transition lg:block ${on ? "text-tint" : "-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-60"}`} />
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`panel-${team.id}`} aria-labelledby={`tab-${team.id}`} key={team.id} className="animate-fade-in">
        <p className="text-[26px] font-bold leading-snug tracking-tight text-fg sm:text-[30px]">{team.pitch}</p>
        <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {team.uses.map((u, i) => (
            <div key={u.title} className="border-t border-line pt-4">
              <dt className="flex items-baseline gap-3 text-[15.5px] font-semibold text-fg">
                <span className="font-mono text-[11px] text-tint">0{i + 1}</span>
                {u.title}
              </dt>
              <dd className="mt-1.5 text-[14px] leading-relaxed text-fg-3">{u.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 text-[11.5px] font-medium uppercase tracking-[0.16em] text-fg-4">{docsLabel}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {team.docs.map((d) => (
            <li key={d} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12.5px] text-fg-3">
              <FileText className="size-3.5 text-tint" /> {d}
            </li>
          ))}
        </ul>
        <Link href={team.href} className="mt-10 inline-flex items-center gap-2 text-[14px] font-semibold text-fg underline-offset-4 hover:underline">
          {moreLabel} : {team.label} <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
