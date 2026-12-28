import type { Metadata } from "next";
import { listSaved, pageContext } from "@/lib/server/data";
import { PageHead, Panel, Table } from "@/components/ui";
import { SavedList } from "@/components/features/lists";
export const metadata: Metadata = { title: "Saved charts" };
export default async function Page() { const { user } = await pageContext("/saved"), { charts, notes, history } = await listSaved(user.id), day = (d: Date) => d.toISOString().slice(0, 10);
  return <><PageHead title="Saved charts and readings">Charts keep a note of the settings they were made with.</PageHead><div className="space-y-7"><SavedList rows={[...charts.map(({ chart: c, profile }) => ({ id: c.id, kind: "chart" as const, profileId: c.profileId, name: c.name, profile, system: c.system, when: day(c.createdAt), detail: Object.entries(c.config).map(([k, v]) => `${k}: ${v}`).join("\n") })), ...notes.map(({ note: n, profile }) => ({ id: n.id, kind: "reading" as const, profileId: n.profileId, name: n.title, profile, system: n.system, when: day(n.createdAt), detail: n.body }))]} />
    <Panel title="Calculation history" note="Each distinct calculation, with the engine version that produced it"><Table caption="Calculation history" head={["Last run", "Profile", "System", "Engine", "Input fingerprint"]} rows={history.map(({ calc: h, profile }) => [h.createdAt.toISOString().slice(0, 16).replace("T", " "), profile, h.kind, h.engineVersion, h.inputHash.slice(0, 12)])} /></Panel></div></>; }
