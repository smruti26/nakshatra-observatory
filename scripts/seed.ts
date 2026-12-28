import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { randomBytes, scryptSync } from "node:crypto";
import { profiles, users } from "../src/lib/server/schema";
import { SAMPLE_PROFILES } from "../src/lib/shared/samples";
/** Adds a demo account with the fictional sample profiles. Usage: DATABASE_URL=... npm run db:seed -- demo@example.com "a long password" */
async function main() {
  const [email, password] = process.argv.slice(2), url = process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL. Locally, “Explore as a guest” already creates sample profiles.");
  if (!email || !password || password.length < 10) throw new Error('Usage: npm run db:seed -- you@example.com "password of 10 or more characters"');
  const pool = new Pool({ connectionString: url, max: 1 }), db = drizzle(pool), salt = randomBytes(16), N = 1 << 15;
  const passwordHash = `scrypt$${N}$${salt.toString("base64url")}$${scryptSync(password.normalize("NFKC"), salt, 64, { N, r: 8, p: 1, maxmem: 256 * N * 8 }).toString("base64url")}`;
  const [u] = await db.insert(users).values({ email: email.toLowerCase(), name: "Demo", passwordHash }).returning();
  await db.insert(profiles).values(SAMPLE_PROFILES.map((p) => ({ ...p, userId: u.id, isSample: true })));
  console.log(`Created ${u.email} with ${SAMPLE_PROFILES.length} sample profiles.`); await pool.end();
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
