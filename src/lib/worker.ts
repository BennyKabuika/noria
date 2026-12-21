import "server-only";
import { claimJob, completeJob, failJob, registerWaker, requeueStaleJobs } from "./jobs";
import { indexDocument, ingestVersion } from "./indexing";
import { purgeExpiredData } from "./privacy";

/**
 * In-process background worker. Started once per server by src/instrumentation.ts
 * (disable with NORIA_WORKER=off to run it in a dedicated container instead).
 */
const g = globalThis as unknown as { __noriaWorkerStarted?: boolean };

const IDLE_MS = 3000;
const MAINTENANCE_MS = 6 * 3600_000;

export function startWorker() {
  if (g.__noriaWorkerStarted) return;
  g.__noriaWorkerStarted = true;

  let wake: (() => void) | null = null;
  registerWaker(() => wake?.());
  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      const t = setTimeout(resolve, ms);
      wake = () => {
        clearTimeout(t);
        resolve();
      };
    });

  let lastMaintenance = 0;

  const loop = async () => {
    for (;;) {
      try {
        if (Date.now() - lastMaintenance > MAINTENANCE_MS) {
          lastMaintenance = Date.now();
          await requeueStaleJobs();
          await purgeExpiredData();
        }
        const job = await claimJob();
        if (!job) {
          await sleep(IDLE_MS);
          continue;
        }
        try {
          await run(job.type, job.company_id, job.payload);
          await completeJob(job.id);
        } catch (e) {
          console.error(`[worker] job ${job.type} failed`, e);
          await failJob(job.id, job.attempts, job.max_attempts, (e as Error).message ?? String(e));
        }
      } catch (e) {
        // Database not ready yet, etc.: back off and retry.
        console.error("[worker] loop error", e);
        await sleep(10_000);
      }
    }
  };
  setTimeout(() => void loop(), 2000);
  console.log("[worker] NORIA background worker started");
}

async function run(type: string, companyId: string | null, payload: Record<string, unknown>) {
  const documentId = String(payload.documentId ?? "");
  switch (type) {
    case "document.ingest":
      if (!companyId) throw new Error("companyId manquant");
      return ingestVersion(companyId, documentId, String(payload.versionId ?? ""));
    case "document.reindex":
      if (!companyId) throw new Error("companyId manquant");
      return indexDocument(companyId, documentId);
    case "retention.purge":
      return purgeExpiredData();
    default:
      throw new Error(`Type de tâche inconnu : ${type}`);
  }
}
