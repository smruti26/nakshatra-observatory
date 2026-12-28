import type { Metadata } from "next";
import { pageContext } from "@/lib/server/data";
import type { ProfileInput } from "@/lib/shared/schemas";
import { PageHead, Panel } from "@/components/ui";
import { ProfileForm } from "@/components/forms/profile-form";
export const metadata: Metadata = { title: "Generate Kundli" };
export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string; next?: string }> }) { const q = await searchParams, { profiles, settings } = await pageContext("/generate"), e = profiles.find((p) => p.id === q.edit), next = q.next?.startsWith("/") && !q.next.startsWith("//") ? q.next : `/${settings.display.preferredSystem}`;
  return <><PageHead title={e ? `Edit ${e.name}` : "Generate a Kundli"}>The ascendant moves one degree in about four minutes, so use the most exact birth time you have.</PageHead><div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_18rem]"><Panel><ProfileForm key={e?.id ?? "new"} next={next} initial={e ? { ...(e as unknown as ProfileInput), id: e.id } : {}} /></Panel><aside className="space-y-4 text-sm text-muted"><h2 className="text-ink">What happens to the time</h2><p>The clock time is converted to Universal Time with the historical rules of the birthplace. That includes wartime and summer time.</p><p>If the hospital record used a different offset, enter it under “Corrections and notes”.</p><p>Birth details stay in your account and are never put into web addresses.</p></aside></div></>; }
