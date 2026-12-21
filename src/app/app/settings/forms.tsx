"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { changePasswordAction } from "@/actions/auth";
import { deleteCompanyAction, saveRetentionAction, saveSsoAction, saveWebhookAction } from "@/actions/company";
import { Field, Input, Select } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/client";

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Field label="Mot de passe actuel">
        <Input name="current" type="password" required autoComplete="current-password" />
      </Field>
      <Field label="Nouveau mot de passe">
        <Input name="next" type="password" required minLength={10} autoComplete="new-password" />
      </Field>
      <SubmitButton variant="secondary">Mettre à jour</SubmitButton>
      <div className="sm:col-span-3">
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function WebhookForm({ url, secret }: { url: string | null; secret: string | null }) {
  const [state, action] = useActionState(saveWebhookAction, null);
  return (
    <form action={action} className="space-y-3">
      <Field label="URL du webhook" hint="Laissez vide pour désactiver.">
        <Input name="webhookUrl" defaultValue={url ?? ""} placeholder="https://n8n.exemple.com/webhook/noria" />
      </Field>
      {secret && (
        <Field label="Secret de signature">
          <Input readOnly value={secret} className="font-mono text-xs" onFocus={(e) => e.target.select()} />
        </Field>
      )}
      <FormMessage state={state} />
      <SubmitButton variant="secondary">Enregistrer</SubmitButton>
    </form>
  );
}

export function DeleteCompanyForm({ name }: { name: string }) {
  const [state, action] = useActionState(deleteCompanyAction, null);
  return (
    <form action={action} className="space-y-3">
      <Field label={`Saisissez « ${name} » pour confirmer`}>
        <Input name="confirm" autoComplete="off" />
      </Field>
      <FormMessage state={state} />
      <SubmitButton variant="danger" pendingText="Suppression…">
        Supprimer définitivement l&apos;espace
      </SubmitButton>
    </form>
  );
}

/** Submits without React's automatic form reset, so the saved values stay displayed. */
function keepValues(action: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

export function SsoForm({
  domains,
  autoProvision,
  enforced,
  providers,
}: {
  domains: string[];
  autoProvision: boolean;
  enforced: boolean;
  providers: string[];
}) {
  const [state, action, pending] = useActionState(saveSsoAction, null);
  const [d, setD] = useState(domains.join(", "));
  const [auto, setAuto] = useState(autoProvision);
  const [enf, setEnf] = useState(enforced);
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <p className="text-[13px] text-slate-600">
        Fournisseurs activés sur cette instance :{" "}
        <strong className="text-slate-900">{providers.length ? providers.join(", ") : "aucun"}</strong>
        {providers.length === 0 && " — renseignez MICROSOFT_* ou GOOGLE_* dans la configuration du serveur."}
      </p>
      <Field label="Domaines e-mail de l'entreprise" hint="Séparés par des virgules, ex. acme.com, acme.fr">
        <Input name="ssoDomains" value={d} onChange={(e) => setD(e.target.value)} placeholder="acme.com" />
      </Field>
      <label className="flex items-start gap-3 text-[13px] text-slate-700">
        <input type="checkbox" name="ssoAutoProvision" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-brand-600)]" />
        <span>
          <strong className="font-medium text-slate-900">Création automatique des comptes</strong>
          <br />Tout collaborateur d&apos;un domaine déclaré peut se connecter sans invitation (rôle collaborateur).
        </span>
      </label>
      <label className="flex items-start gap-3 text-[13px] text-slate-700">
        <input type="checkbox" name="ssoEnforced" checked={enf} onChange={(e) => setEnf(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-brand-600)]" />
        <span>
          <strong className="font-medium text-slate-900">Imposer le SSO aux collaborateurs</strong>
          <br />La connexion par mot de passe est refusée aux collaborateurs (les administrateurs gardent un accès de secours).
        </span>
      </label>
      <FormMessage state={state} />
      <SubmitButton variant="secondary" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</SubmitButton>
    </form>
  );
}

export function RetentionForm({ days }: { days: number | null }) {
  const [state, action, pending] = useActionState(saveRetentionAction, null);
  // Controlled: React resets uncontrolled fields after a form action.
  const [value, setValue] = useState(days ? String(days) : "");
  return (
    <form onSubmit={keepValues(action)} className="flex flex-wrap items-end gap-3">
      <Field label="Durée de conservation des conversations">
        <Select name="retentionDays" value={value} onChange={(e) => setValue(e.target.value)} className="w-64">
          <option value="">Illimitée</option>
          <option value="30">30 jours</option>
          <option value="90">90 jours</option>
          <option value="180">6 mois</option>
          <option value="365">1 an</option>
          <option value="730">2 ans</option>
        </Select>
      </Field>
      <SubmitButton variant="secondary" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</SubmitButton>
      <div className="w-full">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
