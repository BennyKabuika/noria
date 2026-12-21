import { SignupForm } from "../forms";

export const metadata = { title: "Créer un espace" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Créer l&apos;espace de votre entreprise</h1>
      <p className="mb-8 mt-1.5 text-sm text-slate-500">
        Vous serez l&apos;administrateur. Un assistant de configuration vous guidera ensuite.
      </p>
      <SignupForm />
    </>
  );
}
