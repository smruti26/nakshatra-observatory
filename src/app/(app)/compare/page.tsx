import type { Metadata } from "next";
import Link from "next/link";
import { chartContext } from "@/lib/server/data";
import { kpFor, nowJd, vedicFor, westernFor } from "@/lib/server/astro";
import { TOPIC_LABEL, TOPICS } from "@/lib/core/reasoning";
import { RASHIS, SIGNS } from "@/lib/core/zodiac";
import { Meter, Notice, PageHead, Panel, Table, Tag, toneFor } from "@/components/ui";
export const metadata: Metadata = { title: "Compare systems" };
export default async function Page() {
  const { active: p, settings: s } = await chartContext("/compare"), now = nowJd(), v = vedicFor(p, s, now), k = kpFor(p, s, now), w = westernFor(p, s, now), sets = [["Vedic", v.interpretations, "/vedic"], ["KP", k.interpretations, "/kp"], ["Western", w.interpretations, "/western"]] as const;
  return <><PageHead title="Compare systems">The same birth, read three times by separate engines. Each keeps its own zodiac, houses and rules, and nothing is averaged between them.</PageHead><div className="mb-7"><Notice>Scores are not comparable across columns. Each system weighs different things, so compare the reasoning and not the numbers.</Notice></div>
    <Panel title="Where the Sun, Moon and ascendant fall" className="mb-7"><Table caption="Positions by system" head={["", "Vedic (sidereal, whole sign)", "KP (sidereal, Placidus)", "Western (tropical)"]} rows={[["Ascendant", RASHIS[v.chart.asc.sign], RASHIS[k.chart.cusps[0].sign], SIGNS[Math.floor(w.chart.asc / 30)]], ...(["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"] as const).map((g) => { const x = w.chart.planets.find((q) => q.id === g)!; return [g, `${RASHIS[v.chart.planets[g].sign]}, house ${v.chart.planets[g].house}`, `${RASHIS[k.chart.planets[g].sign]}, house ${k.chart.planets[g].house}`, `${SIGNS[x.sign]}, house ${x.house}`]; })]} /></Panel>
    <div className="space-y-7">{TOPICS.map((t) => { const xs = sets.map(([n, l, h]) => ({ n, h, i: l.find((x) => x.topic === t)! })), agree = new Set(xs.map((x) => x.i.tone)).size === 1; return <section key={t} className="border-t border-rule-strong pt-4"><div className="flex items-center gap-3"><h2>{TOPIC_LABEL[t]}</h2><span className="text-sm text-muted">{agree ? "The three systems lean the same way" : "The systems differ here"}</span></div><div className="mt-3 grid gap-6 lg:grid-cols-3">{xs.map((x) => <div key={x.n}><div className="mb-1 flex items-center gap-2"><Link href={x.h} className="font-semibold underline-offset-4 hover:underline">{x.n}</Link><Tag tone={toneFor(x.i.tone)}>{x.i.tone}</Tag></div><Meter value={x.i.score} tone={toneFor(x.i.tone)} label={`${x.n} ${TOPIC_LABEL[t]}`} /><p className="mt-2 text-sm">{x.i.summary}</p></div>)}</div></section>; })}</div></>;
}
