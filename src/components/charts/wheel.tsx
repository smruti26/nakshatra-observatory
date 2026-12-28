"use client";
import { useRef, useState, type ReactNode } from "react";
import { dms, signOf } from "@/lib/core/angles";
import { wheelScene } from "@/lib/charts/scene";
import type { WesternChart } from "@/lib/engines/western";
import { ordinal, SIGNS } from "@/lib/core/zodiac";
import { Facts } from "@/components/ui";
import { Check } from "@/components/ui/client";
import { ChartFrame } from "./tools";
import { Glyph, SceneSvg } from "./scene-svg";

export function WheelChart({ chart: c, name, outer, aside }: { chart: WesternChart; name: string; outer?: { id: string; lon: number }[]; aside?: ReactNode }) {
  const [sel, setSel] = useState<string | null>(null), [deg, setDeg] = useState(true), [minor, setMinor] = useState(false), svg = useRef<SVGSVGElement>(null), id = sel?.startsWith("planet:") ? sel.slice(7) : null, p = id ? c.planets.find((x) => x.id === id) : null, h = sel?.startsWith("house:") ? Number(sel.slice(6)) : null;
  const shown = c.planets.filter((x) => x.id !== "South Node" && x.id !== "Fortune"), aspects = c.aspects.filter((a) => minor || (a.name !== "Quincunx" && ![a.a, a.b].some((n) => ["Ascendant", "Midheaven", "North Node"].includes(n)))), scene = wheelScene({ title: name, asc: c.asc, mc: c.mc, cusps: c.cusps, bodies: shown, aspects, outer, degrees: deg, focus: id });
  const names = Object.fromEntries([...shown.map((x) => [`planet:${x.id}`, `${x.id} in ${SIGNS[x.sign]}, house ${x.house}`]), ...c.cusps.map((k, i) => [`house:${i + 1}`, `House ${i + 1}, cusp in ${SIGNS[signOf(k)]}`])]);
  return <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]"><div><ChartFrame name={name} svg={svg}><SceneSvg ref={svg} scene={scene} selected={sel} onSelect={(k) => setSel(k === sel ? null : k)} names={names} className="block w-full" /></ChartFrame><div className="mt-2 flex flex-wrap gap-x-4"><Check label="Degrees" checked={deg} onChange={setDeg} /><Check label="Angles, node and quincunx aspects" checked={minor} onChange={setMinor} /></div><p className="mt-1 text-sm text-muted">Green lines are trines and sextiles, red lines squares and oppositions, gold lines conjunctions.</p></div>
    <div aria-live="polite" className="min-w-0">{p ? <div><div className="mb-3 flex items-center gap-3"><Glyph id={p.id} size={30} className="text-gold" /><h3 className="text-xl">{p.id}</h3></div><Facts items={[["Position", `${SIGNS[p.sign]} ${dms(p.degree)}`], ["House", ordinal(p.house)], ["Dignity", p.dignity], ["Motion", p.retrograde ? "Retrograde" : "Direct"], ["Declination", `${p.declination.toFixed(2)}°`]]} /><h4 className="mt-5 mb-2">Aspects</h4><ul className="space-y-1 text-sm">{c.aspects.filter((a) => a.a === p.id || a.b === p.id).map((a) => <li key={a.a + a.b + a.name}>{a.name} {a.a === p.id ? a.b : a.a}, orb {a.orb.toFixed(1)}°{a.applying === null ? "" : a.applying ? ", applying" : ", separating"}</li>)}</ul></div>
      : h ? <div><h3 className="text-xl">House {h}</h3><div className="mt-3"><Facts items={[["Cusp", `${SIGNS[signOf(c.cusps[h - 1])]} ${dms(c.cusps[h - 1] % 30)}`], ["Planets", c.planets.slice(0, 10).filter((x) => x.house === h).map((x) => x.id).join(", ") || "None"]]} /></div></div>
        : (aside ?? <div><h3 className="text-xl">Select a planet or house</h3><p className="mt-2 text-sm text-muted">Selecting a planet keeps only its own aspect lines.</p></div>)}</div></div>;
}
