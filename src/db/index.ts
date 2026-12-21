import "server-only";
import path from "node:path";
import fs from "node:fs";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import * as schema from "./schema";

/**
 * Database access.
 * - Production: set DATABASE_URL to a PostgreSQL server with the pgvector extension available.
 * - Local development without DATABASE_URL: an embedded PostgreSQL (PGlite + pgvector) stored in ./.data/pglite.
 * Migrations from ./drizzle are applied automatically on first use.
 */

export type DB = NodePgDatabase<typeof schema>;

type Holder = { db?: DB; ready?: Promise<DB> };
const g = globalThis as unknown as { __noriaDb?: Holder };
const holder: Holder = (g.__noriaDb ??= {});

const migrationsFolder = path.join(/*turbopackIgnore: true*/ process.cwd(), "drizzle");

async function init(): Promise<DB> {
  let db: DB;
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
    db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder });
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { vector } = await import("@electric-sql/pglite-pgvector");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const dataDir = process.env.PGLITE_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), ".data", "pglite");
    fs.mkdirSync(dataDir, { recursive: true });
    const client = new PGlite(dataDir, { extensions: { vector } });
    const pdb = drizzle(client, { schema });
    await migrate(pdb, { migrationsFolder });
    db = pdb as unknown as DB;
  }
  await seedSuperAdmin(db);
  return db;
}

async function seedSuperAdmin(db: DB) {
  const email = process.env.SUPERADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.SUPERADMIN_PASSWORD;
  if (!email || !password) return;
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (existing) return;
  await db.insert(schema.users).values({
    email,
    name: "NORIA Super Admin",
    passwordHash: await bcrypt.hash(password, 12),
    platformRole: "superadmin",
    companyId: null,
  });
}

export async function getDb(): Promise<DB> {
  if (holder.db) return holder.db;
  holder.ready ??= init().then((db) => (holder.db = db)).catch((e) => {
    holder.ready = undefined;
    throw e;
  });
  return holder.ready;
}

export { schema };
