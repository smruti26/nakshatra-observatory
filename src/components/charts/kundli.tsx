"use client";
import { useMemo, useRef, useState } from "react";
import { dms } from "@/lib/core/angles";
import { NAKSHATRAS, type Graha } from "@/lib/core/nakshatra";
import { listAnd, ordinal, RASHIS, SIGNS } from "@/lib/core/zodiac";
import { cellFor, EAST, kundliScene, NORTH, SOUTH, type KundliStyle } from "@/lib/charts/scene";
import { GRAHA_THEME, HOUSE_NAME, HOUSE_THEME, SANSKRIT, SIGN_LORD, type Varga } from "@/lib/engines/vedic/constants";
import type { VedicChart } from "@/lib/engines/vedic/chart";
import { VARGAS } from "@/lib/engines/vedic/vargas";
import { Facts, Tag, toneFor } from "@/components/ui";
import { Check, Segmented } from "@/components/ui/client";
import { ChartFrame } from "./tools";
import { Glyph, SceneSvg } from "./scene-svg";

const STYLES: { value: KundliStyle; label: string }[] = [{ value: "north", label: "North" }, { value: "south", label: "South" }, { value: "east", label: "East" }];
interface Props { chart: VedicChart; sav?: number[]; initialStyle: KundliStyle; varga?: Varga; pickVarga?: boolean; details?: boolean; name: string }
export function KundliChart({ chart: c, sav, initialStyle, varga = 1, pickVarga = false, details = true, name }: Props) {
  const [style, setStyle] = useState(initialStyle), [d, setD] = useState<Varga>(varga), [deg, setDeg] = useState(true), [signs, setSigns] = useState(true), [lords, setLords] = useState(false), [asp, setAsp] = useState(true), [sel, setSel] = useState<string | null>(null), svg = useRef<SVGSVGElement>(null);
  const P = Object.values(c.planets), lagna = c.asc.vargas[d], houseIn = (g: Graha) => ((c.planets[g].vargas[d] - lagna + 12) % 12) + 1, signAt = (h: number) => (lagna + h - 1) % 12, info = VARGAS.find((v) => v.d === d)!;
  const planet = sel?.startsWith("planet:") ? c.planets[sel.slice(7) as Graha] : null, house = sel?.startsWith("house:") ? Number(sel.slice(6)) : null, inHouse = (h: number) => P.filter((p) => houseIn(p.id) === h).map((p) => p.id);
  const aspected = planet && asp && d === 1 ? planet.aspectsHouses : [];
  const scene = useMemo(() => {
    const s = kundliScene({ style, lagna, title: `D${d} ${info.name}`, degrees: deg && d === 1, signs, lords: lords ? ["", ...Array.from({ length: 12 }, (_, i) => SIGN_LORD[(lagna + i) % 12])] : undefined, highlight: { houses: aspected }, bodies: P.map((p) => ({ id: p.id, sign: p.vargas[d], degree: p.degree, retrograde: p.retrograde })) });
    if (planet && aspected.length) { const cells = style === "north" ? NORTH : style === "south" ? SOUTH : EAST, from = cells[cellFor(style, lagna, planet.sign)].c; for (const h of aspected) s.shapes.push({ t: "line", a: from, b: cells[cellFor(style, lagna, signAt(h))].c, role: "good", w: 1.4, dash: true }); }
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [style, d, deg, signs, lords, asp, sel, c]);
  const names = Object.fromEntries([...Array.from({ length: 12 }, (_, i) => [`house:${i + 1}`, `House ${i + 1}, ${RASHIS[signAt(i + 1)]}, ${inHouse(i + 1).length ? `with ${listAnd(inHouse(i + 1))}` : "empty"}`]), ...P.map((p) => [`planet:${p.id}`, `${p.id} in ${RASHIS[p.vargas[d]]}, house ${houseIn(p.id)}`])]);
  const chart = <ChartFrame name={`${name} D${d}`} svg={svg} tools={<><Segmented label="Chart style" value={style} onChange={setStyle} options={STYLES} />{pickVarga ? <select aria-label="Divisional chart" className="control !w-auto !min-h-9 text-sm" value={d} onChange={(e) => { setD(Number(e.target.value) as Varga); setSel(null); }}>{VARGAS.map((v) => <option key={v.d} value={v.d}>D{v.d} {v.name}</option>)}</select> : null}</>}><SceneSvg ref={svg} scene={scene} selected={sel} onSelect={(k) => setSel(k === sel ? null : k)} names={names} className="block w-full" /></ChartFrame>;
  const toggles = <div className="mt-3 flex flex-wrap gap-x-4">{d === 1 ? <Check label="Degrees" checked={deg} onChange={setDeg} /> : null}<Check label={style === "north" ? "Sign numbers" : "Sign symbols"} checked={signs} onChange={setSigns} /><Check label="House lords" checked={lords} onChange={setLords} />{d === 1 ? <Check label="Aspects of selection" checked={asp} onChange={setAsp} /> : null}</div>;
  if (!details) return <div>{chart}</div>;
  return <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]"><div>{chart}{toggles}</div><div aria-live="polite" className="min-w-0">
    {planet ? <div><div className="mb-3 flex items-center gap-3"><Glyph id={planet.id} size={30} className="text-gold" /><h3 className="text-xl">{planet.id} <span className="font-normal text-muted">{SANSKRIT[planet.id]}</span></h3></div><p className="mb-4 text-sm text-muted">Signifies {GRAHA_THEME[planet.id]}.</p>
      <Facts items={[["Position", <>{RASHIS[planet.sign]} {dms(planet.degree)}</>], ["House", `${ordinal(planet.house)}, ${HOUSE_THEME[planet.house]}`], ["Nakshatra", `${NAKSHATRAS[planet.nakshatra]}, pada ${planet.pada} (lord ${planet.nakLord})`], ["Dignity", <Tag key="d" tone={["exalted", "own", "moolatrikona", "great friend", "friend"].includes(planet.dignity) ? "good" : ["debilitated", "enemy", "great enemy"].includes(planet.dignity) ? "care" : "plain"}>{planet.dignity}</Tag>], ["Navamsa", `${RASHIS[planet.vargas[9]]}, ${planet.navamsaDignity}${planet.vargottama ? ", vargottama" : ""}`],
        ["Motion", `${planet.retrograde ? "Retrograde" : "Direct"}, ${planet.speed.toFixed(3)}° a day`], ["Combust", planet.combust ? `Yes, ${planet.sunDistance.toFixed(1)}° from the Sun` : "No"], ["Rules", planet.owns.length ? `Houses ${planet.owns.join(" and ")}` : "No sign"], ["Aspects", `Houses ${planet.aspectsHouses.join(", ")}`], ["Aspected by", planet.aspectedBy.join(", ") || "None"], ["With", planet.conjunct.join(", ") || "Alone"], ["Nature here", <Tag key="n" tone={toneFor(planet.functional)}>{planet.functional}</Tag>], ["Avasthas", `${planet.avasthas.baladi}; ${planet.avasthas.jagradadi}; ${planet.avasthas.deeptadi}`]]} /><p className="mt-3 text-sm text-muted">{planet.functionalReason}</p>{d !== 1 ? <p className="mt-3 text-sm">In D{d}: {RASHIS[planet.vargas[d]]}, house {houseIn(planet.id)}.</p> : null}</div>
      : house ? <div><div className="mb-3 flex items-center gap-3"><Glyph set="sign" id={signAt(house)} size={30} className="text-gold" /><h3 className="text-xl">House {house} <span className="font-normal text-muted">{HOUSE_NAME[house]} bhava</span></h3></div><p className="mb-4 text-sm text-muted">Concerns {HOUSE_THEME[house]}.</p>
        <Facts items={[["Sign", `${RASHIS[signAt(house)]} (${SIGNS[signAt(house)]})`], ["Lord", `${SIGN_LORD[signAt(house)]}, placed in house ${houseIn(SIGN_LORD[signAt(house)])}`], ["Occupants", inHouse(house).join(", ") || "None"], ...(d === 1 ? [["Aspected by", P.filter((p) => p.aspectsHouses.includes(house)).map((p) => p.id).join(", ") || "None"] as [string, string]] : []), ...(d === 1 && sav ? [["Ashtakavarga", `${sav[signAt(house)]} bindus (average 28)`] as [string, string]] : [])]} /></div>
        : <div><h3 className="text-xl">D{d} {info.name}</h3><p className="mt-1 text-muted">{info.area}</p><p className="mt-3 text-sm">{info.method}</p><p className="mt-5 text-sm text-muted">Select a house or a planet in the chart to see its details. {d === 1 ? "Selecting a planet marks the houses it aspects." : ""}</p></div>}
  </div></div>;
}
