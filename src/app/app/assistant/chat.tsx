"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  FileText,
  Flag,
  MessageSquarePlus,
  PanelLeft,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { Badge, Logo, cn } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { deleteConversationAction, feedbackAction } from "@/actions/knowledge";
import { ANSWER_TYPES, DOC_STATUSES, SUGGESTED_QUESTIONS } from "@/lib/constants";
import type { MessageSource } from "@/db/schema";

type Msg = {
  id?: string;
  role: "user" | "assistant";
  content: string;
  answerType?: string | null;
  sources?: MessageSource[];
  feedback?: string | null;
  error?: string | null;
  streaming?: boolean;
  status?: string;
};
type Conv = { id: string; title: string; updatedAt: string };

export function Chat(props: {
  conversations: Conv[];
  messages: Msg[];
  conversationId: string | null;
  assistantName: string;
  aiReady: boolean;
  userName: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [convs, setConvs] = useState(props.conversations);
  const [messages, setMessages] = useState<Msg[]>(props.messages);
  const [convId, setConvId] = useState(props.conversationId);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [showList, setShowList] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const ta = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  useEffect(() => {
    if (!ta.current) return;
    ta.current.style.height = "auto";
    ta.current.style.height = `${Math.min(ta.current.scrollHeight, 200)}px`;
  }, [input]);

  const patchLast = (fn: (m: Msg) => Msg) => setMessages((ms) => [...ms.slice(0, -1), fn(ms[ms.length - 1])]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    setMessages((ms) => [...ms, { role: "user", content: q }, { role: "assistant", content: "", streaming: true, status: "Recherche dans les connaissances…" }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId: convId, message: q }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? `Erreur ${res.status}`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "meta" && !convId) {
            setConvId(ev.conversationId);
            window.history.replaceState(null, "", `/app/assistant/${ev.conversationId}`);
            setConvs((c) => [{ id: ev.conversationId, title: q.length > 70 ? `${q.slice(0, 67)}…` : q, updatedAt: new Date().toISOString() }, ...c]);
          } else if (ev.type === "status") patchLast((m) => ({ ...m, status: ev.text }));
          else if (ev.type === "answerType") patchLast((m) => ({ ...m, answerType: ev.answerType }));
          else if (ev.type === "delta") patchLast((m) => ({ ...m, content: m.content + ev.text, status: undefined }));
          else if (ev.type === "done")
            patchLast((m) => ({ ...m, id: ev.messageId, answerType: ev.answerType, sources: ev.sources, streaming: false }));
          else if (ev.type === "error") patchLast((m) => ({ ...m, id: ev.messageId, error: ev.error, streaming: false }));
        }
      }
    } catch (e) {
      patchLast((m) => ({ ...m, error: (e as Error).message, streaming: false }));
    } finally {
      setBusy(false);
      patchLast((m) => ({ ...m, streaming: false, status: undefined }));
    }
  }

  const list = (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <Link
          href="/app/assistant"
          onClick={() => setShowList(false)}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-700 shadow-xs hover:bg-slate-50"
        >
          <MessageSquarePlus className="h-4 w-4" /> Nouvelle conversation
        </Link>
      </div>
      <p className="px-4 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">Historique</p>
      <ul className="flex-1 overflow-y-auto px-2 pb-3">
        {convs.length === 0 && <li className="px-2 py-3 text-xs text-slate-400">Aucune conversation.</li>}
        {convs.map((c) => (
          <li key={c.id} className="group relative">
            <Link
              href={`/app/assistant/${c.id}`}
              onClick={() => setShowList(false)}
              className={cn(
                "block truncate rounded-md py-1.5 pl-2.5 pr-8 text-[13px]",
                c.id === convId ? "bg-white font-medium text-slate-900 ring-1 ring-slate-200" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              {c.title}
            </Link>
            <DeleteConv
              id={c.id}
              onDeleted={() => {
                setConvs((x) => x.filter((y) => y.id !== c.id));
                if (c.id === convId) router.push("/app/assistant");
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="flex h-full min-h-0">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-slate-50/50 md:block">{list}</aside>
      {showList && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-slate-900/30" onClick={() => setShowList(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-slate-50 shadow-xl">{list}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <div className="flex h-12 items-center gap-2 border-b border-slate-100 px-4 md:hidden">
          <button onClick={() => setShowList(true)} className="rounded-md p-1 text-slate-500" aria-label="Historique">
            <PanelLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-medium">{props.assistantName}</span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl px-4 py-8">
            {!props.aiReady && (
              <div className="mb-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Le moteur IA n&apos;est pas configuré : l&apos;assistant ne peut pas encore répondre.{" "}
                  {props.isAdmin ? (
                    <Link href="/app/ai-settings" className="font-semibold underline">
                      Configurer une clé API
                    </Link>
                  ) : (
                    "Contactez votre administrateur."
                  )}
                </span>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="flex flex-col items-center pt-10 text-center">
                <Logo mark />
                <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
                  Bonjour {props.userName.split(" ")[0]}, je suis {props.assistantName}.
                </h1>
                <p className="mt-2 max-w-md text-sm text-slate-500">
                  Posez-moi vos questions sur l&apos;entreprise, ses valeurs, ses politiques et ses procédures. Je cite mes sources et je vous dis
                  quand je ne sais pas.
                </p>
                <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
                  {SUGGESTED_QUESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      disabled={busy}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-[13.5px] text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-7">
                {messages.map((m, i) => (m.role === "user" ? <UserBubble key={i} text={m.content} /> : <AssistantMessage key={m.id ?? i} m={m} />))}
              </div>
            )}
            <div ref={bottom} className="h-4" />
          </div>
        </div>

        <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-3">
          <form
            className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-brand-300 focus-within:ring-3 focus-within:ring-brand-100"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <textarea
              ref={ta}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={1}
              maxLength={4000}
              placeholder={`Posez une question à ${props.assistantName}…`}
              className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[14.5px] outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-950 text-white transition hover:bg-slate-800 disabled:bg-slate-200"
              aria-label="Envoyer"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
          <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-slate-400">
            Les réponses s&apos;appuient sur les documents validés de l&apos;entreprise. Vérifiez les sources pour toute décision importante.
          </p>
        </div>
      </div>
    </div>
  );
}

function DeleteConv({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (confirm("Supprimer cette conversation ?"))
          start(async () => {
            await deleteConversationAction(id);
            onDeleted();
          });
      }}
      className="absolute right-1.5 top-1.5 hidden rounded p-0.5 text-slate-400 hover:text-red-600 group-hover:block"
      aria-label="Supprimer"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-slate-100 px-4 py-2.5 text-[14.5px] text-slate-900">{text}</div>
    </div>
  );
}

function AssistantMessage({ m }: { m: Msg }) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(m.feedback ?? null);
  const [openSources, setOpenSources] = useState(false);
  const type = m.answerType ? ANSWER_TYPES[m.answerType] : null;

  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="mt-0.5 shrink-0">
        <Logo mark />
      </div>
      <div className="min-w-0 flex-1">
        {type && (
          <div className="mb-1.5">
            <Badge tone={type.tone}>{type.label}</Badge>
          </div>
        )}
        {m.error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] text-red-800 break-words">
            <p className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4" /> Réponse impossible
            </p>
            <p className="mt-0.5">{m.error}</p>
          </div>
        ) : m.content ? (
          <Markdown text={m.content} />
        ) : (
          <p className="flex items-center gap-2 text-[13px] text-slate-500">
            <span className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand-500" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </span>
            {m.status}
          </p>
        )}

        {!m.streaming && m.sources && m.sources.length > 0 && (
          <div className="mt-3 rounded-xl border border-slate-200">
            <button onClick={() => setOpenSources(!openSources)} className="flex w-full items-center justify-between px-3 py-2 text-[12.5px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" /> {m.sources.length} source{m.sources.length > 1 ? "s" : ""} :{" "}
                <span className="truncate font-normal text-slate-500">{[...new Set(m.sources.map((s) => s.documentName))].join(", ")}</span>
              </span>
              <ChevronDown className={cn("h-4 w-4 shrink-0 transition", openSources && "rotate-180")} />
            </button>
            {openSources && (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {m.sources.map((s) => (
                  <li key={`${s.index}-${s.documentId}`} className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[13px]">
                      <span className="cite inline-flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full bg-brand-50 px-1 text-[0.68rem] font-semibold text-brand-700">
                        {s.index}
                      </span>
                      <span className="font-medium text-slate-800">{s.documentName}</span>
                      <span className="text-xs text-slate-500">
                        v{s.version}
                        {s.section && ` · ${s.section}`}
                        {s.page && ` · p. ${s.page}`}
                      </span>
                      {s.status !== "approved" && <Badge tone="amber">{DOC_STATUSES[s.status]?.label ?? s.status}</Badge>}
                    </div>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-500">{s.excerpt}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {!m.streaming && m.id && !m.error && (
          <div className="mt-2 flex items-center gap-1 text-slate-400">
            <IconBtn
              title="Copier"
              onClick={async () => {
                await navigator.clipboard.writeText(m.content.replace(/\[(\d{1,2})\]/g, "[$1]"));
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            </IconBtn>
            <IconBtn
              title="Réponse utile"
              active={feedback === "up"}
              onClick={async () => {
                const v = feedback === "up" ? null : "up";
                setFeedback(v);
                await feedbackAction(m.id!, v);
              }}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </IconBtn>
            <IconBtn
              title="Signaler une réponse incorrecte"
              active={feedback === "down"}
              onClick={async () => {
                if (feedback === "down") {
                  setFeedback(null);
                  await feedbackAction(m.id!, null);
                  return;
                }
                const comment = prompt("Qu'est-ce qui est incorrect ? (facultatif)") ?? undefined;
                setFeedback("down");
                await feedbackAction(m.id!, "down", comment);
              }}
            >
              <Flag className="h-3.5 w-3.5" />
            </IconBtn>
            {feedback === "down" && <span className="text-xs text-slate-500">Signalée — merci, un administrateur pourra corriger la base.</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function IconBtn({ children, title, onClick, active }: { children: React.ReactNode; title: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      className={cn("rounded-md p-1.5 hover:bg-slate-100 hover:text-slate-700", active && "bg-brand-50 text-brand-700")}
    >
      {children}
    </button>
  );
}
