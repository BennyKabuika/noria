"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { updateDocumentAction } from "@/actions/knowledge";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/client";
import { ACCESS_SCOPES, DOC_CATEGORIES } from "@/lib/constants";

export function DocumentEditForm({
  doc,
  departments,
}: {
  doc: {
    id: string;
    name: string;
    category: string;
    description: string | null;
    effectiveDate: string | null;
    ownerDepartmentId: string | null;
    accessScope: string;
    allowedDepartmentIds: string[];
  };
  departments: { id: string; name: string }[];
}) {
  const [state, action] = useActionState(updateDocumentAction, null);
  const [scope, setScope] = useState(doc.accessScope);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={doc.id} />
      <Field label="Nom">
        <Input name="name" defaultValue={doc.name} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Catégorie">
          <Select name="category" defaultValue={doc.category}>
            {Object.entries(DOC_CATEGORIES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Date d'entrée en vigueur">
          <Input name="effectiveDate" type="date" defaultValue={doc.effectiveDate ?? ""} />
        </Field>
        <Field label="Service responsable">
          <Select name="ownerDepartmentId" defaultValue={doc.ownerDepartmentId ?? ""}>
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
          {departments.map((d) => (
            <label key={d.id} className="flex items-center gap-1.5 rounded-md bg-slate-50 px-2 py-1 text-[13px]">
              <input type="checkbox" name="allowedDepartmentIds" value={d.id} defaultChecked={doc.allowedDepartmentIds.includes(d.id)} /> {d.name}
            </label>
          ))}
        </div>
      )}
      <Field label="Description">
        <Textarea name="description" rows={3} defaultValue={doc.description ?? ""} />
      </Field>
      <FormMessage state={state} />
      <div className="flex justify-end">
        <SubmitButton pendingText="Enregistrement…">Enregistrer</SubmitButton>
      </div>
    </form>
  );
}

export function NewVersionForm({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        setMsg(null);
        const res = await fetch(`/api/documents/${id}/versions`, { method: "POST", body: new FormData(form) });
        const json = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) return setMsg({ ok: false, text: json.error ?? "Échec" });
        form.reset();
        setMsg({ ok: true, text: "Nouvelle version importée et réindexée." });
        router.refresh();
      }}
    >
      <p className="text-[13px] font-medium text-slate-700">Importer une nouvelle version</p>
      <input
        type="file"
        name="file"
        required
        accept=".pdf,.docx,.txt,.md,.csv,.xlsx"
        className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium"
      />
      <Input name="note" placeholder="Note de version (ce qui a changé)" />
      {msg && <p className={`text-[13px] ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
      <Button type="submit" variant="secondary" disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} Importer la version
      </Button>
    </form>
  );
}
