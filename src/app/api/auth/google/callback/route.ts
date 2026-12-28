import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { createSession, getUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { users } from "@/lib/server/schema";
import { log } from "@/lib/server/logger";

export async function GET(req: NextRequest) {
  const base = process.env.APP_URL ?? req.nextUrl.origin, back = (e: string) => NextResponse.redirect(new URL(`/login?error=${e}`, base));
  try {
    const jar = await cookies(), [state, verifier] = (jar.get("nk_oauth")?.value ?? "").split("."), code = req.nextUrl.searchParams.get("code");
    jar.delete({ name: "nk_oauth", path: "/api/auth/google" });
    if (!code || !state || !verifier || state !== req.nextUrl.searchParams.get("state")) return back("google-failed");
    const t = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: `${base}/api/auth/google/callback`, grant_type: "authorization_code", code_verifier: verifier }), signal: AbortSignal.timeout(10_000) });
    if (!t.ok) throw new Error(`Google token endpoint answered ${t.status}`);
    const { access_token } = (await t.json()) as { access_token: string };
    const r = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${access_token}` }, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) throw new Error(`Google userinfo endpoint answered ${r.status}`);
    const g = (await r.json()) as { sub: string; email?: string; email_verified?: boolean; name?: string };
    if (!g.email || !g.email_verified) return back("google-email");
    const db = await getDb(), email = g.email.toLowerCase(); let [u] = await db.select().from(users).where(eq(users.googleId, g.sub));
    if (!u) {
      // Emails of password accounts are not verified, so they are never linked automatically: that would allow account pre-hijacking.
      const [same] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)); if (same) return back("google-exists");
      const me = await getUser(), row = { email, name: g.name ?? email, googleId: g.sub, isGuest: false };
      [u] = me?.isGuest ? await db.update(users).set(row).where(eq(users.id, me.id)).returning() : await db.insert(users).values(row).returning();
    }
    await createSession(u.id);
    return NextResponse.redirect(new URL("/dashboard", base));
  } catch (e) { log.error("google-callback", e); return back("google-failed"); }
}
