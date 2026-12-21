import { AutoRefresh } from "@/components/auto-refresh";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { ChevronLeft, Download } from "lucide-react";
import { getDb, schema } from "@/db";
import { PageContainer } from "@/components/app-shell";
import { Alert, Badge, Card, CardHeader, buttonClass } from "@/components/ui";
import { requirePagePermission } from "@/lib/auth";
import { DOC_STATUSES, INDEX_STATUSES } from "@/lib/constants";
import { DocActions } from "../client";
import { DocumentEditForm, NewVersionForm } from "./forms";

export default async function DocumentPage({ params }: PageProps<"/app/knowledge/[id]">) {
  const u = await requirePagePermission("kb.manage");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const doc = await db.query.documents.findFirst({
    where: and(eq(schema.documents.id, id), eq(schema.documents.companyId, u.companyId)),
  });
  if (!doc) notFound();
  const [versions, chunks, departments] = await Promise.all([
    db
      .select({
        version: schema.documentVersions.version,
        fileName: schema.documentVersions.fileName,
        sizeBytes: schema.documentVersions.sizeBytes,
        pageCount: schema.documentVersions.pageCount,
        note: schema.documentVersions.note,
        createdAt: schema.documentVersions.createdAt,
        by: schema.users.name,
      })
      .from(schema.documentVersions)
      .leftJoin(schema.users, eq(schema.users.id, schema.documentVersions.uploadedBy))
      .where(and(eq(schema.documentVersions.documentId, id), eq(schema.documentVersions.companyId, u.companyId)))
      .orderBy(desc(schema.documentVersions.version)),
    db
      .select({ i: schema.documentChunks.chunkIndex, content: schema.documentChunks.content, section: schema.documentChunks.section, page: schema.documentChunks.page })
      .from(schema.documentChunks)
      .where(and(eq(schema.documentChunks.documentId, id), eq(schema.documentChunks.companyId, u.companyId)))
      .orderBy(asc(schema.documentChunks.chunkIndex))
      .limit(30),
    db.select({ id: schema.departments.id, name: schema.departments.name }).from(schema.departments).where(eq(schema.departments.companyId, u.companyId)),
  ]);
  const approver = doc.approvedBy ? await db.query.users.findFirst({ where: eq(schema.users.id, doc.approvedBy) }) : null;

  return (
    <PageContainer>
      <AutoRefresh active={["queued", "processing"].includes(doc.indexStatus)} />
      <Link href="/app/knowledge" className="mb-4 inline-flex items-center gap-1 text-[13px] text-slate-500 hover:text-slate-800">
        <ChevronLeft className="h-4 w-4" /> Knowledge Base
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">{doc.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-slate-500">
            <Badge tone={DOC_STATUSES[doc.status]?.tone}>{DOC_STATUSES[doc.status]?.label}</Badge>
            <Badge tone={INDEX_STATUSES[doc.indexStatus]?.tone}>{INDEX_STATUSES[doc.indexStatus]?.label}</Badge>
            <span>v{doc.version}</span>
            {approver && doc.approvedAt && (
              <span>
                · approuvé par {approver.name} le {new Date(doc.approvedAt).toLocaleDateString("fr-FR")}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <a href={`/api/documents/${doc.id}/download`} className={buttonClass("secondary")}>
            <Download className="h-4 w-4" /> Télécharger
          </a>
          <DocActions id={doc.id} status={doc.status} />
        </div>
      </div>

      {doc.indexStatus === "failed" && doc.indexError && (
        <div className="mb-4">
          <Alert tone="red" title="Échec de l'indexation">
            {doc.indexError}
          </Alert>
        </div>
      )}
      {doc.status !== "approved" && (
        <div className="mb-4">
          <Alert tone="amber">Ce document n&apos;est pas validé : l&apos;assistant ne le considère pas comme une politique officielle.</Alert>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title="Informations" description="Métadonnées et permissions d'accès" />
          <div className="p-5">
            <DocumentEditForm
              doc={{
                id: doc.id,
                name: doc.name,
                category: doc.category,
                description: doc.description,
                effectiveDate: doc.effectiveDate,
                ownerDepartmentId: doc.ownerDepartmentId,
                accessScope: doc.accessScope,
                allowedDepartmentIds: doc.allowedDepartmentIds,
              }}
              departments={departments}
            />
          </div>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader title="Versions" description="Une nouvelle version repasse en attente de validation." />
            <ul className="divide-y divide-slate-100">
              {versions.map((v) => (
                <li key={v.version} className="flex items-start justify-between gap-3 px-5 py-3 text-[13px]">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800">
                      v{v.version} · <span className="font-normal text-slate-600">{v.fileName}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(v.createdAt).toLocaleString("fr-FR")} · {v.by ?? "—"} · {(v.sizeBytes / 1024).toFixed(0)} Ko
                      {v.pageCount ? ` · ${v.pageCount} p.` : ""}
                    </p>
                    {v.note && <p className="mt-0.5 text-xs text-slate-500">{v.note}</p>}
                  </div>
                  <a href={`/api/documents/${doc.id}/download?version=${v.version}`} className="text-slate-400 hover:text-slate-700" aria-label="Télécharger">
                    <Download className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-100 p-5">
              <NewVersionForm id={doc.id} />
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader title={`Passages indexés (${doc.chunkCount})`} description="Découpage utilisé par la recherche sémantique (30 premiers)." />
        {chunks.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-slate-500">Aucun passage.</p>
        ) : (
          <ol className="divide-y divide-slate-100">
            {chunks.map((c) => (
              <li key={c.i} className="px-5 py-3">
                <p className="mb-1 text-xs font-medium text-slate-500">
                  #{c.i + 1}
                  {c.section && ` · ${c.section}`}
                  {c.page && ` · page ${c.page}`}
                </p>
                <p className="line-clamp-4 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">{c.content}</p>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </PageContainer>
  );
}
