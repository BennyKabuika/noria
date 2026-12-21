import "server-only";
import { and, eq, lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

export type JobType = "document.ingest" | "document.reindex" | "retention.purge";

/** Adds a job to the PostgreSQL-backed queue. Processed by the worker (src/lib/worker.ts). */
export async function enqueue(type: JobType, companyId: string | null, payload: Record<string, unknown> = {}) {
  const db = await getDb();
  const [job] = await db.insert(schema.jobs).values({ type, companyId, payload }).returning({ id: schema.jobs.id });
  wakeWorker();
  return job.id;
}

/** Atomically claims the next runnable job (safe with several workers thanks to SKIP LOCKED). */
export async function claimJob() {
  const db = await getDb();
  const res = await db.execute(sql`
    UPDATE jobs SET status = 'running', locked_at = now(), attempts = attempts + 1, updated_at = now()
    WHERE id = (
      SELECT id FROM jobs
      WHERE status = 'queued' AND run_after <= now()
      ORDER BY created_at
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING id, company_id, type, payload, attempts, max_attempts`);
  const row = res.rows[0] as
    | { id: string; company_id: string | null; type: JobType; payload: Record<string, unknown>; attempts: number; max_attempts: number }
    | undefined;
  return row ?? null;
}

export async function completeJob(id: string) {
  const db = await getDb();
  await db.update(schema.jobs).set({ status: "done", lockedAt: null, updatedAt: new Date() }).where(eq(schema.jobs.id, id));
}

export async function failJob(id: string, attempts: number, maxAttempts: number, error: string) {
  const db = await getDb();
  const retry = attempts < maxAttempts;
  await db
    .update(schema.jobs)
    .set({
      status: retry ? "queued" : "failed",
      lastError: error.slice(0, 2000),
      lockedAt: null,
      // Exponential backoff: 30s, 2min, 8min…
      runAfter: new Date(Date.now() + 30_000 * 4 ** (attempts - 1)),
      updatedAt: new Date(),
    })
    .where(eq(schema.jobs.id, id));
  return retry;
}

/** Jobs left "running" by a crashed process are put back in the queue. */
export async function requeueStaleJobs() {
  const db = await getDb();
  await db
    .update(schema.jobs)
    .set({ status: "queued", lockedAt: null })
    .where(and(eq(schema.jobs.status, "running"), lt(schema.jobs.lockedAt, new Date(Date.now() - 15 * 60_000))));
  // Keep the table small: finished jobs older than 7 days are removed.
  await db.execute(sql`DELETE FROM jobs WHERE status = 'done' AND updated_at < now() - interval '7 days'`);
}

type Waker = { wake?: () => void };
const g = globalThis as unknown as { __noriaWorker?: Waker };

export function wakeWorker() {
  g.__noriaWorker?.wake?.();
}

export function registerWaker(fn: () => void) {
  g.__noriaWorker = { wake: fn };
}
