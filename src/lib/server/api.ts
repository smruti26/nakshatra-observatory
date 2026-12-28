import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "./db";
import { rateLimits } from "./schema";
import { getUser, type SessionUser } from "./auth";
import { log } from "./logger";

export class ApiError extends Error { constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); } }
/** Fixed-window limiter kept in PostgreSQL so it holds across serverless instances. */
export async function rateLimit(key: string, max: number, windowSec: number) {
  const db = await getDb(), now = new Date(), reset = new Date(now.getTime() + windowSec * 1000);
  const [r] = await db.insert(rateLimits).values({ key, count: 1, resetAt: reset }).onConflictDoUpdate({ target: rateLimits.key, set: { count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`, resetAt: sql`case when ${rateLimits.resetAt} < now() then excluded.reset_at else ${rateLimits.resetAt} end` } }).returning();
  if (Math.random() < 0.01) await db.delete(rateLimits).where(sql`${rateLimits.resetAt} < now() - interval '1 day'`);
  if (r.count > max) { const wait = Math.max(1, Math.ceil((r.resetAt.getTime() - now.getTime()) / 1000)); throw new ApiError(429, `Too many requests. Try again in ${wait < 90 ? `${wait} seconds` : `${Math.ceil(wait / 60)} minutes`}.`); }
}
export const clientIp = (req: NextRequest) => (process.env.VERCEL ? req.headers.get("x-real-ip") : null) ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

function sameOrigin(req: NextRequest) { const o = req.headers.get("origin"); if (!o) return req.headers.get("sec-fetch-site") !== "cross-site"; try { return new URL(o).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); } catch { return false; } }

interface Opts<B extends z.ZodType> { auth?: boolean; body?: B; limit?: [name: string, max: number, windowSec: number] }
type Ctx = { params: Promise<Record<string, string>> };
/** Wraps a route handler with origin checks, rate limiting, authentication, validation and uniform errors. */
export function route<B extends z.ZodType = z.ZodUndefined>(opts: Opts<B>, fn: (a: { req: NextRequest; user: SessionUser; body: z.infer<B>; params: Record<string, string> }) => Promise<unknown>) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      if (req.method !== "GET" && !sameOrigin(req)) throw new ApiError(403, "This request came from another site and was blocked.");
      const user = await getUser();
      if (opts.auth !== false && !user) throw new ApiError(401, "Sign in to continue.");
      const [name, max, win] = opts.limit ?? ["api", 240, 60];
      await rateLimit(`${name}:${opts.auth === false ? clientIp(req) : user!.id}`, max, win);
      let body: unknown;
      if (opts.body) {
        const text = await req.text(); if (text.length > 100_000) throw new ApiError(413, "The request is too large.");
        let json: unknown; try { json = JSON.parse(text || "{}"); } catch { throw new ApiError(400, "The request was not valid JSON."); }
        const r = opts.body.safeParse(json);
        if (!r.success) { const f: Record<string, string> = {}; for (const i of r.error.issues) f[i.path.join(".") || "form"] ??= i.message; throw new ApiError(422, Object.values(f)[0] ?? "Check the form.", f); }
        body = r.data;
      }
      const out = await fn({ req, user: user as SessionUser, body: body as z.infer<B>, params: (await ctx?.params) ?? {} });
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message, fields: e.fields }, { status: e.status });
      log.error("api", e, { path: req.nextUrl.pathname, method: req.method });
      return NextResponse.json({ error: "Something went wrong on the server. Try again; if it continues, check the server log." }, { status: 500 });
    }
  };
}
export const uuidParam = (v: string | undefined) => { const r = z.uuid().safeParse(v); if (!r.success) throw new ApiError(404, "Not found."); return r.data; };
