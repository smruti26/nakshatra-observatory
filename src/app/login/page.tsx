import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/server/auth";
import { LoginForm } from "@/components/features/tools";
export const metadata: Metadata = { title: "Sign in" };
const ERR: Record<string, string> = { "google-off": "Google sign-in is not configured on this server.", "google-failed": "Google sign-in did not finish. Try again.", "google-email": "Google did not share a verified email address.", "google-exists": "This email already has a password account. Sign in with the password." };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; error?: string }> }) { const q = await searchParams, u = await getUser(), next = q.next?.startsWith("/") && !q.next.startsWith("//") && !q.next.includes("\\") ? q.next : "/dashboard"; if (u && !u.isGuest) redirect(next);
  return <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"><div className="mx-auto w-full max-w-md px-5 py-12"><Link href="/" className="font-display text-lg font-semibold">Nakshatra <span className="text-gold">Observatory</span></Link><div className="mt-10"><LoginForm mode={q.mode === "register" ? "register" : "login"} next={next} google={!!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET} error={q.error ? ERR[q.error] : undefined} guest={!!u?.isGuest} /></div></div>
    <div className="hidden flex-col justify-end bg-night p-14 text-on-night lg:flex"><svg viewBox="0 0 400 400" aria-hidden className="mx-auto mb-auto w-full max-w-lg" fill="none" stroke="var(--gilt)" strokeWidth={0.8}><path d="M2 2h396v396H2zM2 2l396 396M398 2L2 398M200 2l198 198-198 198L2 200z" /><path d="M-4 -4h408v408H-4z" strokeOpacity={0.4} /></svg><p className="mt-10 max-w-md text-lg">Birth details are private to your account. They are never placed in web addresses or sent to other services.</p></div></main>; }
