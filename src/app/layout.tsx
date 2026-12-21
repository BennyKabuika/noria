import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getLang } from "@/lib/i18n";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "NORIA — Your Company's Intelligence", template: "%s · NORIA" },
  description:
    "NORIA transforme les connaissances internes de votre entreprise en un assistant IA qui connaît votre identité, vos politiques et vos procédures.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    // data-theme is set by THEME_SCRIPT before the first paint, hence suppressHydrationWarning.
    <html lang={lang} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
