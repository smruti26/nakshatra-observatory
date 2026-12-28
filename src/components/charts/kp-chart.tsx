"use client";
import { useRef, useState } from "react";
import type { KpChart } from "@/lib/engines/kp";
import { dms } from "@/lib/core/angles";
import { NAKSHATRAS, type Graha } from "@/lib/core/nakshatra";
import { SIGNS } from "@/lib/core/zodiac";
import { kundliScene, SIGN_ABBR, wheelScene } from "@/lib/charts/scene";
import { Facts } from "@/components/ui";
import { Segmented } from "@/components/ui/client";
import { ChartFrame } from "./tools";
import { Glyph, SceneSvg } from "./scene-svg";
/** KP view: planets are placed by Placidus cusp, not by whole sign, so a planet can sit in a different house than in the Vedic chart. */
export function KpChartView({ chart: c, name }: { chart: KpChart; name: string }) {
  const [v, setV] = useState<"wheel" | "diamond">("wheel"), [sel, setSel] = useState<string | null>(null), svg = useRef<SVGSVGElement>(null), P = Object.values(c.planets), p = sel?.startsWith("planet:") ? c.planets[sel.slice(7) as Graha] : null, cu = sel?.startsWith("house:") ? c.cusps[Number(sel.slice(6)) - 1] : null;
  const scene = v === "wheel" ? wheelScene({ title: `${name}, KP`, asc: c.cusps[0].lon, mc: c.cusps[9].lon, cusps: c.cusps.map((x) => x.lon), bodies: P.map((x) => ({ id: x.id, lon: x.lon, retrograde: x.retrograde })), aspects: [], degrees: true })
    : kundliScene({ title: "KP", style: "north", lagna: 0, degrees: true, signs: true, labels: c.cusps.map((x) => `${SIGN_ABBR[x.sign]} ${Math.floor(x.degree)}°`), bodies: P.map((x) => ({ id: x.id, sign: x.house - 1, degree: x.degree, retrograde: x.retrograde })) });
  const names = Object.fromEntries([...P.map((x) => [`planet:${x.id}`, `${x.id}, cusp house ${x.house}, sub lord ${x.subLord}`]), ...c.cusps.map((x) => [`house:${x.house}`, `Cusp ${x.house}, sub lord ${x.subLord}`])]);
  return <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]"><ChartFrame name={`${name} KP`} svg={svg} tools={<Segmented label="KP chart view" value={v} onChange={setV} options={[{ value: "wheel", label: "Cusp wheel" }, { value: "diamond", label: "House diagram" }]} />}><SceneSvg ref={svg} scene={scene} selected={sel} names={names} onSelect={(k) => setSel(k === sel ? null : k)} className="block w-full" /></ChartFrame>
    <div aria-live="polite">{p ? <div><div className="mb-3 flex items-center gap-3"><Glyph id={p.id} size={30} className="text-gold" /><h3 className="text-xl">{p.id}</h3></div><Facts items={[["Position", `${SIGNS[p.sign]} ${dms(p.degree)}`], ["Nakshatra", NAKSHATRAS[p.nakshatra]], ["House by cusp", p.house], ["Sign lord", p.signLord], ["Star lord", p.starLord], ["Sub lord", p.subLord], ["Sub-sub lord", p.subSubLord], ["Level A", `House ${p.levels.A.join(", ")} (star lord's house)`], ["Level B", `House ${p.levels.B.join(", ")} (own house)`], ["Level C", p.levels.C.length ? `Houses ${p.levels.C.join(", ")} (owned by star lord)` : "None"], ["Level D", p.levels.D.length ? `Houses ${p.levels.D.join(", ")} (owned by itself)` : "None"]]} /></div>
      : cu ? <div><h3 className="mb-3 text-xl">Cusp {cu.house}</h3><Facts items={[["Position", `${SIGNS[cu.sign]} ${dms(cu.degree)}`], ["Nakshatra", NAKSHATRAS[cu.nakshatra]], ["Sign lord", cu.signLord], ["Star lord", cu.starLord], ["Sub lord", cu.subLord], ["Sub-sub lord", cu.subSubLord], ["Occupants", cu.occupants.join(", ") || "None"], ["In star of occupants", cu.significators.A.join(", ") || "None"], ["In star of owner", cu.significators.C.join(", ") || "None"], ["Owner", cu.significators.D.join(", ")]]} /></div>
        : <div><h3 className="text-xl">Cusps, not signs</h3><p className="mt-2 text-sm text-muted">Houses run from one Placidus cusp to the next, so they are unequal. Select a planet or a cusp to see its star, sub and sub-sub lords.</p></div>}</div></div>;
}
