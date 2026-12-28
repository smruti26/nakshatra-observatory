import { describe, expect, it } from "vitest";
import cross from "../fixtures/jyotish_crosscheck.json";
import { computeVedicChart, DEFAULT_VEDIC, functionalNature } from "@/lib/engines/vedic/chart";
import { VARGAS, vargaSign } from "@/lib/engines/vedic/vargas";
import { ashtakavarga, BAV_TOTALS } from "@/lib/engines/vedic/ashtakavarga";
import { drishtiValue, shadbala } from "@/lib/engines/vedic/shadbala";
import { detectYogas } from "@/lib/engines/vedic/yogas";
import { jaimini, rashiDrishti } from "@/lib/engines/vedic/jaimini";
import { ashtakoota, manglik, matchCharts } from "@/lib/engines/vedic/matching";
import { vedicReport } from "@/lib/engines/vedic";
import { sadeSati, upcomingEvents } from "@/lib/engines/vedic/transits";
import { mahadashas, NAK_SPAN, runningPeriods, subPeriods, type Graha } from "@/lib/core/nakshatra";
import { jdFromIso, resolveMoment, isoFromJd } from "@/lib/core/time";
import { TOPICS } from "@/lib/core/reasoning";

const SEVEN: Graha[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const DELHI = { lat: 28.6139, lon: 77.209 };
const at = (date: string, time: string) => ({ jd: resolveMoment({ date, time, timezone: "Asia/Kolkata", utcOffsetMinutes: 330 }).jd, ...DELHI });
type X = { date: string; time: string; lon: number[]; vargas: Record<string, number[]>; bav: Record<string, number[]>; sthana: number[]; drik: number[] };
const X = cross as unknown as X[];
const charts = X.map((x) => computeVedicChart(at(x.date, x.time)));
const NOW = jdFromIso("2026-12-25T12:00:00Z");

describe("cross-check against an independent Jyotish library", () => {
  it("ascendant and planets agree within 60 arcseconds", () => X.forEach((x, i) => { expect(Math.abs(charts[i].asc.lon - x.lon[0]) * 3600).toBeLessThan(5); SEVEN.forEach((g, k) => expect(Math.abs(charts[i].planets[g].lon - x.lon[k + 1]) * 3600, g).toBeLessThan(60)); }));
  it("every divisional chart except Hora agrees sign for sign", () => { for (const x of X) for (const v of VARGAS) if (v.d !== 2) x.lon.forEach((l, i) => expect(vargaSign(l, v.d), `D${v.d} of ${l}`).toBe(x.vargas[v.d][i])); });
  it("Ashtakavarga agrees for the five planets whose tables do not vary between texts", () => X.forEach((x, i) => { const a = ashtakavarga(charts[i]); for (const [g, row] of Object.entries(x.bav)) expect(a.bav[g], `${x.date} ${g}`).toEqual(row); }));
  it("Sthana Bala agrees, apart from the 15-point moolatrikona degree rule, and Drik Bala agrees", () => X.forEach((x, i) => shadbala(charts[i]).forEach((b, k) => {
    const d = Math.abs(b.sthana - x.sthana[k]); expect(Math.min(d, Math.abs(d - 15)), `${x.date} ${b.planet}`).toBeLessThan(0.1);
    expect(Math.abs(b.drik - x.drik[k]), `${x.date} ${b.planet} drik`).toBeLessThan(7); })));
});

describe("divisional charts by hand", () => {
  it("follows Parashara's Hora, Trimsamsa and Navamsa rules", () => {
    expect(vargaSign(10, 2)).toBe(4); expect(vargaSign(20, 2)).toBe(3); expect(vargaSign(40, 2)).toBe(3); expect(vargaSign(50, 2)).toBe(4);
    expect([4, 9, 17, 24, 29].map((d) => vargaSign(d, 30))).toEqual([0, 10, 8, 2, 6]);
    expect([4, 11, 19, 24, 29].map((d) => vargaSign(30 + d, 30))).toEqual([1, 5, 11, 9, 7]);
    expect([0, 30, 60, 90].map((l) => vargaSign(l + 0.01, 9))).toEqual([0, 9, 6, 3]);
    for (const v of VARGAS) for (let l = 0; l < 360; l += 0.37) { const s = vargaSign(l, v.d); expect(s >= 0 && s < 12).toBe(true); }
  });
});

describe("strengths", () => {
  it("bindu totals match the classical constants and sum to 337", () => { for (const c of charts) { const a = ashtakavarga(c); for (const g of SEVEN) expect(a.bav[g].reduce((s, n) => s + n, 0), g).toBe(BAV_TOTALS[g]); expect(a.sav.reduce((s, n) => s + n, 0)).toBe(337); } });
  it("Parashari aspect values peak where they should", () => { expect(drishtiValue("Sun", 0, 180)).toBe(60); expect(drishtiValue("Saturn", 0, 60)).toBe(60); expect(drishtiValue("Mars", 0, 90)).toBe(60); expect(drishtiValue("Jupiter", 0, 120)).toBe(60); expect(drishtiValue("Sun", 0, 20)).toBe(0); });
  it("directional and positional parts stay in range, and exactly one planet rules each day, month and year", () => { for (const c of charts) { const b = shadbala(c); for (const r of b) { expect(r.dig).toBeGreaterThanOrEqual(0); expect(r.dig).toBeLessThanOrEqual(60); expect(r.detail.uccha).toBeLessThanOrEqual(60); } for (const [k, n] of [["vara", 45], ["masa", 30], ["abda", 15], ["hora", 60]] as [string, number][]) expect(b.reduce((s, r) => s + r.detail[k], 0)).toBe(n); } });
  it("weekday lord follows sunrise", () => { const b = shadbala(computeVedicChart(at("2026-12-25", "10:00"))); expect(b.find((r) => r.detail.vara)!.planet).toBe("Venus"); const e = shadbala(computeVedicChart(at("2026-12-25", "05:00"))); expect(e.find((r) => r.detail.vara)!.planet).toBe("Jupiter"); });
});

describe("functional nature", () => {
  it("identifies the standard yogakarakas", () => { const yk = (l: number) => SEVEN.filter((g) => functionalNature(g, l).nature === "yogakaraka"); expect(yk(1)).toEqual(["Saturn"]); expect(yk(6)).toEqual(["Saturn"]); expect(yk(3)).toEqual(["Mars"]); expect(yk(4)).toEqual(["Mars"]); expect(yk(9)).toEqual(["Venus"]); expect(yk(10)).toEqual(["Venus"]); expect(yk(0)).toEqual([]); });
});

describe("Vimshottari dasha", () => {
  it("spans 120 years with exact nesting to Prana level", () => {
    const m = mahadashas(100, 2450000, 365.25); expect((m[8].end - m[0].start) / 365.25).toBeCloseTo(120, 8);
    let p = m[2]; for (let i = 0; i < 4; i++) { const s = subPeriods(p); expect(s[0].lord).toBe(p.lord); expect(s[0].start).toBe(p.start); expect(s[8].end).toBe(p.end); p = s[4]; } expect(p.level).toBe(5);
  });
  it("gives the full first period at the start of a nakshatra and half at its middle", () => { expect((mahadashas(NAK_SPAN * 3 + 1e-9, 0, 365.25)[0].end) / 365.25).toBeCloseTo(10, 6); expect(mahadashas(NAK_SPAN * 3.5, 0, 365.25)[0].end / 365.25).toBeCloseTo(5, 6); });
  it("finds five running levels", () => { const r = runningPeriods(mahadashas(100, 2450000, 365.25), 2451000); expect(r.map((x) => x.level)).toEqual([1, 2, 3, 4, 5]); });
});

describe("Jaimini", () => {
  it("sign aspects are mutual and three each", () => { for (let s = 0; s < 12; s++) { const a = rashiDrishti(s); expect(a).toHaveLength(3); for (const t of a) expect(rashiDrishti(t)).toContain(s); } expect(rashiDrishti(0).sort((a, b) => a - b)).toEqual([4, 7, 10]); });
  it("orders karakas by degree and never puts an arudha in the 1st or 7th from its house", () => { for (const c of charts) { const j = jaimini(c); for (let i = 1; i < 7; i++) expect(j.karakas[i - 1].degree).toBeGreaterThanOrEqual(j.karakas[i].degree); for (const a of j.arudhas) expect([0, 6]).not.toContain((a.sign - c.signOfHouse[a.house] + 12) % 12); for (const p of j.charaDasha) { expect(p.years).toBeGreaterThanOrEqual(1); expect(p.years).toBeLessThanOrEqual(12); expect(p.sub[11].sign).toBe(p.sign); } } });
});

describe("yogas", () => {
  it("never reports a yoga without conditions, a grade and context", () => { for (const c of charts) for (const y of detectYogas(c, shadbala(c))) { expect(y.conditions.some((k) => k.met), y.name).toBe(true); expect(y.strength).toBeGreaterThan(0); expect(y.strength).toBeLessThan(100); expect(y.context.length).toBeGreaterThan(0); expect(y.interpretation.length).toBeGreaterThan(20); } });
  it("detects Gaja Kesari only when Jupiter is in an angle from the Moon", () => { for (const c of charts) { const k = ((c.planets.Jupiter.sign - c.planets.Moon.sign + 12) % 12) % 3 === 0; expect(detectYogas(c, shadbala(c)).some((y) => y.id === "gaja-kesari")).toBe(k); } });
  it("grades the same yoga differently in different charts", () => { const s = new Set(charts.flatMap((c) => detectYogas(c, shadbala(c)).filter((y) => y.category === "Raja").map((y) => y.strength))); expect(s.size).toBeGreaterThan(4); });
});

describe("transits", () => {
  it("finds Saturn entering Pisces (Lahiri) on 29 March 2025", () => { const e = upcomingEvents(jdFromIso("2025-03-01T00:00:00Z"), 60, DEFAULT_VEDIC, ["Saturn"]).find((x) => x.kind === "ingress")!; expect(isoFromJd(e.jd).slice(0, 10)).toBe("2025-03-29"); expect(e.text).toMatch(/Meena/); });
  it("Sade Sati for a Pisces Moon peaks from March 2025", () => { const p = sadeSati(11, jdFromIso("2020-01-01T00:00:00Z"), 15, DEFAULT_VEDIC).find((x) => x.phase === "Peak")!; expect(isoFromJd(p.start).slice(0, 7)).toBe("2025-03"); });
});

describe("matching", () => {
  it("scores each koota within its maximum and 36 in total", () => { for (const a of charts) for (const b of charts) { const k = ashtakoota(a, b); expect(k.reduce((s, x) => s + x.max, 0)).toBe(36); for (const x of k) { expect(x.score).toBeGreaterThanOrEqual(0); expect(x.score).toBeLessThanOrEqual(x.max); } } });
  it("gives zero nadi and full gana to identical Moons", () => { const k = ashtakoota(charts[0], charts[0]); const g = (n: string) => k.find((x) => x.name === n)!; expect(g("Nadi").score).toBe(0); expect(g("Gana").score).toBe(6); expect(g("Yoni").score).toBe(4); expect(g("Bhakoot").score).toBe(7); });
  it("always states limitations and checks Mars", () => { const m = matchCharts(charts[0], charts[1]); expect(m.limitations.length).toBeGreaterThan(2); expect(manglik(charts[0]).house).toBe(charts[0].planets.Mars.house); });
});

describe("interpretation", () => {
  it("covers every topic with a reasoning chain, and is reproducible", () => {
    const r = vedicReport(at("1990-08-15", "10:30"), NOW); expect(r.interpretations.map((i) => i.topic)).toEqual([...TOPICS]);
    for (const i of r.interpretations) { const st = i.steps.map((s) => s.stage); for (const need of ["Planetary placement", "House ownership", "House placement", "Aspects", "Nakshatra", "Divisional chart", "Dasha", "Transit"]) expect(st, i.topic).toContain(need); expect(i.caveat).toMatch(/not a guaranteed/); }
    expect(JSON.stringify(vedicReport(at("1990-08-15", "10:30"), NOW))).toBe(JSON.stringify(r));
  });
  it("still computes for a birth inside the Arctic Circle", () => { const c = computeVedicChart({ jd: jdFromIso("2000-06-21T10:00:00Z"), lat: 69.65, lon: 18.95 }); expect(c.warnings.length).toBe(1); expect(shadbala(c).every((b) => Number.isFinite(b.total))).toBe(true); });
});
