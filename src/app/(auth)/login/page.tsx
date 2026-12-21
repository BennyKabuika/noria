import { SsoButtons } from "@/components/sso-buttons";
import { LoginForm } from "../forms";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const ssoError = typeof sp.sso_error === "string" ? sp.sso_error.slice(0, 300) : undefined;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Bon retour</h1>
      <p className="mb-8 mt-1.5 text-sm text-slate-500">Connectez-vous à l&apos;espace de votre entreprise.</p>
      <SsoButtons next={next} error={ssoError} />
      <LoginForm next={next} />
    </>
  );
}
