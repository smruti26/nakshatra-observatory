import type { Metadata } from "next";
import { chartContext } from "@/lib/server/data";
import { nowJd, vedicFor } from "@/lib/server/astro";
import { readDashaLord } from "@/lib/engines/vedic/interpret";
import { GRAHAS, NAKSHATRAS } from "@/lib/core/nakshatra";
import { formatInZone } from "@/lib/core/time";
import { ordinal, RASHIS } from "@/lib/core/zodiac";
import { PageHead, Panel, Table, Tag, toneFor } from "@/components/ui";
import { DashaExplorer } from "@/components/features/dasha";
import { span } from "@/lib/shared/format";
export const metadata: Metadata = { title: "Dasha analysis" };
const LV = ["Mahadasha", "Antardasha", "Pratyantardasha", "Sookshma", "Prana"];
export default async function Page() { const { active: p, settings: s } = await chartContext("/dasha"), now = nowJd(), v = vedicFor(p, s, now), c = v.chart, m = c.planets.Moon, readings = Object.fromEntries(GRAHAS.map((g) => [g, readDashaLord(c, v.bala, g)]));
  return <><PageHead title="Dasha analysis">Vimshottari periods for {p.name}, from the Moon at {m.degree.toFixed(2)}° {RASHIS[m.sign]} in {NAKSHATRAS[m.nakshatra]}. The year is {s.vedic.dashaYear} days, which you can change in Settings.</PageHead><div className="space-y-7"><Panel title="Timeline"><DashaExplorer periods={v.dashas} now={now} birth={c.jd} zone={p.timezone} readings={readings} /></Panel>
    <Panel title="Running now"><Table caption="Running periods at five levels" head={["Level", "Lord", "Ends", "Time left", "Quality", "Brings forward"]} rows={v.running.map((r, i) => [LV[i], <strong key="l">{r.lord}</strong>, formatInZone(r.end, p.timezone, i > 2 ? "d LLL yyyy, HH:mm" : "d LLL yyyy"), span(r.end - now), <Tag key="t" tone={toneFor(readings[r.lord].tone)}>{readings[r.lord].tone}</Tag>, readings[r.lord].themes.slice(0, 2).join("; ")])} /></Panel>
    <Panel title="Dasha and transit together" note="A period lord delivers more readily when its own transit is supported"><Table caption="Dasha lords in transit" head={["Lord", "Natal place", "Now transiting", "From natal Moon", "Bindus there", "Reading"]} rows={v.running.slice(0, 3).map((r) => { const t = v.transits.find((x) => x.planet === r.lord)!, n = c.planets[r.lord]; return [r.lord, `${RASHIS[n.sign]}, ${ordinal(n.house)}`, `${RASHIS[t.sign]}, ${ordinal(t.fromLagna)}`, ordinal(t.fromMoon), t.bindus ?? "–", t.favourable ? "Transit supports the period" : t.vedhaBy ? `Support obstructed by ${t.vedhaBy}` : (t.bindus ?? 0) >= 5 ? "Neutral place, helped by high bindus" : "Transit adds little support now"]; })} /></Panel>
    <Panel title="Important life periods" note="Each Mahadasha graded by the condition of its lord in this chart"><ol className="divide-y divide-rule">{v.life.map((l) => <li key={l.lord} className="grid gap-x-6 gap-y-1 py-4 md:grid-cols-[12rem_minmax(0,1fr)]"><div><h3>{l.lord}{l.current ? " (now)" : ""}</h3><p className="num text-sm text-muted">{formatInZone(Math.max(l.start, c.jd), p.timezone, "LLL yyyy")} to {formatInZone(l.end, p.timezone, "LLL yyyy")}</p><Tag tone={toneFor(l.reading.tone)}>{l.reading.tone}</Tag></div><p className="max-w-[72ch] text-sm">{l.reading.text}</p></li>)}</ol></Panel></div></>; }
