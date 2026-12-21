"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

/** Hero prompt bar: types the example questions one after the other (static first question if reduced motion). */
export function HeroAsk({ label, questions, foot }: { label: string; questions: string[]; foot: string }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(questions[0].length); // characters shown; starts complete for SSR / no-JS

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let q = 0;
    let c = questions[0].length;
    let hold = 70; // ticks to keep a finished question on screen
    let erasing = false;
    const id = window.setInterval(() => {
      const full = questions[q].length;
      if (!erasing) {
        if (c < full) c++;
        else if (hold-- <= 0) erasing = true;
      } else if (c > 0) {
        c = Math.max(0, c - 3);
      } else {
        erasing = false;
        hold = 70;
        q = (q + 1) % questions.length;
      }
      setI(q);
      setN(c);
    }, 38);
    return () => window.clearInterval(id);
  }, [questions]);

  const text = questions[i].slice(0, n);
  return (
    <div className="w-full rounded-2xl border border-line bg-surface p-2 text-left shadow-[0_20px_50px_-30px_rgb(16_27_53_/_0.35)]">
      <div className="flex items-center gap-3 rounded-xl px-4 py-3.5">
        <span className="hidden shrink-0 text-[13px] font-medium text-fg-4 sm:inline">{label}</span>
        <p className="min-w-0 flex-1 truncate text-[15.5px] text-fg" aria-live="off">
          {text}
          <span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-tint" aria-hidden />
        </p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-inv text-inv-fg" aria-hidden>
          <ArrowUp className="size-4" />
        </span>
      </div>
      <p className="px-4 pb-1.5 text-[12px] text-fg-4">{foot}</p>
    </div>
  );
}
