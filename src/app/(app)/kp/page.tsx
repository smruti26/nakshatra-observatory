import type { Metadata } from "next";
import { chartContext } from "@/lib/server/data";
import { kpFor, nowJd, recordCalculation } from "@/lib/server/astro";
import { AYANAMSAS } from "@/lib/core/ayanamsa";
import { dms } from "@/lib/core/angles";
import { GRAHAS } from "@/lib/core/nakshatra";
import { SIGNS } from "@/lib/core/zodiac";
import { Notice, PageHead, Panel, Table, Tag, toneFor } from "@/components/ui";
import { Tabs } from "@/components/ui/client";
import { KpChartView } from "@/components/charts/kp-chart";
import { DashaExplorer } from "@/components/features/dasha";
import { Reading } from "@/components/features/reading";
import { CuspTable, Horary, JudgementView, RulingList, SaveChart } from "@/components/features/tools";
export const metadata: Metadata = { title: "KP astrology" };
export default async function Page() {
  const { active: p, settings: s, user } = await chartContext("/kp"), now = nowJd(), k = kpFor(p, s, now), c = k.chart; await recordCalculation(user.id, p, "kp", s);
  return <><PageHead title="KP astrology" actions={<SaveChart profileId={p.id} system="kp" name={`${p.name}, KP chart`} config={s.kp} />}>{p.name}, by Krishnamurti Paddhati. {AYANAMSAS.find((a) => a.id === s.kp.ayanamsa)!.name} ayanamsa {dms(c.ayanamsaValue)}, Placidus cusps, {s.kp.node} node. No Parashari rule is used on this page.</PageHead>{c.houseWarning ? <div className="mb-6"><Notice tone="care">{c.houseWarning} KP judgement is unreliable at this latitude.</Notice></div> : null}
    <Tabs tabs={[
      { label: "Chart", content: <div className="space-y-7"><Panel><KpChartView chart={c} name={p.name} /></Panel><Panel title="House cusps"><CuspTable chart={c} /></Panel></div> },
      { label: "Planets", content: <Panel title="Planets and their lords" note="The houses a planet signifies, in order of strength from A to D"><Table caption="KP planets" head={["Planet", "Position", "Sign lord", "Star lord", "Sub lord", "Sub-sub", "House", "A", "B", "C", "D"]} rows={GRAHAS.map((g) => { const x = c.planets[g]; return [`${g}${x.retrograde && g !== "Rahu" && g !== "Ketu" ? " r" : ""}`, `${SIGNS[x.sign]} ${dms(x.degree)}`, x.signLord, x.starLord, <strong key="s">{x.subLord}</strong>, x.subSubLord, x.house, x.levels.A.join(", "), x.levels.B.join(", "), x.levels.C.join(", ") || "–", x.levels.D.join(", ") || "–"]; })} /><p className="mt-3 text-sm text-muted">Rahu and Ketu also act for planets within 3°20′ of them and for the lord of their sign.</p></Panel> },
      { label: "Significators", content: <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_19rem]"><Panel title="Significators of each house"><Table caption="House significators" head={["House", "A: star of occupants", "B: occupants", "C: star of owner", "D: owner"]} rows={c.cusps.map((x) => [x.house, ...(["A", "B", "C", "D"] as const).map((l) => x.significators[l].join(", ") || "–")])} /></Panel><Panel title="Ruling planets now" note={`Taken at ${s.place.name}`}><RulingList rp={k.rp} /></Panel></div> },
      { label: "Events", content: <Panel title="House-based event analysis" note="The sub lord of the main cusp decides promise. Significators and dasha lords decide timing."><div className="divide-y divide-rule border-y border-rule">{k.events.map((e) => <details key={e.event.id} className="py-3"><summary className="flex list-none flex-wrap items-center gap-x-4 gap-y-1"><span className="w-44 font-semibold">{e.event.name}</span><Tag tone={toneFor(e.verdict)}>{e.verdict}</Tag><span className="text-sm text-muted">Cusp {e.event.cusp}, sub lord {e.subLord}, houses {e.event.favour.join(", ")}</span></summary><div className="mt-4 pb-3"><JudgementView j={e} windows={e.windows} zone={p.timezone} /></div></details>)}</div></Panel> },
      { label: "Horary", content: <Horary place={s.place} /> },
      { label: "Dasha", content: <Panel title="Dasha, Bhukti and Antara" note="From the Moon by the KP ayanamsa, so dates differ a little from the Vedic page"><DashaExplorer periods={k.dashas} now={now} birth={c.jd} zone={p.timezone} /></Panel> },
      { label: "Interpretation", content: <Panel><Reading list={k.interpretations} system="kp" profileId={p.id} /></Panel> },
    ]} /></>;
}
