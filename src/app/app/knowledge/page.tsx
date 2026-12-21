import { AutoRefresh } from "@/components/auto-refresh";
import Link from "next/link";
import { and, desc, eq, ilike, sql } from "drizzle-orm";
import { BookOpen, Download, Search } from "lucide-react";
import { getDb, schema } from "@/db";
import { PageContainer } from "@/components/app-shell";
import { Alert, Badge, Card, EmptyState, Input, PageHeader, Select, buttonClass } from "@/components/ui";
import { can, requireCompanyUser } from "@/lib/auth";
import { documentAccessFilter } from "@/lib/documents";
import { ACCESS_SCOPES, DOC_CATEGORIES, DOC_STATUSES, INDEX_STATUSES } from "@/lib/constants";
import { getAIConfig, keySource } from "@/lib/ai";
import { DocActions, UploadButton, ReindexAllButton } from "./client";

export const metadata = { title: "Knowledge Base" };

export default async function KnowledgePage({ searchParams }: PageProps<"/app/knowledge">) {
  const u = await requireCompanyUser();
  const manager = can(u, "kb.manage");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const category = typeof sp.category === "string" ? sp.category : "";

  const db = await getDb();
  const d = schema.documents;
  const conds = [
    manager ? eq(d.companyId, u.companyId) : sql`${documentAccessFilter(u)}`,
    ...(q ? [ilike(d.name, `%${q}%`)] : []),
    ...(status && status in DOC_STATUSES ? [eq(d.status, status)] : []),
    ...(category && category in DOC_CATEGORIES ? [eq(d.category, category)] : []),
  ];
  const [docs, departments, cfg] = await Promise.all([
    db
      .select({
        id: d.id,
        name: d.name,
        category: d.category,
        description: d.description,
        status: d.status,
        version: d.version,
        effectiveDate: d.effectiveDate,
        accessScope: d.accessScope,
        indexStatus: d.indexStatus,
        indexError: d.indexError,
        chunkCount: d.chunkCount,
        updatedAt: d.updatedAt,
        dept: schema.departments.name,
      })
      .from(d)
      .leftJoin(schema.departments, eq(schema.departments.id, d.ownerDepartmentId))
      .where(and(...conds))
      .orderBy(desc(d.updatedAt)),
    db.select({ id: schema.departments.id, name: schema.departments.name }).from(schema.departments).where(eq(schema.departments.companyId, u.companyId)),
    getAIConfig(u.companyId),
  ]);

  return (
    <PageContainer>
      <AutoRefresh active={docs.some((x) => ["queued", "processing"].includes(x.indexStatus))} />
      <PageHeader
        title="Knowledge Base"
        description={
          manager
            ? "Importez, validez et indexez les documents qui alimentent l'assistant. Seuls les documents approuvés font foi."
            : "Documents officiels de l'entreprise auxquels vous avez accès."
        }
        actions={
          manager && (
            <>
              <ReindexAllButton />
              <UploadButton departments={departments} />
            </>
          )
        }
      />

      {manager && keySource(cfg) === "none" && (
        <div className="mb-4">
          <Alert tone="red" title="Indexation impossible">
            Aucune clé API d&apos;IA n&apos;est configurée. Le texte des documents est extrait, mais les embeddings ne peuvent pas être générés.{" "}
            <Link href="/app/ai-settings" className="font-semibold underline">
              Configurer
            </Link>
          </Alert>
        </div>
      )}

      <form className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input name="q" defaultValue={q} placeholder="Rechercher un document…" className="pl-9" />
        </div>
        <Select name="category" defaultValue={category} className="sm:w-56">
          <option value="">Toutes les catégories</option>
          {Object.entries(DOC_CATEGORIES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        {manager && (
          <Select name="status" defaultValue={status} className="sm:w-52">
            <option value="">Tous les statuts</option>
            {Object.entries(DOC_STATUSES).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </Select>
        )}
        <button className={buttonClass("secondary")}>Filtrer</button>
      </form>

      <Card className="overflow-hidden">
        {docs.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title={q || status || category ? "Aucun document ne correspond" : "Aucun document"}
            description={manager ? "Importez vos politiques, procédures et chartes pour alimenter l'assistant." : "Aucun document officiel n'est encore disponible."}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/60 text-left text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Document</th>
                  <th className="px-4 py-2.5 font-medium">Catégorie</th>
                  <th className="px-4 py-2.5 font-medium">Statut</th>
                  {manager && <th className="px-4 py-2.5 font-medium">Indexation</th>}
                  <th className="px-4 py-2.5 font-medium">Version</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {docs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/60">
                    <td className="max-w-xs px-4 py-3">
                      {manager ? (
                        <Link href={`/app/knowledge/${doc.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                          {doc.name}
                        </Link>
                      ) : (
                        <span className="font-medium text-slate-900">{doc.name}</span>
                      )}
                      <p className="truncate text-xs text-slate-500">
                        {[doc.dept, ACCESS_SCOPES[doc.accessScope], doc.effectiveDate && `en vigueur le ${new Date(doc.effectiveDate).toLocaleDateString("fr-FR")}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-slate-600">{DOC_CATEGORIES[doc.category]}</td>
                    <td className="px-4 py-3">
                      <Badge tone={DOC_STATUSES[doc.status]?.tone}>{DOC_STATUSES[doc.status]?.label}</Badge>
                    </td>
                    {manager && (
                      <td className="px-4 py-3" title={doc.indexError ?? undefined}>
                        <Badge tone={INDEX_STATUSES[doc.indexStatus]?.tone}>{INDEX_STATUSES[doc.indexStatus]?.label}</Badge>
                        <p className="mt-0.5 text-[11px] text-slate-400">{doc.chunkCount} passages</p>
                      </td>
                    )}
                    <td className="px-4 py-3 text-[13px] text-slate-600">v{doc.version}</td>
                    <td className="px-4 py-3 text-right">
                      {manager ? (
                        <DocActions id={doc.id} status={doc.status} />
                      ) : (
                        <a href={`/api/documents/${doc.id}/download`} className={buttonClass("ghost", "sm")}>
                          <Download className="h-3.5 w-3.5" /> Télécharger
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageContainer>
  );
}
