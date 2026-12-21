import "server-only";
import { createRemoteJWKSet, jwtVerify, SignJWT, type JWTPayload } from "jose";
import { createHash, randomBytes } from "node:crypto";

/** OpenID Connect providers for enterprise SSO. Credentials come from the server environment only. */
export type SsoProvider = "microsoft" | "google";

type ProviderConfig = {
  label: string;
  clientId: string;
  clientSecret: string;
  authorizeUrl: string;
  tokenUrl: string;
  jwksUrl: string;
  issuer: (claims: JWTPayload) => string | string[];
  scope: string;
};

function config(p: SsoProvider): ProviderConfig | null {
  if (p === "microsoft") {
    const clientId = process.env.MICROSOFT_CLIENT_ID;
    const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
    if (!clientId || !clientSecret) return null;
    // A single-tenant ID restricts sign-in to the customer's Entra directory; "organizations" accepts any work account.
    const tenant = process.env.MICROSOFT_TENANT_ID || "organizations";
    return {
      label: "Microsoft 365",
      clientId,
      clientSecret,
      authorizeUrl: `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`,
      tokenUrl: `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
      jwksUrl: `https://login.microsoftonline.com/${tenant}/discovery/v2.0/keys`,
      issuer: (c) => `https://login.microsoftonline.com/${String(c.tid ?? "")}/v2.0`,
      scope: "openid email profile",
    };
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return {
    label: "Google Workspace",
    clientId,
    clientSecret,
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    jwksUrl: "https://www.googleapis.com/oauth2/v3/certs",
    issuer: () => ["https://accounts.google.com", "accounts.google.com"],
    scope: "openid email profile",
  };
}

export function isProvider(p: string): p is SsoProvider {
  return p === "microsoft" || p === "google";
}

export function enabledProviders(): { id: SsoProvider; label: string }[] {
  return (["microsoft", "google"] as const).flatMap((id) => {
    const c = config(id);
    return c ? [{ id, label: c.label }] : [];
  });
}

export function appUrl(req: Request) {
  return (process.env.APP_URL || new URL(req.url).origin).replace(/\/$/, "");
}

function redirectUri(req: Request, p: SsoProvider) {
  return `${appUrl(req)}/api/auth/sso/${p}/callback`;
}

const b64url = (b: Buffer) => b.toString("base64url");
const stateKey = () => new TextEncoder().encode(`${process.env.APP_SECRET}:sso`);
export const SSO_STATE_COOKIE = "noria_sso";

/** Builds the provider authorization URL and a signed, short-lived state cookie (state + nonce + PKCE). */
export async function beginSso(req: Request, p: SsoProvider, next: string | null) {
  const c = config(p);
  if (!c) throw new Error("SSO non configuré");
  const state = b64url(randomBytes(24));
  const nonce = b64url(randomBytes(24));
  const verifier = b64url(randomBytes(48));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  const cookie = await new SignJWT({ state, nonce, verifier, p, next })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("10m")
    .sign(stateKey());
  const url = new URL(c.authorizeUrl);
  url.search = new URLSearchParams({
    client_id: c.clientId,
    response_type: "code",
    redirect_uri: redirectUri(req, p),
    scope: c.scope,
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { url: url.toString(), cookie };
}

export type SsoIdentity = { provider: SsoProvider; subject: string; email: string; name: string | null };

const jwks = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/** Validates the callback: state, code exchange, ID token signature, audience, issuer, nonce and domain rules. */
export async function completeSso(req: Request, p: SsoProvider, stateCookie: string | undefined) {
  const c = config(p);
  if (!c) throw new Error("SSO non configuré");
  const params = new URL(req.url).searchParams;
  if (params.get("error")) throw new Error(params.get("error_description") || "Connexion annulée.");
  if (!stateCookie) throw new Error("Session SSO expirée, recommencez.");
  const { payload: st } = await jwtVerify(stateCookie, stateKey());
  if (st.p !== p || st.state !== params.get("state")) throw new Error("Paramètre de sécurité (state) invalide.");
  const code = params.get("code");
  if (!code) throw new Error("Code d'autorisation manquant.");

  const res = await fetch(c.tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(req, p),
      client_id: c.clientId,
      client_secret: c.clientSecret,
      code_verifier: String(st.verifier),
    }),
  });
  const tokens = (await res.json()) as { id_token?: string; error_description?: string };
  if (!res.ok || !tokens.id_token) throw new Error(tokens.error_description || "Échange du code refusé par le fournisseur.");

  let set = jwks.get(c.jwksUrl);
  if (!set) jwks.set(c.jwksUrl, (set = createRemoteJWKSet(new URL(c.jwksUrl))));
  const { payload } = await jwtVerify(tokens.id_token, set, { audience: c.clientId });
  const expectedIss = c.issuer(payload);
  if (!(Array.isArray(expectedIss) ? expectedIss : [expectedIss]).includes(String(payload.iss)))
    throw new Error("Émetteur du jeton invalide.");
  if (payload.nonce !== st.nonce) throw new Error("Nonce invalide.");

  const tenant = process.env.MICROSOFT_TENANT_ID;
  if (p === "microsoft" && tenant && !["organizations", "common"].includes(tenant) && payload.tid !== tenant)
    throw new Error("Ce compte Microsoft n'appartient pas à l'annuaire de l'entreprise.");

  const email = String(payload.email ?? payload.preferred_username ?? "").toLowerCase().trim();
  if (!email.includes("@")) throw new Error("Le fournisseur n'a pas transmis d'adresse e-mail.");
  if (p === "google") {
    if (payload.email_verified !== true) throw new Error("Adresse Google non vérifiée.");
    const allowed = (process.env.GOOGLE_ALLOWED_DOMAINS || "").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
    const hd = String(payload.hd ?? "").toLowerCase();
    if (allowed.length && !allowed.includes(hd)) throw new Error("Seuls les comptes Google Workspace de l'entreprise sont acceptés.");
  }
  // Microsoft uses "oid" as the stable, tenant-scoped user id.
  const subject = String(p === "microsoft" ? (payload.oid ?? payload.sub) : payload.sub);
  return {
    identity: { provider: p, subject, email, name: typeof payload.name === "string" ? payload.name : null } satisfies SsoIdentity,
    next: typeof st.next === "string" ? st.next : null,
  };
}
