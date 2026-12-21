import { NextResponse } from "next/server";
import { LANG_COOKIE, isLang } from "@/lib/i18n";

/** GET /lang/en?next=/  → saves the language choice and goes back (works without JavaScript). */
export async function GET(req: Request, ctx: RouteContext<"/lang/[lang]">) {
  const { lang } = await ctx.params;
  const url = new URL(req.url);
  const next = url.searchParams.get("next") ?? "/";
  // Only same-site paths: never redirect to another host.
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const res = NextResponse.redirect(new URL(safe, url.origin), 303);
  if (isLang(lang)) res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}
