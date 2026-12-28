import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { and, eq, gt, lt } from "drizzle-orm";
import { getDb } from "./db";
import { sessions, users } from "./schema";

export const SESSION_COOKIE = "nk_session";
const DAYS = 30, N = 1 << 15;
const kdf = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(pw.normalize("NFKC"), salt, 64, { N, r: 8, p: 1, maxmem: 128 * N * 8 * 2 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(pw: string) { const salt = randomBytes(16); return `scrypt$${N}$${salt.toString("base64url")}$${(await kdf(pw, salt)).toString("base64url")}`; }
export async function verifyPassword(pw: string, stored: string | null) {
  // An unknown account still costs one hash, so timing does not reveal which emails exist.
  const [, , salt, key] = (stored ?? `scrypt$${N}$${"A".repeat(22)}$${"A".repeat(86)}`).split("$");
  const a = await kdf(pw, Buffer.from(salt, "base64url")), b = Buffer.from(key, "base64url");
  return a.length === b.length && timingSafeEqual(a, b) && stored !== null;
}
const digest = (t: string) => createHash("sha256").update(t).digest("hex");
export interface SessionUser { id: string; email: string | null; name: string; isGuest: boolean; hasPassword: boolean }

export async function createSession(userId: string) {
  const db = await getDb(), token = randomBytes(32).toString("base64url"), expiresAt = new Date(Date.now() + DAYS * 86400000);
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ id: digest(token), userId, expiresAt });
  const h = await headers(), secure = (h.get("x-forwarded-proto") ?? "http").split(",")[0] === "https";
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path: "/", expires: expiresAt });
}
export async function destroySession() { const c = await cookies(), t = c.get(SESSION_COOKIE)?.value; if (t) await (await getDb()).delete(sessions).where(eq(sessions.id, digest(t))); c.delete(SESSION_COOKIE); }
export async function destroyOtherSessions(userId: string) { await (await getDb()).delete(sessions).where(eq(sessions.userId, userId)); await createSession(userId); }

/** Deduplicated within one request. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const t = (await cookies()).get(SESSION_COOKIE)?.value; if (!t) return null;
  const [r] = await (await getDb()).select({ id: users.id, email: users.email, name: users.name, isGuest: users.isGuest, pw: users.passwordHash }).from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(and(eq(sessions.id, digest(t)), gt(sessions.expiresAt, new Date()))).limit(1);
  return r ? { id: r.id, email: r.email, name: r.name, isGuest: r.isGuest, hasPassword: !!r.pw } : null;
});
