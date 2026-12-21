import { sql } from "drizzle-orm";
import { getDb } from "@/db";

/** Liveness + database check for Docker / load balancers. Exposes no data. */
export async function GET() {
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok" }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ status: "error" }, { status: 503 });
  }
}
