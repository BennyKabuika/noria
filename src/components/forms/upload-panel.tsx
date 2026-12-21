"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileUp, Loader2, X, XCircle } from "lucide-react";
import { Button, Field, Input, Select, Textarea, cn } from "@/components/ui";
import { ACCESS_SCOPES, ALLOWED_EXTENSIONS, DOC_CATEGORIES } from "@/lib/constants";

type Dept = { id: string; name: string };
type Result = { file: string; ok: boolean; error?: string };

export function UploadPanel({ departments, onDone }: { departments: Dept[]; onDone?: () => void }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scope, setScope] = useState("all");
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const ok = Array.from(list).filter((f) => ALLOWED_EXTENSIONS.includes(f.name.split(".").pop()?.toLowerCase() ?? ""));
    setFiles((prev) => [...prev, ...ok].slice(0, 20));
    if (ok.length < list.length) setError("Certains fichiers ont été ignorés (formats acceptés : PDF, DOCX, TXT, CSV, XLSX).");
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!files.length) return setError("Sélectionnez au moins un fichier.");
    setBusy(true);
    setError(null);
    setResults(null);
    const fd = new FormData(e.currentTarget);
    files.forEach((f) => fd.append("files", f));
    try {
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Échec de l'import");
      setResults(json.results);
      setFiles([]);
      router.refresh();
      onDone?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition",
          drag ? "border-brand-400 bg-brand-50" : "border-slate-200 bg-slate-50 hover:border-slate-300",
        )}
      >
        <FileUp className="h-7 w-7 text-slate-400" />
        <p className="mt-2 text-sm font-medium text-slate-800">Glissez vos documents ici ou cliquez pour parcourir</p>
        <p className="mt-1 text-xs text-slate-500">PDF, DOCX, TXT, CSV, XLSX — 20 Mo max par fichier</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept=".pdf,.docx,.txt,.md,.csv,.xlsx"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {files.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {files.map((f, i) => (
            <li key={i} className="flex items-center justify-between px-3 py-2 text-sm">
              <span className="truncate">{f.name}</span>
              <span className="flex items-center gap-3 text-xs text-slate-500">
                {(f.size / 1024).toFixed(0)} Ko
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label="Retirer">
                  <X className="h-4 w-4" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {files.length <= 1 && (
          <Field label="Nom du document" hint="Par défaut : nom du fichier.">
            <Input name="name" placeholder="Politique de télétravail" />
          </Field>
        )}
        <Field label="Catégorie">
          <Select name="category" defaultValue="internal_policies">
            {Object.entries(DOC_CATEGORIES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Statut initial" hint="Un document importé n'est jamais validé automatiquement.">
          <Select name="status" defaultValue="pending">
            <option value="pending">En attente de validation</option>
            <option value="draft">Brouillon</option>
          </Select>
        </Field>
        <Field label="Date d'entrée en vigueur">
          <Input name="effectiveDate" type="date" />
        </Field>
        <Field label="Service responsable">
          <Select name="ownerDepartmentId" defaultValue="">
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Permissions d'accès">
          <Select name="accessScope" value={scope} onChange={(e) => setScope(e.target.value)}>
            {Object.entries(ACCESS_SCOPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {scope === "departments" && (
        <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 p-3">
          {departments.length === 0 && <span className="text-xs text-slate-500">Aucun département défini.</span>}
          {departments.map((d) => (
            <label key={d.id} className="flex items-center gap-1.5 rounded-md bg-slate-50 px-2 py-1 text-[13px]">
              <input type="checkbox" name="allowedDepartmentIds" value={d.id} /> {d.name}
            </label>
          ))}
        </div>
      )}
      <Field label="Description">
        <Textarea name="description" rows={2} placeholder="Contenu et usage du document" />
      </Field>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
      {results && (
        <ul className="space-y-1.5 text-[13px]">
          {results.map((r) => (
            <li key={r.file} className={cn("flex items-start gap-2", r.ok ? "text-emerald-700" : "text-red-700")}>
              {r.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>
                <span className="font-medium">{r.file}</span> — {r.ok ? "importé — extraction et indexation en arrière-plan" : r.error}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={busy || !files.length}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {busy ? "Import…" : `Importer ${files.length > 1 ? `${files.length} documents` : "le document"}`}
        </Button>
      </div>
    </form>
  );
}
