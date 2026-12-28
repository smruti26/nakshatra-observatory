import type { Metadata } from "next";
import Link from "next/link";
import { chartContext } from "@/lib/server/data";
import { nowJd, vedicFor } from "@/lib/server/astro";
import { sadeSati, upcomingEvents } from "@/lib/engines/vedic/transits";
import { formatInZone } from "@/lib/core/time";
import { NAKSHATRAS } from "@/lib/core/nakshatra";
import { ordinal, RASHIS } from "@/lib/core/zodiac";
import { PageHead, Panel, Table, Tag } from "@/components/ui";
import { Glyph } from "@/components/charts/scene-svg";
export const metadata: Metadata = { title: "Planetary transits" };
export default async function Page() { const { active: p, settings: s } = await chartContext("/transits"), now = nowJd(), v = vedicFor(p, s, now), z = s.place.timezone, d = (j: number) => formatInZone(j, z, "d LLL yyyy"), ev = upcomingEvents(now, 365, s.vedic), ss = sadeSati(v.chart.planets.Moon.sign, v.chart.jd, 90, s.vedic), cur = ss.find((x) => now >= x.start && now < x.end), next = ss.find((x) => x.start > now), st = ev.filter((e) => e.kind === "station"), ing = ev.filter((e) => e.kind === "ingress");
  return <><PageHead title="Planetary transits">Gochara for {p.name}, counted from the natal Moon in {RASHIS[v.chart.planets.Moon.sign]}. For tropical transits, open <Link className="link" href="/western?tab=transits">Western astrology</Link>.</PageHead><div className="space-y-7">
    <Panel title="Now" note={`${formatInZone(now, z, "d LLLL yyyy, HH:mm")} in ${s.place.name}. Vedha means another planet blocks a good transit.`}><Table caption="Current transits" head={["Planet", "Position", "Nakshatra", "From Moon", "From lagna", "Bindus", "Result"]} rows={v.transits.map((t) => [<span key="p" className="flex items-center gap-2"><Glyph id={t.planet} size={17} className="text-gold" />{t.planet}{t.retrograde ? " r" : ""}</span>, `${RASHIS[t.sign]} ${t.degree.toFixed(1)}°`, `${NAKSHATRAS[t.nakshatra]} ${t.pada}`, ordinal(t.fromMoon), ordinal(t.fromLagna), t.bindus ?? "–", <span key="r"><Tag tone={t.favourable ? "good" : t.vedhaBy ? "mixed" : "plain"}>{t.favourable ? "helpful" : t.vedhaBy ? "obstructed" : "testing"}</Tag> <span className="text-muted">{t.text}</span></span>])} /></Panel>
    <Panel title="Sade Sati" note="Saturn over the 12th, 1st and 2nd signs from the natal Moon">{<p className="mb-4">{cur ? <>Running now: <strong>{cur.phase.toLowerCase()} phase</strong> until {d(cur.end)}.</> : <>Not running now.{next ? ` The next phase begins ${d(next.start)}.` : ""}</>} It asks for patience and structure and is not a forecast of misfortune.</p>}<Table caption="Sade Sati phases" head={["Phase", "Starts", "Ends"]} rows={ss.map((x) => [<span key="p" className={x === cur ? "font-semibold" : ""}>{x.phase}{x === cur ? " (now)" : ""}</span>, d(x.start), d(x.end)])} /></Panel>
    <div className="grid gap-7 lg:grid-cols-2"><Panel title="Sign changes in the next year"><Table caption="Ingresses" head={["Date", "Event"]} rows={ing.map((e) => [d(e.jd), e.text])} /></Panel><Panel title="Retrograde and direct stations"><Table caption="Stations" head={["Date", "Event"]} rows={st.map((e) => [d(e.jd), e.text])} /></Panel></div></div></>; }
