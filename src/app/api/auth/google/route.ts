import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { rateLimit, clientIp } from "@/lib/server/api";

/** Optional Google sign-in: authorization code flow with PKCE and a state check. Active only when both variables are set. */
export async function GET(req: NextRequest) {
  const id = process.env.GOOGLE_CLIENT_ID, base = process.env.APP_URL ?? req.nextUrl.origin;
  if (!id || !process.env.GOOGLE_CLIENT_SECRET) return NextResponse.redirect(new URL("/login?error=google-off", base));
  try { await rateLimit(`google:${clientIp(req)}`, 30, 900); } catch { return NextResponse.redirect(new URL("/login?error=google-failed", base)); }
  const state = randomBytes(24).toString("base64url"), verifier = randomBytes(48).toString("base64url");
  (await cookies()).set("nk_oauth", `${state}.${verifier}`, { httpOnly: true, sameSite: "lax", secure: base.startsWith("https"), path: "/api/auth/google", maxAge: 600 });
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({ client_id: id, redirect_uri: `${base}/api/auth/google/callback`, response_type: "code", scope: "openid email profile", state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", prompt: "select_account" }).toString();
  return NextResponse.redirect(u);
}
