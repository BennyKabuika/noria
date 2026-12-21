// Removes runtime data that Next's file tracer copies into the standalone output
// (local dev database, uploaded documents, env files). A build must never contain customer data or secrets.
import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), ".next", "standalone");
if (fs.existsSync(out)) {
  for (const entry of [".data", "storage", ".env", ".env.local", ".env.production", ".env.production.local"]) {
    const p = path.join(out, entry);
    if (fs.existsSync(p)) {
      fs.rmSync(p, { recursive: true, force: true });
      console.log(`[clean-standalone] removed ${entry}`);
    }
  }
}
