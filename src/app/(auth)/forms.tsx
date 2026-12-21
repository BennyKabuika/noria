"use client";

import { useActionState } from "react";
import Link from "next/link";
import { acceptInviteAction, loginAction, signupAction } from "@/actions/auth";
import { Field, Input } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/client";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Adresse e-mail">
        <Input name="email" type="email" autoComplete="email" required autoFocus />
      </Field>
      <Field label="Mot de passe">
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="w-full" size="lg" pendingText="Connexion…">
        Se connecter
      </SubmitButton>
      <p className="text-center text-[13px] text-slate-500">
        Pas encore d&apos;espace ?{" "}
        <Link href="/signup" className="font-medium text-brand-700 hover:underline">
          Créer un compte entreprise
        </Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signupAction, null);
  return (
    <form action={action} className="space-y-4">
      <Field label="Nom de l'entreprise">
        <Input name="companyName" required autoFocus placeholder="Acme SA" />
      </Field>
      <Field label="Votre nom complet">
        <Input name="name" required autoComplete="name" />
      </Field>
      <Field label="E-mail professionnel">
        <Input name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Mot de passe" hint="10 caractères minimum.">
        <Input name="password" type="password" required minLength={10} autoComplete="new-password" />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="w-full" size="lg" pendingText="Création de l'espace…">
        Créer mon espace NORIA
      </SubmitButton>
      <p className="text-center text-[13px] text-slate-500">
        Déjà inscrit ?{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          Se connecter
        </Link>
      </p>
    </form>
  );
}

export function InviteForm({ token, name }: { token: string; name: string }) {
  const [state, action] = useActionState(acceptInviteAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Field label="Votre nom complet">
        <Input name="name" required defaultValue={name} />
      </Field>
      <Field label="Choisissez un mot de passe" hint="10 caractères minimum.">
        <Input name="password" type="password" required minLength={10} autoComplete="new-password" />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="w-full" size="lg" pendingText="Activation…">
        Activer mon compte
      </SubmitButton>
    </form>
  );
}
