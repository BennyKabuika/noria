import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { Logo } from "@/components/ui";
import { LEGAL_DOCS, type LegalDocId } from "@/content/legal";
import { PrintButton } from "./print";

export function generateStaticParams() {
  return Object.keys(LEGAL_DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: PageProps<"/legal/[doc]">) {
  const { doc } = await params;
  return { title: LEGAL_DOCS[doc as LegalDocId]?.title ?? "Document" };
}

export default async function LegalPage({ params }: PageProps<"/legal/[doc]">) {
  const { doc } = await params;
  const d = LEGAL_DOCS[doc as LegalDocId];
  if (!d) notFound();
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between print:hidden">
          <Link href="/app/privacy"><Logo /></Link>
          <PrintButton />
        </div>
        <article className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-12 print:border-0 print:p-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">{d.subtitle}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink-950">{d.title}</h1>
          <div className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-[13px] text-amber-900 print:hidden">
            Modèle à adapter : faites-le relire par votre DPO ou votre conseil juridique avant signature ou diffusion.
          </div>
          <div className="prose-noria mt-8 text-[14.5px]">
            <Markdown text={d.body} />
          </div>
        </article>
      </div>
    </main>
  );
}
