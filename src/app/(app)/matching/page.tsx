import type { Metadata } from "next";
import { pageContext } from "@/lib/server/data";
import { Empty, PageHead } from "@/components/ui";
import { Matching } from "@/components/features/tools";
export const metadata: Metadata = { title: "Kundli matching" };
export default async function Page() { const { profiles } = await pageContext("/matching"); return <><PageHead title="Kundli matching">Ashtakoota (Guna Milan) with Manglik analysis and a wider look at both charts. The score starts a conversation and does not decide a marriage.</PageHead>{profiles.length < 2 ? <Empty title="Two profiles are needed" href="/generate" action="Add a profile">Add the birth details of both people to compare them.</Empty> : <Matching profiles={profiles.map((p) => ({ id: p.id, name: p.name }))} />}</>; }
