import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) { console.log("DATABASE_URL is not set: nothing to migrate. The local PGlite database migrates itself when the app starts."); return; }
  const pool = new Pool({ connectionString: url, max: 1 });
  try { await migrate(drizzle(pool), { migrationsFolder: "drizzle" }); console.log("Migrations applied."); } finally { await pool.end(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
