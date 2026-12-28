import type { Metadata } from "next";
import Link from "next/link";
import { pageContext } from "@/lib/server/data";
import { vedicChartFor } from "@/lib/server/astro";
import { RASHIS } from "@/lib/core/zodiac";
import { PageHead } from "@/components/ui";
import { ActionButton } from "@/components/ui/client";
import { ProfileList } from "@/components/features/lists";
export const metadata: Metadata = { title: "Birth profiles" };
export default async function Page() { const { profiles, settings: s } = await pageContext("/profiles");
  return <><PageHead title="Birth profiles" actions={<><Link href="/generate" className="btn btn-primary">Add a profile</Link>{profiles.some((p) => p.isSample) ? null : <ActionButton url="/api/profiles/samples" done="Samples added">Add sample profiles</ActionButton>}</>}>Every Kundli in your account. Changing a birth time recalculates everything at once.</PageHead><ProfileList rows={profiles.map((p) => { const c = vedicChartFor(p, s); return { id: p.id, name: p.name, date: p.date, time: p.time, place: p.place, asc: RASHIS[c.asc.sign], moon: RASHIS[c.planets.Moon.sign], isSample: p.isSample, isDefault: p.isDefault, notes: p.notes }; })} /></>; }
