import { afterAll, beforeAll, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "@/lib/server/schema";
/** Production uses the `pg` driver. This runs the real migration and queries through it, over the PostgreSQL wire protocol. */
let server: PGLiteSocketServer, db: PGlite, pool: Pool;
beforeAll(async () => { db = await PGlite.create(); server = new PGLiteSocketServer({ db, port: 54329, host: "127.0.0.1" }); await server.start(); pool = new Pool({ connectionString: "postgres://postgres:postgres@127.0.0.1:54329/postgres?sslmode=disable", max: 1 }); });
afterAll(async () => { await pool.end(); await server.stop(); await db.close(); });
it("migrates twice safely and round-trips rows through pg", async () => { const d = drizzle(pool, { schema }); await migrate(d, { migrationsFolder: "drizzle" }); await migrate(d, { migrationsFolder: "drizzle" }); const [u] = await d.insert(schema.users).values({ name: "Wire", email: "w@example.com" }).returning(); expect(u.createdAt).toBeInstanceOf(Date); expect(await d.select().from(schema.users)).toHaveLength(1); await expect(d.insert(schema.users).values({ name: "Dup", email: "w@example.com" })).rejects.toThrow(); });
