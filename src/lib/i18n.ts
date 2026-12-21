import { cookies, headers } from "next/headers";

export const LANGS = ["fr", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_COOKIE = "noria-lang";

export const isLang = (v: unknown): v is Lang => v === "fr" || v === "en";

/** Language of the public pages: the visitor's choice (cookie), else the browser's language, else French. */
export async function getLang(): Promise<Lang> {
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(saved)) return saved;
  const accept = (await headers()).get("accept-language") ?? "";
  const first = accept.split(",")[0]?.trim().slice(0, 2).toLowerCase();
  return first === "en" ? "en" : "fr";
}
