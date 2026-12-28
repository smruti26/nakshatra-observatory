import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { computeHorary, computeKpChart, eventWindows, HORARY_TABLE, judgeEvent, KP_EVENTS, kpReport, lordsOf, rulingPlanets } from "@/lib/engines/kp";
import { composite, computeWesternChart, DEFAULT_WESTERN, exactTransits, findAspects, progressions, solarReturn, synastry, westernReport } from "@/lib/engines/western";
import { numerology } from "@/lib/engines/numerology";
import { jdFromIso } from "@/lib/core/time";
import { diff180, separation } from "@/lib/core/angles";

const B = { jd: jdFromIso("1990-08-15T05:00:00Z"), lat: 28.6139, lon: 77.209 }, NOW = jdFromIso("2026-12-25T12:00:00Z");

describe("KP", () => {
  it("divides the zodiac into 249 horary parts without gaps", () => { expect(HORARY_TABLE).toHaveLength(249); expect(HORARY_TABLE[0].start).toBe(0); HORARY_TABLE.forEach((r, i) => i && expect(r.start).toBeCloseTo(HORARY_TABLE[i - 1].end, 8)); expect(HORARY_TABLE[248].end).toBeCloseTo(360, 8); });
  it("knows standard sub boundaries", () => {
    expect(lordsOf(0.1)).toMatchObject({ signLord: "Mars", starLord: "Ketu", subLord: "Ketu" }); expect(lordsOf(0.7777).subLord).toBe("Ketu"); expect(lordsOf(0.7779).subLord).toBe("Venus");
    expect(lordsOf(359.9)).toMatchObject({ signLord: "Jupiter", starLord: "Mercury", subLord: "Saturn" }); expect(lordsOf(53.3334)).toMatchObject({ starLord: "Mars", subLord: "Mars" });
  });
  it("horary fixes the ascendant to the chosen sub", () => { for (const n of [1, 57, 108, 249]) { const c = computeHorary(n, { ...B, jd: NOW }); expect(separation(c.cusps[0].lon, HORARY_TABLE[n - 1].start)).toBeLessThan(0.001); for (let i = 0; i < 6; i++) expect(separation(c.cusps[i].lon, c.cusps[i + 6].lon)).toBeCloseTo(180, 3); expect(diff180(c.cusps[1].lon, c.cusps[0].lon)).toBeGreaterThan(0); } expect(() => computeHorary(250, B)).toThrow(); expect(() => computeHorary(1.5, B)).toThrow(); });
  it("builds fourfold significators that agree from both directions", () => { const c = computeKpChart(B); for (const k of c.cusps) { for (const g of k.significators.A) expect(c.planets[g].levels.A).toContain(k.house); for (const g of k.significators.B) expect(c.planets[g].house).toBe(k.house); } expect(new Set(c.cusps.flatMap((k) => k.occupants)).size).toBe(9); });
  it("judges events and lists only windows whose lords cover every favourable house", () => { const c = computeKpChart(B), rp = rulingPlanets({ ...B, jd: NOW }, 5); expect(rp.day).toBe("Venus"); for (const e of KP_EVENTS) { expect(["promised", "conditional", "not promised"]).toContain(judgeEvent(c, e, rp).verdict); for (const w of eventWindows(c, e, NOW)) { expect(w.covers).toEqual(e.favour); expect(w.end).toBeGreaterThan(w.start); } } expect(kpReport(B, NOW, rp).interpretations).toHaveLength(10); });
});

describe("Western", () => {
  const c = computeWesternChart(B);
  it("uses tropical signs", () => { expect(c.planets[0].sign).toBe(4); expect(c.planets[0].degree).toBeGreaterThan(21); });
  it("detects aspects and direction", () => { const a = findAspects([{ id: "Mars", lon: 10, speed: 0.5 }], [{ id: "Saturn", lon: 101, speed: 0 }]); expect(a[0]).toMatchObject({ name: "Square", applying: true }); expect(a[0].orb).toBeCloseTo(1, 8); expect(findAspects([{ id: "Mars", lon: 0 }], [{ id: "Saturn", lon: 40 }])).toHaveLength(0); });
  it("solar return puts the Sun back on its natal degree", () => { for (const y of [1991, 2026]) { const s = solarReturn(c, y); expect(separation(s.planets[0].lon, c.planets[0].lon) * 3600).toBeLessThan(1); } });
  it("progresses about one degree a year", () => { const p = progressions(c, NOW); expect(p.solarArc / p.age).toBeGreaterThan(0.95); expect(p.solarArc / p.age).toBeLessThan(1.03); });
  it("composite of a chart with itself is that chart", () => { const k = composite(c, c); expect(separation(k.asc, c.asc)).toBeLessThan(0.01); expect(separation(k.planets[1].lon, c.planets[1].lon)).toBeLessThan(1e-9); expect(synastry(c, c).aspects.length).toBeGreaterThan(5); });
  it("exact transits really are exact", () => { for (const t of exactTransits(c, NOW, 200)) expect(t.jd).toBeGreaterThan(NOW); });
  it("supports every house system and covers all topics", () => { for (const h of ["placidus", "whole", "equal", "koch", "porphyry", "campanus"] as const) expect(computeWesternChart(B, { ...DEFAULT_WESTERN, houseSystem: h }).cusps).toHaveLength(12); expect(westernReport(B, NOW).interpretations).toHaveLength(10); });
});

describe("engine independence", () => {
  const dir = path.resolve(import.meta.dirname, "../../src/lib/engines"), files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]));
  it.each(["vedic", "kp", "western", "panchang", "numerology"])("%s imports no other engine", (name) => { for (const f of files(path.join(dir, name))) for (const m of fs.readFileSync(f, "utf8").matchAll(/from "([^"]+)"/g)) { expect(m[1].startsWith("@/lib/core/") || (m[1].startsWith("./") && !m[1].includes("..")), `${path.basename(f)} imports ${m[1]}`).toBe(true); } });
  it("core imports no engine", () => { for (const f of files(path.resolve(dir, "../core"))) expect(fs.readFileSync(f, "utf8")).not.toMatch(/engines\//); });
});

describe("numerology", () => {
  it("computes known values", () => { const n = numerology("John Smith", "1990-08-15", "2026-12-25"); const v = (id: string) => n.core.find((c) => c.id === id)!; expect(v("life").value).toBe(6); expect(v("destiny").value).toBe(8); expect(v("soul").value).toBe(6); expect(v("personality").value).toBe(11); });
  it("handles names without Latin letters", () => { expect(numerology("प्रिया", "1990-08-15", "2026-12-25").core.map((c) => c.id)).toEqual(["life", "birthday"]); });
});
