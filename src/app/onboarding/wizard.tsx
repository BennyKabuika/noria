"use client";

import { useCallback, useState, useTransition } from "react";
import { Check, ChevronLeft, Loader2, Sparkles } from "lucide-react";
import { Alert, Badge, Button, Card, Logo, cn } from "@/components/ui";
import { GeneralForm, IdentityForm, OrganizationForm } from "@/components/forms/company-forms";
import { AssistantBehaviorForm } from "@/components/forms/ai-forms";
import { UploadPanel } from "@/components/forms/upload-panel";
import { completeOnboardingAction, setOnboardingStepAction } from "@/actions/company";
import { INDEX_STATUSES } from "@/lib/constants";
import type { AIConfiguration, Company, CompanyProfile } from "@/db/schema";

const STEPS = [
  { n: 1, title: "Informations générales", desc: "Présentez votre entreprise." },
  { n: 2, title: "Identité institutionnelle", desc: "Vision, mission, valeurs et culture." },
  { n: 3, title: "Organisation", desc: "Départements, rôles et circuits de validation." },
  { n: 4, title: "Connaissances", desc: "Importez vos politiques et procédures." },
  { n: 5, title: "Assistant IA", desc: "Personnalisez votre assistant." },
];

export function Wizard(props: {
  initialStep: number;
  company: Company;
  profile: CompanyProfile;
  values: { name: string; description: string | null }[];
  departments: { id: string; name: string; managerName: string | null; description: string | null }[];
  roles: { title: string; responsibilities: string | null }[];
  docs: { id: string; name: string; indexStatus: string; indexError: string | null }[];
  cfg: AIConfiguration;
  aiReady: boolean;
}) {
  const [step, setStep] = useState(Math.min(Math.max(props.initialStep, 1), 5));
  const [finishing, startFinish] = useTransition();
  const go = useCallback((n: number) => {
    setStep(n);
    void setOnboardingStepAction(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  const next = useCallback(() => go(Math.min(step + 1, 5)), [go, step]);
  const current = STEPS[step - 1];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Logo />
          <span className="text-[13px] text-slate-500">Configuration de {props.company.name}</span>
        </div>
      </header>
      <div className="mx-auto grid max-w-5xl gap-8 px-6 py-10 lg:grid-cols-[240px_1fr]">
        <ol className="space-y-1">
          {STEPS.map((s) => {
            const done = s.n < step;
            const active = s.n === step;
            return (
              <li key={s.n}>
                <button
                  onClick={() => go(s.n)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition",
                    active ? "bg-white shadow-xs ring-1 ring-slate-200" : "hover:bg-white/60",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                      done ? "bg-emerald-500 text-white" : active ? "bg-ink-950 text-white" : "bg-slate-200 text-slate-600",
                    )}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : s.n}
                  </span>
                  <span>
                    <span className={cn("block text-[13.5px] font-medium", active ? "text-slate-900" : "text-slate-600")}>{s.title}</span>
                    <span className="block text-xs text-slate-500">{s.desc}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <Card className="animate-fade-in p-6 sm:p-8" key={step}>
          <p className="text-xs font-medium uppercase tracking-wider text-brand-600">Étape {step} sur 5</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">{current.title}</h1>
          <p className="mb-7 mt-1 text-sm text-slate-500">{current.desc} Vous pourrez tout modifier plus tard.</p>

          {step === 1 && <GeneralForm company={props.company} onboarding onSaved={next} submitLabel="Enregistrer et continuer" />}
          {step === 2 && (
            <IdentityForm profile={props.profile} values={props.values} onboarding onSaved={next} submitLabel="Enregistrer et continuer" />
          )}
          {step === 3 && (
            <OrganizationForm
              departments={props.departments}
              roles={props.roles}
              validationCircuits={props.profile.validationCircuits}
              responsibilities={props.profile.responsibilities}
              onboarding
              onSaved={next}
              submitLabel="Enregistrer et continuer"
            />
          )}
          {step === 4 && (
            <div className="space-y-6">
              {!props.aiReady && (
                <Alert tone="amber" title="Aucune clé API d'IA configurée">
                  Les documents seront importés et leur texte extrait, mais l&apos;indexation vectorielle échouera tant qu&apos;une clé
                  n&apos;est pas renseignée dans AI Settings. Vous pourrez relancer l&apos;indexation ensuite.
                </Alert>
              )}
              <UploadPanel departments={props.departments} />
              {props.docs.length > 0 && (
                <div>
                  <p className="mb-2 text-[13px] font-medium text-slate-700">Documents importés ({props.docs.length})</p>
                  <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
                    {props.docs.map((d) => (
                      <li key={d.id} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="truncate">{d.name}</span>
                        <Badge tone={INDEX_STATUSES[d.indexStatus]?.tone}>{INDEX_STATUSES[d.indexStatus]?.label}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-5">
                <Button variant="ghost" onClick={() => go(3)}>
                  <ChevronLeft className="h-4 w-4" /> Retour
                </Button>
                <Button onClick={next}>{props.docs.length ? "Continuer" : "Passer cette étape"}</Button>
              </div>
            </div>
          )}
          {step === 5 && (
            <div className="space-y-6">
              <AssistantBehaviorForm cfg={props.cfg} onboarding submitLabel="Enregistrer" />
              <div className="rounded-xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Sparkles className="h-4 w-4 text-brand-600" /> Prêt à générer votre espace
                </p>
                <p className="mt-1 text-[13px] text-slate-600">
                  NORIA va initialiser l&apos;assistant « {props.cfg.assistantName} » avec votre identité, votre organisation et vos
                  documents. Pensez à enregistrer vos réglages avant de terminer.
                </p>
                <Button className="mt-4" disabled={finishing} onClick={() => startFinish(() => completeOnboardingAction())}>
                  {finishing && <Loader2 className="h-4 w-4 animate-spin" />} Terminer et ouvrir mon espace
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
