import "server-only";
import path from "node:path";
import { drizzle as pgDrizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const g = globalThis as unknown as { __db?: Promise<Db> };

/**
 * DATABASE_URL set: a normal PostgreSQL server (Neon, Supabase, RDS, local).
 * Not set, outside Vercel: PGlite, a real PostgreSQL compiled to WebAssembly, stored in ./.data. No installation needed.
 */
async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: process.env.VERCEL ? 3 : 10, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
    pool.on("error", (e) => console.error(JSON.stringify({ level: "error", at: "pg.pool", message: e.message })));
    return pgDrizzle(pool, { schema }) as unknown as Db;
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set. Add a PostgreSQL connection string to the Vercel project's environment variables.");
  const [{ PGlite }, { drizzle }, { migrate }, fs] = await Promise.all([import("@electric-sql/pglite"), import("drizzle-orm/pglite"), import("drizzle-orm/pglite/migrator"), import("node:fs/promises")]);
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  if (dir !== "memory") await fs.mkdir(dir, { recursive: true });
  const db = drizzle(dir === "memory" ? new PGlite() : new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db as unknown as Db;
}
export function getDb(): Promise<Db> { return (g.__db ??= connect().catch((e) => { g.__db = undefined; throw e; })); }
