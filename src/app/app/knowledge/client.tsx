"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Archive, CheckCircle2, Clock, Download, Loader2, MoreHorizontal, Pencil, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui";
import { UploadPanel } from "@/components/forms/upload-panel";
import { deleteDocumentAction, reindexAllAction, reindexDocumentAction, setDocumentStatusAction } from "@/actions/knowledge";

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-10" onMouseDown={onClose}>
      <div
        className={`w-full animate-fade-in rounded-xl bg-white shadow-2xl ${wide ? "max-w-2xl" : "max-w-lg"}`}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Fermer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function UploadButton({ departments }: { departments: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4" /> Importer
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Importer des documents" wide>
        <UploadPanel departments={departments} />
      </Modal>
    </>
  );
}

export function ReindexAllButton() {
  const [pending, start] = useTransition();
  return (
    <Button variant="secondary" disabled={pending} onClick={() => start(() => reindexAllAction())}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Réindexer tout
    </Button>
  );
}

export function DocActions({ id, status }: { id: string; status: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      setOpen(false);
      await fn();
      router.refresh();
    });
  const item = "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] text-slate-700 hover:bg-slate-100";

  return (
    <div className="relative inline-block" ref={ref}>
      <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} disabled={pending} aria-label="Actions">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
      </Button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-52 rounded-lg border border-slate-200 bg-white p-1 text-left shadow-lg">
          <Link href={`/app/knowledge/${id}`} className={item}>
            <Pencil className="h-3.5 w-3.5" /> Détails et modification
          </Link>
          {status !== "approved" && (
            <button className={item} onClick={() => run(() => setDocumentStatusAction(id, "approved"))}>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Valider (approuver)
            </button>
          )}
          {status !== "pending" && status !== "approved" && (
            <button className={item} onClick={() => run(() => setDocumentStatusAction(id, "pending"))}>
              <Clock className="h-3.5 w-3.5" /> Soumettre à validation
            </button>
          )}
          {status !== "archived" && (
            <button className={item} onClick={() => run(() => setDocumentStatusAction(id, "archived"))}>
              <Archive className="h-3.5 w-3.5" /> Archiver
            </button>
          )}
          <button className={item} onClick={() => run(() => reindexDocumentAction(id))}>
            <RefreshCw className="h-3.5 w-3.5" /> Relancer l&apos;indexation
          </button>
          <a className={item} href={`/api/documents/${id}/download`}>
            <Download className="h-3.5 w-3.5" /> Télécharger
          </a>
          <button
            className={`${item} text-red-600 hover:bg-red-50`}
            onClick={() => {
              if (confirm("Supprimer définitivement ce document, ses versions et son index ? Cette action est irréversible."))
                run(() => deleteDocumentAction(id));
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Supprimer
          </button>
        </div>
      )}
    </div>
  );
}
