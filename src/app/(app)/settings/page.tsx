import type { Metadata } from "next";
import Link from "next/link";
import { pageContext } from "@/lib/server/data";
import { PageHead, Panel } from "@/components/ui";
import { ActionButton } from "@/components/ui/client";
import { PasswordForm, SettingsForm } from "@/components/features/tools";
export const metadata: Metadata = { title: "Settings" };
export default async function Page() { const { user, settings } = await pageContext("/settings");
  return <><PageHead title="Settings">Calculation choices are shown on every chart and printed in every report.</PageHead><SettingsForm initial={settings} /><div className="mt-10 space-y-7"><Panel title="Account" note={user.isGuest ? "You are using a guest account. It lives only in this browser's session." : (user.email ?? user.name)}>{user.isGuest ? <Link href="/login?mode=register" className="btn btn-primary">Create an account to keep your work</Link> : user.hasPassword ? <PasswordForm /> : <p className="text-sm">You sign in with Google.</p>}</Panel><Panel title="Your data"><div className="flex flex-wrap gap-3"><a className="btn btn-quiet" href="/api/account">Export everything as JSON</a><ActionButton url="/api/account" method="DELETE" to="/" className="btn btn-danger" confirm={{ title: "Delete this account?", text: "All birth profiles, charts, readings and reports are deleted. This cannot be undone.", action: "Delete account" }}>Delete account</ActionButton></div></Panel></div></>; }
