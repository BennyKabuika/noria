"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveGeneralAction, saveIdentityAction, saveOrganizationAction } from "@/actions/company";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/client";
import { COMPANY_SIZES, INDUSTRIES, LANGUAGES } from "@/lib/constants";
import type { ActionState } from "@/actions/auth";

function useSaved(state: ActionState, onSaved?: () => void) {
  const last = useRef<ActionState>(null);
  useEffect(() => {
    if (state && state !== last.current && state.message && !state.error) onSaved?.();
    last.current = state;
  }, [state, onSaved]);
}

type CompanyData = {
  name: string;
  logo: string | null;
  industry: string | null;
  description: string | null;
  size: string | null;
  country: string | null;
  language: string;
  website: string | null;
};

export function GeneralForm({
  company,
  onboarding,
  onSaved,
  submitLabel = "Enregistrer",
}: {
  company: CompanyData;
  onboarding?: boolean;
  onSaved?: () => void;
  submitLabel?: string;
}) {
  const [state, action] = useActionState(saveGeneralAction, null);
  const [preview, setPreview] = useState<string | null>(company.logo);
  useSaved(state, onSaved);
  return (
    <form action={action} className="space-y-5">
      {onboarding && <input type="hidden" name="_onboarding" value="1" />}
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Logo" className="h-full w-full object-contain" />
          ) : (
            <span className="text-xs text-slate-400">Logo</span>
          )}
        </div>
        <Field label="Logo" hint="PNG, JPG, SVG ou WEBP — 400 Ko max." className="flex-1">
          <input
            type="file"
            name="logo"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-slate-200"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setPreview(URL.createObjectURL(f));
            }}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom de l'entreprise">
          <Input name="name" defaultValue={company.name} required />
        </Field>
        <Field label="Secteur d'activité">
          <Select name="industry" defaultValue={company.industry ?? ""}>
            <option value="">Sélectionner…</option>
            {INDUSTRIES.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </Select>
        </Field>
        <Field label="Taille de l'entreprise">
          <Select name="size" defaultValue={company.size ?? ""}>
            <option value="">Sélectionner…</option>
            {COMPANY_SIZES.map((s) => (
              <option key={s} value={s}>
                {s} collaborateurs
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Pays">
          <Input name="country" defaultValue={company.country ?? ""} placeholder="Belgique" />
        </Field>
        <Field label="Langue principale">
          <Select name="language" defaultValue={company.language}>
            {Object.entries(LANGUAGES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Site internet">
          <Input name="website" defaultValue={company.website ?? ""} placeholder="https://exemple.com" />
        </Field>
      </div>
      <Field label="Description de l'activité">
        <Textarea
          name="description"
          rows={4}
          defaultValue={company.description ?? ""}
          placeholder="Que fait votre entreprise, pour qui, et comment ?"
        />
      </Field>
      <FormMessage state={state} />
      <div className="flex justify-end">
        <SubmitButton pendingText="Enregistrement…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

type Profile = {
  vision: string | null;
  mission: string | null;
  philosophy: string | null;
  culture: string | null;
  expectedBehaviors: string | null;
  ethics: string | null;
  communicationStyle: string | null;
  generalPolicies: string | null;
};
type Value = { name: string; description: string | null };

const identityFields: { name: keyof Profile; label: string; placeholder: string }[] = [
  { name: "vision", label: "Quelle est la vision de l'entreprise ?", placeholder: "Le futur que vous voulez construire…" },
  { name: "mission", label: "Quelle est sa mission ?", placeholder: "Ce que vous faites chaque jour, pour qui et pourquoi…" },
  { name: "philosophy", label: "Quelle est sa philosophie de travail ?", placeholder: "Autonomie, exigence, collaboration…" },
  { name: "culture", label: "Quelle culture souhaite-t-elle développer ?", placeholder: "Feedback, apprentissage, bienveillance…" },
  { name: "expectedBehaviors", label: "Quels comportements attend-elle de ses collaborateurs ?", placeholder: "Ponctualité, transparence, sens du client…" },
  { name: "ethics", label: "Quels principes éthiques doivent être respectés ?", placeholder: "Confidentialité, anti-corruption, non-discrimination…" },
  { name: "communicationStyle", label: "Comment communique-t-elle avec ses clients et collaborateurs ?", placeholder: "Ton, canaux, délais de réponse…" },
];

export function IdentityForm({
  profile,
  values,
  onboarding,
  onSaved,
  readOnly,
  showPolicies,
  submitLabel = "Enregistrer",
}: {
  profile: Profile;
  values: Value[];
  onboarding?: boolean;
  onSaved?: () => void;
  readOnly?: boolean;
  showPolicies?: boolean;
  submitLabel?: string;
}) {
  const [state, action] = useActionState(saveIdentityAction, null);
  const [vals, setVals] = useState<Value[]>(values.length ? values : [{ name: "", description: "" }]);
  useSaved(state, onSaved);
  return (
    <form action={action} className="space-y-5">
      {onboarding && <input type="hidden" name="_onboarding" value="1" />}
      <fieldset disabled={readOnly} className="space-y-5">
        {identityFields.slice(0, 2).map((f) => (
          <Field key={f.name} label={f.label}>
            <Textarea name={f.name} rows={3} defaultValue={profile[f.name] ?? ""} placeholder={f.placeholder} />
          </Field>
        ))}

        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-slate-700">Quelles sont ses valeurs fondamentales ?</span>
          <div className="space-y-2">
            {vals.map((v, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  name="valueName"
                  placeholder="Valeur (ex. Intégrité)"
                  className="w-48 shrink-0"
                  value={v.name}
                  onChange={(e) => setVals(vals.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                />
                <Input
                  name="valueDescription"
                  placeholder="Ce que cette valeur signifie concrètement"
                  value={v.description ?? ""}
                  onChange={(e) => setVals(vals.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
                />
                {!readOnly && (
                  <Button type="button" variant="ghost" size="md" onClick={() => setVals(vals.filter((_, j) => j !== i))} aria-label="Retirer">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          {!readOnly && (
            <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setVals([...vals, { name: "", description: "" }])}>
              <Plus className="h-3.5 w-3.5" /> Ajouter une valeur
            </Button>
          )}
        </div>

        {identityFields.slice(2).map((f) => (
          <Field key={f.name} label={f.label}>
            <Textarea name={f.name} rows={3} defaultValue={profile[f.name] ?? ""} placeholder={f.placeholder} />
          </Field>
        ))}
        {showPolicies && (
          <Field label="Politiques générales" hint="Règles transverses (horaires, télétravail, confidentialité…). Les politiques détaillées doivent être importées comme documents.">
            <Textarea name="generalPolicies" rows={6} defaultValue={profile.generalPolicies ?? ""} />
          </Field>
        )}
      </fieldset>
      {!readOnly && (
        <>
          <FormMessage state={state} />
          <div className="flex justify-end">
            <SubmitButton pendingText="Enregistrement…">{submitLabel}</SubmitButton>
          </div>
        </>
      )}
    </form>
  );
}

type Dept = { id?: string; name: string; managerName: string | null; description: string | null };
type Role = { title: string; responsibilities: string | null };

export function OrganizationForm({
  departments,
  roles,
  validationCircuits,
  responsibilities,
  onboarding,
  onSaved,
  submitLabel = "Enregistrer",
}: {
  departments: Dept[];
  roles: Role[];
  validationCircuits: string | null;
  responsibilities: string | null;
  onboarding?: boolean;
  onSaved?: () => void;
  submitLabel?: string;
}) {
  const [state, action] = useActionState(saveOrganizationAction, null);
  const [depts, setDepts] = useState<Dept[]>(
    departments.length ? departments : [{ name: "Direction", managerName: "", description: "" }],
  );
  const [rls, setRls] = useState<Role[]>(roles.length ? roles : [{ title: "", responsibilities: "" }]);
  useSaved(state, onSaved);
  const upd = <T,>(arr: T[], i: number, patch: Partial<T>) => arr.map((x, j) => (j === i ? { ...x, ...patch } : x));

  return (
    <form action={action} className="space-y-6">
      {onboarding && <input type="hidden" name="_onboarding" value="1" />}
      <div>
        <p className="mb-2 text-[13px] font-medium text-slate-700">Départements et responsables</p>
        <div className="space-y-2">
          {depts.map((d, i) => (
            <div key={d.id ?? `n${i}`} className="grid gap-2 rounded-lg border border-slate-200 p-2 sm:grid-cols-[1fr_1fr_1.5fr_auto]">
              <input type="hidden" name="deptId" value={d.id ?? ""} />
              <Input name="deptName" placeholder="Département" value={d.name} onChange={(e) => setDepts(upd(depts, i, { name: e.target.value }))} />
              <Input name="deptManager" placeholder="Responsable" value={d.managerName ?? ""} onChange={(e) => setDepts(upd(depts, i, { managerName: e.target.value }))} />
              <Input name="deptDescription" placeholder="Rôle du département" value={d.description ?? ""} onChange={(e) => setDepts(upd(depts, i, { description: e.target.value }))} />
              <Button type="button" variant="ghost" onClick={() => setDepts(depts.filter((_, j) => j !== i))} aria-label="Retirer">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setDepts([...depts, { name: "", managerName: "", description: "" }])}>
          <Plus className="h-3.5 w-3.5" /> Ajouter un département
        </Button>
      </div>

      <div>
        <p className="mb-2 text-[13px] font-medium text-slate-700">Rôles des collaborateurs</p>
        <div className="space-y-2">
          {rls.map((r, i) => (
            <div key={i} className="flex gap-2">
              <Input name="roleTitle" placeholder="Intitulé (ex. Chargé de clientèle)" className="w-64 shrink-0" value={r.title} onChange={(e) => setRls(upd(rls, i, { title: e.target.value }))} />
              <Input name="roleResponsibilities" placeholder="Responsabilités principales" value={r.responsibilities ?? ""} onChange={(e) => setRls(upd(rls, i, { responsibilities: e.target.value }))} />
              <Button type="button" variant="ghost" onClick={() => setRls(rls.filter((_, j) => j !== i))} aria-label="Retirer">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setRls([...rls, { title: "", responsibilities: "" }])}>
          <Plus className="h-3.5 w-3.5" /> Ajouter un rôle
        </Button>
      </div>

      <Field label="Circuits de validation" hint="Ex. : Congés → responsable direct → RH. Achats > 1 000 € → responsable → Finance → Direction.">
        <Textarea name="validationCircuits" rows={4} defaultValue={validationCircuits ?? ""} />
      </Field>
      <Field label="Principales responsabilités" hint="Qui est responsable de quoi dans l'organisation.">
        <Textarea name="responsibilities" rows={4} defaultValue={responsibilities ?? ""} />
      </Field>
      <FormMessage state={state} />
      <div className="flex justify-end">
        <SubmitButton pendingText="Enregistrement…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
