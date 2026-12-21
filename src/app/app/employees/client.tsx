"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Link2, Pencil, Power, Trash2, UserPlus } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/client";
import { Modal } from "../knowledge/client";
import {
  deleteEmployeeAction,
  inviteEmployeeAction,
  regenerateInviteAction,
  setEmployeeActiveAction,
  updateEmployeeAction,
} from "@/actions/people";

const PERMISSION_LABELS: Record<string, string> = {
  "kb.manage": "Gérer la base de connaissances",
  "docs.confidential": "Accéder aux documents réservés à la direction",
  "employees.manage": "Gérer les collaborateurs",
  "identity.manage": "Modifier l'identité institutionnelle",
  "analytics.view": "Consulter les statistiques",
  "ai.configure": "Configurer l'assistant IA",
};

type Dept = { id: string; name: string };

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <Input readOnly value={url} onFocus={(e) => e.target.select()} className="font-mono text-xs" />
      <Button
        type="button"
        variant="secondary"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }}
      >
        <Copy className="h-4 w-4" /> {copied ? "Copié" : "Copier"}
      </Button>
    </div>
  );
}

export function InviteButton({ departments, canInviteAdmin }: { departments: Dept[]; canInviteAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(inviteEmployeeAction, null);
  const [key, setKey] = useState(0);
  return (
    <>
      <Button
        onClick={() => {
          setKey(key + 1);
          setOpen(true);
        }}
      >
        <UserPlus className="h-4 w-4" /> Inviter
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Inviter un collaborateur">
        <form action={action} className="space-y-4" key={key}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="E-mail">
              <Input name="email" type="email" required />
            </Field>
            <Field label="Nom (facultatif)">
              <Input name="name" />
            </Field>
            <Field label="Département">
              <Select name="departmentId" defaultValue="">
                <option value="">—</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Fonction">
              <Input name="jobTitle" placeholder="Chargé de clientèle" />
            </Field>
            <Field label="Rôle">
              <Select name="role" defaultValue="employee">
                <option value="employee">Collaborateur</option>
                {canInviteAdmin && <option value="admin">Administrateur</option>}
              </Select>
            </Field>
          </div>
          <FormMessage state={state} />
          {state?.inviteUrl && <CopyLink url={state.inviteUrl} />}
          <div className="flex justify-end">
            <SubmitButton pendingText="Création…">Créer l&apos;invitation</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function EmployeeRowActions({
  employee,
  permissions,
  departments,
  isSelf,
  isAdmin,
}: {
  employee: { id: string; name: string; role: string; jobTitle: string | null; departmentId: string | null; active: boolean; pendingInvite: boolean };
  permissions: string[];
  departments: Dept[];
  isSelf: boolean;
  isAdmin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateEmployeeAction, null);
  const [pending, start] = useTransition();
  const [link, setLink] = useState<string | null>(null);
  const [role, setRole] = useState(employee.role);
  const router = useRouter();
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      try {
        await fn();
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });

  return (
    <div className="flex justify-end gap-1">
      {employee.pendingInvite && (
        <Button variant="ghost" size="sm" title="Nouveau lien d'invitation" disabled={pending} onClick={() => run(async () => setLink(await regenerateInviteAction(employee.id)))}>
          <Link2 className="h-4 w-4" />
        </Button>
      )}
      <Button variant="ghost" size="sm" title="Modifier" onClick={() => setOpen(true)}>
        <Pencil className="h-4 w-4" />
      </Button>
      {!isSelf && (
        <Button
          variant="ghost"
          size="sm"
          title={employee.active ? "Désactiver" : "Réactiver"}
          disabled={pending}
          onClick={() => run(() => setEmployeeActiveAction(employee.id, !employee.active))}
        >
          <Power className={`h-4 w-4 ${employee.active ? "" : "text-emerald-600"}`} />
        </Button>
      )}
      {!isSelf && isAdmin && (
        <Button
          variant="ghost"
          size="sm"
          title="Supprimer"
          disabled={pending}
          onClick={() => {
            if (confirm(`Supprimer définitivement le compte de ${employee.name} et ses conversations ? Cette action est irréversible.`))
              run(() => deleteEmployeeAction(employee.id));
          }}
        >
          <Trash2 className="h-4 w-4 text-red-500" />
        </Button>
      )}

      <Modal open={!!link} onClose={() => setLink(null)} title="Nouveau lien d'invitation">
        <p className="mb-3 text-[13px] text-slate-600">Valable 14 jours. Aucun service d&apos;e-mail n&apos;est configuré : partagez ce lien.</p>
        {link && <CopyLink url={link} />}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={`Modifier ${employee.name}`}>
        <form action={action} className="space-y-4 text-left">
          <input type="hidden" name="id" value={employee.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom">
              <Input name="name" defaultValue={employee.name} />
            </Field>
            <Field label="Fonction">
              <Input name="jobTitle" defaultValue={employee.jobTitle ?? ""} />
            </Field>
            <Field label="Département">
              <Select name="departmentId" defaultValue={employee.departmentId ?? ""}>
                <option value="">—</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Rôle">
              <Select name="role" value={role} onChange={(e) => setRole(e.target.value)} disabled={!isAdmin || isSelf}>
                <option value="employee">Collaborateur</option>
                <option value="admin">Administrateur</option>
              </Select>
              {(!isAdmin || isSelf) && <input type="hidden" name="role" value={role} />}
            </Field>
          </div>
          {isAdmin && role !== "admin" && (
            <fieldset className="rounded-lg border border-slate-200 p-3">
              <input type="hidden" name="_permissions" value="1" />
              <legend className="px-1 text-[13px] font-medium text-slate-700">Permissions supplémentaires</legend>
              <div className="space-y-1.5">
                {Object.entries(PERMISSION_LABELS).map(([k, v]) => (
                  <label key={k} className="flex items-center gap-2 text-[13px] text-slate-700">
                    <input type="checkbox" name="permissions" value={k} defaultChecked={permissions.includes(k)} /> {v}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {role === "admin" && <p className="text-xs text-slate-500">Un administrateur dispose de toutes les permissions.</p>}
          <FormMessage state={state} />
          <div className="flex justify-end">
            <SubmitButton pendingText="Enregistrement…">Enregistrer</SubmitButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
