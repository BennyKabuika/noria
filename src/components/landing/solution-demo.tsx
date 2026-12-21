"use client";

import { ArrowUp, Check, FileText, Search } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AnswerType } from "@/content/landing";
import { TypeLabel } from "./type-label";

type Item = { q: string; a: string; type: AnswerType; src: string };
type Labels = { ask: string; searching: string; docsPanel: string; approved: string; sample: string; types: Record<AnswerType, string> };

const TICK = 45; // ms
const PAUSE = 8; // after sending
const PER_DOC = 7; // search highlight per document
const PER_WORD = 2;
const HOLD = 95; // finished answer on screen

/** Timeline of one example, in ticks. */
function plan(item: Item, docs: number) {
  const type = item.q.length;
  const search = type + PAUSE + docs * PER_DOC;
  const words = item.a.split(" ").length;
  const stream = search + words * PER_WORD;
  return { type, sent: type + PAUSE, search, stream, end: stream + HOLD };
}

const reducedQuery = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(reducedQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );
}

/**
 * Animated product scene for a solution page: the question is typed, NORIA goes through the team's approved
 * documents, then streams a sourced answer. Loops over the examples; pauses off screen; static if reduced motion.
 */
export function SolutionDemo({ items, docs, labels, team }: { items: Item[]; docs: string[]; labels: Labels; team: string }) {
  const [state, setState] = useState(() => ({ i: 0, t: plan(items[0], docs.length).stream }));
  const root = useRef<HTMLDivElement>(null);
  const visible = useRef(true);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const el = root.current;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.15 });
    if (el) io.observe(el);
    const id = window.setInterval(() => {
      if (!visible.current || document.hidden) return;
      setState(({ i, t }) => (t + 1 > plan(items[i], docs.length).end ? { i: (i + 1) % items.length, t: 0 } : { i, t: t + 1 }));
    }, TICK);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, [items, docs.length, reduced]);

  const item = items[reduced ? 0 : state.i];
  const p = plan(item, docs.length);
  const t = reduced ? p.end : state.t;

  const typed = t < p.sent ? item.q.slice(0, Math.min(t, p.type)) : "";
  const sent = t >= p.sent;
  const searching = sent && t < p.search;
  const scanned = searching ? Math.floor((t - p.sent) / PER_DOC) : -1;
  const answering = t >= p.search;
  const shownWords = answering ? Math.min(item.a.split(" ").length, Math.floor((t - p.search) / PER_WORD) + 1) : 0;
  const done = t >= p.stream;
  const cited = item.type === "none" ? -1 : docs.findIndex((d) => item.src.startsWith(d));
  // While the next question is being typed, the previous exchange stays on screen (like a real conversation).
  const prev = items[(state.i - 1 + items.length) % items.length];
  const showPrev = !reduced && !sent && items.length > 1;

  return (
    <div ref={root} className="overflow-hidden rounded-[20px] border border-line bg-page shadow-[0_30px_70px_-40px_rgb(16_27_53_/_0.45)]">
      {/* Window bar */}
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <div className="flex items-center gap-2 text-[13px] font-medium text-fg">
          <span className="flex size-6 items-center justify-center rounded-md bg-inv text-[11px] font-bold text-inv-fg">N</span>
          NORIA <span className="font-normal text-fg-4">· {team}</span>
        </div>
        <span className="text-[12px] text-fg-4">{labels.sample}</span>
      </div>

      <div className="grid md:grid-cols-[minmax(0,1fr)_260px]">
        {/* Conversation */}
        <div className="flex h-[400px] flex-col sm:h-[380px]">
          <div className="flex-1 space-y-5 overflow-hidden p-5 sm:p-7">
            {showPrev && (
              <div className="space-y-5 opacity-50">
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-inv px-4 py-3 text-[14.5px] leading-snug text-inv-fg">{prev.q}</p>
                <div className="max-w-[92%]">
                  <TypeLabel type={prev.type} label={labels.types[prev.type]} />
                  <p className="mt-2 text-[15px] leading-relaxed text-fg">{prev.a}</p>
                </div>
              </div>
            )}
            {sent && (
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-inv px-4 py-3 text-[14.5px] leading-snug text-inv-fg">{item.q}</p>
            )}
            {searching && (
              <p className="inline-flex items-center gap-2 text-[13px] text-fg-3">
                <Search className="size-3.5 animate-pulse" /> {labels.searching}…
              </p>
            )}
            {answering && (
              <div className="max-w-[92%]">
                <TypeLabel type={item.type} label={labels.types[item.type]} />
                <p className="mt-2 text-[15px] leading-relaxed text-fg">
                  {item.a.split(" ").slice(0, shownWords).join(" ")}
                  {!done && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-tint" aria-hidden />}
                </p>
                <p
                  className={`mt-4 inline-flex items-center gap-2 rounded-lg bg-surface px-2.5 py-1.5 text-[12.5px] text-fg-2 transition duration-500 ${done ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"}`}
                >
                  <FileText className="size-3.5 shrink-0" /> {item.src}
                </p>
              </div>
            )}
          </div>
          {/* Composer */}
          <div className="border-t border-line p-3 sm:p-4">
            <div className="flex items-center gap-3 rounded-xl bg-surface px-4 py-2.5">
              <p className={`min-w-0 flex-1 truncate text-[14.5px] ${typed ? "text-fg" : "text-fg-4"}`} aria-hidden>
                {typed || labels.ask}
                {!sent && typed && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-tint" />}
              </p>
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition ${typed ? "bg-inv text-inv-fg" : "bg-surface-2 text-fg-4"}`}>
                <ArrowUp className="size-4" />
              </span>
            </div>
          </div>
        </div>

        {/* Approved documents being searched */}
        <aside className="hidden border-l border-line bg-surface/60 p-5 md:block">
          <p className="text-[12px] font-medium text-fg-4">{labels.docsPanel}</p>
          <ul className="mt-3 space-y-1.5">
            {docs.map((d, k) => {
              const scanning = k === scanned;
              const isCited = answering && k === cited;
              return (
                <li
                  key={d}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition duration-200 ${
                    isCited ? "bg-inv text-inv-fg" : scanning ? "bg-surface-2 text-fg" : "text-fg-3"
                  }`}
                >
                  <FileText className="size-3.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{d}</span>
                  {isCited && <Check className="size-3.5 shrink-0" />}
                </li>
              );
            })}
          </ul>
          <p className="mt-5 text-[11.5px] leading-relaxed text-fg-4">
            {docs.length} × {labels.approved.toLowerCase()}
          </p>
        </aside>
      </div>
    </div>
  );
}
