import { NextResponse } from "next/server";
import { beginSso, isProvider, SSO_STATE_COOKIE } from "@/lib/sso";

/** Starts an SSO sign-in: redirects to Microsoft / Google with state, nonce and PKCE. */
export async function GET(req: Request, ctx: RouteContext<"/api/auth/sso/[provider]">) {
  const { provider } = await ctx.params;
  const login = new URL("/login", req.url);
  if (!isProvider(provider)) return NextResponse.redirect(login);
  const next = new URL(req.url).searchParams.get("next");
  try {
    const { url, cookie } = await beginSso(req, provider, next && next.startsWith("/app") && !next.startsWith("//") ? next : null);
    const res = NextResponse.redirect(url);
    res.cookies.set(SSO_STATE_COOKIE, cookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: req.url.startsWith("https://"),
      path: "/api/auth/sso",
      maxAge: 600,
    });
    return res;
  } catch {
    login.searchParams.set("sso_error", "Ce fournisseur SSO n'est pas configuré sur cette instance.");
    return NextResponse.redirect(login);
  }
}
