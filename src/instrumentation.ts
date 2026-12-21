export async function register() {
  // Background worker (document ingestion, re-indexing, GDPR retention) — Node.js server only, never during build.
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NEXT_PHASE !== "phase-production-build" &&
    process.env.NORIA_WORKER !== "off"
  ) {
    const { startWorker } = await import("./lib/worker");
    startWorker();
  }
}
