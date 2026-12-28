import type { Metadata } from "next";
import { chartContext } from "@/lib/server/data";
import { vedicFor } from "@/lib/server/astro";
import { VARGAS } from "@/lib/engines/vedic/vargas";
import { RASHIS } from "@/lib/core/zodiac";
import { SIGN_ABBR } from "@/lib/charts/scene";
import { PageHead, Panel, Table } from "@/components/ui";
import { Tabs } from "@/components/ui/client";
import { KundliChart } from "@/components/charts/kundli";
export const metadata: Metadata = { title: "Divisional charts" };
export default async function Page() { const { active: p, settings: s } = await chartContext("/divisional"), c = vedicFor(p, s).chart, st = s.display.chartStyle, P = Object.values(c.planets);
  return <><PageHead title="Divisional charts">The sixteen vargas of Parashara for {p.name}. A fine division needs an exact birth time: D60 changes ascendant about every two minutes.</PageHead><Tabs tabs={[
    { label: "Compare two", content: <div className="grid gap-7 xl:grid-cols-2"><Panel title="First chart"><KundliChart chart={c} initialStyle={st} varga={1} pickVarga details={false} name={p.name} /></Panel><Panel title="Second chart"><KundliChart chart={c} initialStyle={st} varga={9} pickVarga details={false} name={p.name} /></Panel><Panel title="D1 against D9" className="xl:col-span-2" note="A planet in the same sign in both is vargottama and gains strength"><Table caption="D1 and D9 comparison" head={["Planet", "D1", "Dignity", "D9", "Dignity", "Reading"]} rows={P.map((x) => { const strong = (d: string) => ["exalted", "own", "moolatrikona", "great friend"].includes(d); return [x.id, RASHIS[x.sign], x.dignity, RASHIS[x.vargas[9]], x.navamsaDignity, x.vargottama ? "Vargottama: promise and delivery agree" : strong(x.navamsaDignity) && !strong(x.dignity) ? "Grows stronger with maturity" : !strong(x.navamsaDignity) && strong(x.dignity) ? "Promises more than it easily delivers" : "Consistent"]; })} /></Panel></div> },
    { label: "All sixteen", content: <div className="grid gap-7 md:grid-cols-2 xl:grid-cols-3">{VARGAS.map((v) => <Panel key={v.d} title={`D${v.d} ${v.name}`} note={v.area}><KundliChart chart={c} initialStyle={st} varga={v.d} details={false} name={p.name} /><p className="mt-3 text-xs text-muted">{v.method}</p></Panel>)}</div> },
    { label: "Table", content: <Panel title="Sign in every varga"><Table caption="Signs in all vargas" head={["Chart", "Asc", ...P.map((x) => x.id)]} rows={VARGAS.map((v) => [`D${v.d} ${v.name}`, SIGN_ABBR[c.asc.vargas[v.d]], ...P.map((x) => SIGN_ABBR[x.vargas[v.d]])])} /></Panel> } ]} /></>; }
