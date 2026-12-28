import { bodyPosition, bisect, crossings, nodePosition, tropicalLongitude, type Body } from "@/lib/core/ephemeris";
import { ascendantFromArmc, houseOf, houses, housesFromArmc, type HouseSystem } from "@/lib/core/houses";
import { obliquity, armc as armcOf } from "@/lib/core/ephemeris";
import { diff180, norm360, separation, signOf } from "@/lib/core/angles";
import { ELEMENTS, elementOf, listAnd, ordinal, SIGNS } from "@/lib/core/zodiac";
import { DISCLAIMER, scoreSteps, toneOf, TOPIC_LABEL, TOPICS, type Interpretation, type ReasonStep, type Topic } from "@/lib/core/reasoning";

/** Western tropical astrology. Imports only from lib/core: no ayanamsa, nakshatra or dasha is used here. */
const MODALITIES = ["Cardinal", "Fixed", "Mutable"] as const, modalityOf = (s: number) => MODALITIES[s % 3];
export type WPoint = Body | "North Node" | "South Node" | "Ascendant" | "Midheaven" | "Fortune";
export const PLANETS: Body[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
export interface WesternSettings { houseSystem: HouseSystem; node: "mean" | "true"; rulers: "modern" | "traditional"; orbScale: number }
export const DEFAULT_WESTERN: WesternSettings = { houseSystem: "placidus", node: "true", rulers: "modern", orbScale: 1 };
export type AspectName = "Conjunction" | "Opposition" | "Square" | "Trine" | "Sextile" | "Quincunx";
export const ASPECTS: { name: AspectName; angle: number; orb: number; nature: number; major: boolean }[] = [
  { name: "Conjunction", angle: 0, orb: 8, nature: 0, major: true }, { name: "Opposition", angle: 180, orb: 8, nature: -1, major: true }, { name: "Square", angle: 90, orb: 7, nature: -1, major: true },
  { name: "Trine", angle: 120, orb: 7, nature: 1, major: true }, { name: "Sextile", angle: 60, orb: 5, nature: 1, major: true }, { name: "Quincunx", angle: 150, orb: 2.5, nature: -0.5, major: false }];
const DOMICILE: Record<string, number[]> = { Sun: [4], Moon: [3], Mercury: [2, 5], Venus: [1, 6], Mars: [0, 7], Jupiter: [8, 11], Saturn: [9, 10], Uranus: [10], Neptune: [11], Pluto: [7] };
const EXALT: Record<string, number> = { Sun: 0, Moon: 1, Mercury: 5, Venus: 11, Mars: 9, Jupiter: 3, Saturn: 6 };
const TRAD: Body[] = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
export const rulerOf = (s: number, mode: "modern" | "traditional"): Body => (mode === "modern" ? (({ 7: "Pluto", 10: "Uranus", 11: "Neptune" }) as Record<number, Body>)[s] : undefined) ?? TRAD[s];
export type WDignity = "domicile" | "exaltation" | "detriment" | "fall" | "peregrine";
export function wDignity(b: Body, s: number): WDignity { if (DOMICILE[b]?.includes(s)) return "domicile"; if (EXALT[b] === s) return "exaltation"; if (DOMICILE[b]?.includes((s + 6) % 12)) return "detriment"; if (EXALT[b] !== undefined && (EXALT[b] + 6) % 12 === s) return "fall"; return "peregrine"; }

export interface WPlanet { id: WPoint; lon: number; sign: number; degree: number; house: number; speed: number; retrograde: boolean; dignity: WDignity; declination: number }
export interface WAspect { a: string; b: string; name: AspectName; angle: number; orb: number; exact: number; applying: boolean | null; strength: number; nature: number }
export interface WesternChart { jd: number; lat: number; lon: number; settings: WesternSettings; asc: number; mc: number; cusps: number[]; houseSystemUsed: HouseSystem; houseWarning?: string; planets: WPlanet[]; aspects: WAspect[]; elements: Record<string, number>; modalities: Record<string, number>; patterns: { name: string; members: string[]; text: string }[]; dayChart: boolean }

type Pt = { id: string; lon: number; speed?: number };
const LUM = ["Sun", "Moon"];
export function findAspects(A: Pt[], B: Pt[] | null, scale = 1, maxOrb = Infinity): WAspect[] {
  const out: WAspect[] = [];
  A.forEach((p, i) => (B ?? A.slice(i + 1)).forEach((q) => {
    if (!B && ((p.id === "North Node" && q.id === "South Node") || (p.id === "Ascendant" && q.id === "Midheaven"))) return;
    const sep = separation(p.lon, q.lon);
    for (const x of ASPECTS) {
      const points = [p.id, q.id].some((k) => ["North Node", "South Node", "Fortune", "Ascendant", "Midheaven"].includes(k));
      const allowed = Math.min(maxOrb, x.orb * scale * (LUM.includes(p.id) || LUM.includes(q.id) ? 1.2 : points ? 0.6 : 1)), off = Math.abs(sep - x.angle);
      if (off > allowed) continue;
      let applying: boolean | null = null;
      if (p.speed !== undefined && q.speed !== undefined) { const later = separation(p.lon + p.speed * 0.01, q.lon + q.speed * 0.01); applying = Math.abs(later - x.angle) < off; }
      out.push({ a: p.id, b: q.id, name: x.name, angle: x.angle, orb: off, exact: sep, applying, strength: Math.round((1 - off / allowed) * 100), nature: x.nature }); break;
    }
  }));
  return out.sort((x, y) => x.orb - y.orb);
}
function patterns(pl: WPlanet[], asp: WAspect[]) {
  const ids = PLANETS as string[], has = (a: string, b: string, n: AspectName) => asp.some((x) => x.name === n && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
  const out: WesternChart["patterns"] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    for (let k = j + 1; k < ids.length; k++) if (has(ids[i], ids[j], "Trine") && has(ids[j], ids[k], "Trine") && has(ids[i], ids[k], "Trine")) out.push({ name: `Grand trine in ${elementOf(pl.find((p) => p.id === ids[i])!.sign).toLowerCase()}`, members: [ids[i], ids[j], ids[k]], text: "Talent that flows easily and needs a purpose." });
    if (has(ids[i], ids[j], "Opposition")) for (const k of ids) if (has(ids[i], k, "Square") && has(ids[j], k, "Square")) out.push({ name: "T-square", members: [ids[i], ids[j], k], text: `Tension that drives action, released through ${k}.` });
    if (has(ids[i], ids[j], "Sextile")) for (const k of ids) if (has(ids[i], k, "Quincunx") && has(ids[j], k, "Quincunx")) out.push({ name: "Yod", members: [ids[i], ids[j], k], text: `A sense of special task centred on ${k}.` });
  }
  for (let s = 0; s < 12; s++) { const m = pl.filter((p) => ids.includes(p.id) && p.sign === s); if (m.length >= 4 || (m.length === 3 && m.some((p) => LUM.includes(p.id)))) out.push({ name: `Stellium in ${SIGNS[s]}`, members: m.map((p) => p.id), text: `Concentrated attention on the themes of ${SIGNS[s]}.` }); }
  return out;
}
interface Frame { asc: number; mc: number; cusps: number[]; system: HouseSystem; warning?: string }
function assemble(jd: number, lat: number, lon: number, s: WesternSettings, pos: Record<string, { lon: number; speed: number; declination: number }>, f: Frame): WesternChart {
  const mk = (id: WPoint, p: { lon: number; speed: number; declination: number }): WPlanet => { const L = norm360(p.lon), sg = signOf(L); return { id, lon: L, sign: sg, degree: L % 30, house: houseOf(L, f.cusps), speed: p.speed, retrograde: p.speed < 0, declination: p.declination, dignity: PLANETS.includes(id as Body) ? wDignity(id as Body, sg) : "peregrine" }; };
  const planets = PLANETS.map((b) => mk(b, pos[b]));
  planets.push(mk("North Node", pos.Node), mk("South Node", { ...pos.Node, lon: pos.Node.lon + 180, declination: -pos.Node.declination }));
  const sun = pos.Sun.lon, dayChart = norm360(sun - f.asc) >= 180;
  planets.push(mk("Fortune", { lon: dayChart ? f.asc + pos.Moon.lon - sun : f.asc + sun - pos.Moon.lon, speed: 0, declination: 0 }));
  const aspects = findAspects([...planets.filter((p) => p.id !== "South Node" && p.id !== "Fortune"), { id: "Ascendant", lon: f.asc }, { id: "Midheaven", lon: f.mc }], null, s.orbScale);
  const elements: Record<string, number> = Object.fromEntries(ELEMENTS.map((e) => [e, 0])), modalities: Record<string, number> = Object.fromEntries(MODALITIES.map((e) => [e, 0]));
  for (const p of planets.slice(0, 10)) { const w = LUM.includes(p.id) ? 2 : 1; elements[elementOf(p.sign)] += w; modalities[modalityOf(p.sign)] += w; }
  elements[elementOf(signOf(f.asc))] += 2; modalities[modalityOf(signOf(f.asc))] += 2;
  return { jd, lat, lon, settings: s, asc: f.asc, mc: f.mc, cusps: f.cusps, houseSystemUsed: f.system, houseWarning: f.warning, planets, aspects, elements, modalities, patterns: patterns(planets, aspects), dayChart };
}
const positions = (jd: number, node: "mean" | "true") => ({ ...Object.fromEntries(PLANETS.map((b) => [b, bodyPosition(b, jd)])), Node: nodePosition(jd, node) }) as Record<string, { lon: number; speed: number; declination: number }>;
export function computeWesternChart(b: { jd: number; lat: number; lon: number }, s: WesternSettings = DEFAULT_WESTERN): WesternChart { return assemble(b.jd, b.lat, b.lon, s, positions(b.jd, s.node), houses(b.jd, b.lat, b.lon, s.houseSystem)); }

const natalPts = (c: WesternChart): Pt[] => [...c.planets.filter((p) => p.id !== "South Node" && p.id !== "Fortune").map((p) => ({ id: p.id, lon: p.lon, speed: 0 })), { id: "Ascendant", lon: c.asc, speed: 0 }, { id: "Midheaven", lon: c.mc, speed: 0 }];
export interface WTransit { planet: Body; lon: number; sign: number; degree: number; retrograde: boolean; natalHouse: number }
export function transitsTo(c: WesternChart, jd: number) {
  const pts = PLANETS.map((b) => ({ id: b, ...bodyPosition(b, jd) }));
  return { positions: pts.map((p): WTransit => ({ planet: p.id, lon: p.lon, sign: signOf(p.lon), degree: p.lon % 30, retrograde: p.retrograde, natalHouse: houseOf(p.lon, c.cusps) })), aspects: findAspects(pts, natalPts(c), 1, 2.5).filter((a) => a.name !== "Quincunx") };
}
/** Exact transit hits from the slow planets to natal points. */
export function exactTransits(c: WesternChart, start: number, days: number) {
  const out: { jd: number; planet: Body; aspect: AspectName; natal: string }[] = [], targets = natalPts(c).filter((p) => ["Sun", "Moon", "Mercury", "Venus", "Mars", "Ascendant", "Midheaven"].includes(p.id));
  for (const b of ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"] as Body[]) {
    const step = 5, n = Math.ceil(days / step), lons = Array.from({ length: n + 1 }, (_, i) => tropicalLongitude(b, start + i * step));
    for (const t of targets) for (const x of ASPECTS.filter((q) => q.major)) for (const g of new Set([norm360(t.lon + x.angle), norm360(t.lon - x.angle)]))
      for (let i = 0; i < n; i++) { const f0 = diff180(lons[i], g), f1 = diff180(lons[i + 1], g); if (Math.abs(f0) < 20 && f0 < 0 !== f1 < 0) out.push({ jd: bisect((j) => diff180(tropicalLongitude(b, j), g), start + i * step, start + (i + 1) * step), planet: b, aspect: x.name, natal: t.id }); }
  }
  return out.sort((a, b) => a.jd - b.jd);
}

export function synastry(a: WesternChart, b: WesternChart) {
  const aspects = findAspects(natalPts(a), natalPts(b), 0.75).filter((x) => x.name !== "Quincunx").map((x) => ({ ...x, applying: null }));
  const key: Record<string, string> = { "Moon-Sun": "conscious aims and emotional needs", "Mars-Venus": "attraction", "Sun-Venus": "affection and appreciation", "Moon-Venus": "tenderness", "Saturn-Sun": "commitment and pressure", "Moon-Saturn": "security and reserve", "Mercury-Mercury": "conversation", "Moon-Moon": "emotional rhythm", "Mars-Mars": "energy and conflict style", "Jupiter-Sun": "encouragement" };
  const highlights = aspects.flatMap((x) => { const t = key[[x.a, x.b].sort().join("-")]; return t ? [{ ...x, theme: t, text: `${x.a} ${x.name.toLowerCase()} ${x.b}: ${x.nature > 0 ? "ease" : x.nature < 0 ? "friction that asks for awareness" : "intensity"} around ${t}.` }] : []; });
  const w = (x: WAspect) => (x.strength / 100) * (x.nature || (["Mars", "Saturn", "Pluto"].some((m) => x.a === m || x.b === m) ? -0.3 : 0.8));
  const flow = aspects.filter((x) => w(x) > 0).reduce((s, x) => s + w(x), 0), friction = -aspects.filter((x) => w(x) < 0).reduce((s, x) => s + w(x), 0);
  return { aspects, highlights, flow: Math.round(flow * 10) / 10, friction: Math.round(friction * 10) / 10, balance: Math.round((flow / Math.max(0.1, flow + friction)) * 100),
    overlays: a.planets.slice(0, 7).map((p) => ({ planet: p.id, house: houseOf(p.lon, b.cusps) })) };
}
/** Midpoint composite. The composite Midheaven is the midpoint of both; houses follow at the mean latitude. */
export function composite(a: WesternChart, b: WesternChart): WesternChart {
  const mid = (x: number, y: number) => norm360(x + diff180(y, x) / 2), pos: Record<string, { lon: number; speed: number; declination: number }> = {};
  PLANETS.forEach((p, i) => (pos[p] = { lon: mid(a.planets[i].lon, b.planets[i].lon), speed: 0, declination: 0 }));
  pos.Node = { lon: mid(a.planets[10].lon, b.planets[10].lon), speed: 0, declination: 0 };
  const jd = (a.jd + b.jd) / 2, eps = obliquity(jd).true, mc = mid(a.mc, b.mc), lat = (a.lat + b.lat) / 2;
  const ramc = norm360(Math.atan2(Math.sin((mc * Math.PI) / 180) * Math.cos((eps * Math.PI) / 180), Math.cos((mc * Math.PI) / 180)) * (180 / Math.PI));
  return assemble(jd, lat, mid(a.lon, b.lon), a.settings, pos, housesFromArmc(ramc, lat, eps, a.settings.houseSystem));
}
/** Secondary progressions: one day of ephemeris time for one year of life. Angles use the solar arc in right ascension of the MC (Naibod-free, true day). */
export function progressions(c: WesternChart, at: number) {
  const pj = c.jd + (at - c.jd) / 365.24219, eps = obliquity(pj).true, p = positions(pj, c.settings.node), arc = norm360(p.Sun.lon - c.planets[0].lon), mc = norm360(c.mc + arc);
  const r = Math.PI / 180, ramc = norm360(Math.atan2(Math.sin(mc * r) * Math.cos(eps * r), Math.cos(mc * r)) / r), f = housesFromArmc(ramc, c.lat, eps, c.settings.houseSystem);
  const chart = assemble(pj, c.lat, c.lon, c.settings, p, f), pts = [...chart.planets.slice(0, 10), { id: "Ascendant", lon: chart.asc }, { id: "Midheaven", lon: chart.mc }] as Pt[];
  return { chart, age: (at - c.jd) / 365.24219, solarArc: arc, toNatal: findAspects(pts, natalPts(c), 1, 1).filter((x) => x.name !== "Quincunx"), moonPhase: norm360(p.Moon.lon - p.Sun.lon) };
}
/** Solar return for the birthday in a given calendar year, optionally relocated. */
export function solarReturn(c: WesternChart, year: number, at?: { lat: number; lon: number }): WesternChart {
  const natal = c.planets[0].lon, birthYear = new Date((c.jd - 2440587.5) * 86400000).getUTCFullYear(), guess = c.jd + (year - birthYear) * 365.24219;
  const [t] = crossings((j) => tropicalLongitude("Sun", j), natal, guess - 3, guess + 3, 1);
  return computeWesternChart({ jd: t, lat: at?.lat ?? c.lat, lon: at?.lon ?? c.lon }, c.settings);
}

const SIGN_STYLE = ["direct and initiating", "steady and sensual", "curious and quick", "protective and receptive", "expressive and warm", "analytical and helpful", "relational and fair", "intense and probing", "exploratory and frank", "structured and ambitious", "original and detached", "imaginative and empathic"];
const PLANET_ROLE: Record<string, string> = { Sun: "identity", Moon: "emotional needs", Mercury: "thinking and speech", Venus: "affection and taste", Mars: "drive", Jupiter: "growth", Saturn: "discipline", Uranus: "independence", Neptune: "ideals", Pluto: "transformation" };
const PLAN: Record<Topic, { house: number; planets: Body[]; good: string; mid: string; hard: string }> = {
  personality: { house: 1, planets: ["Sun", "Moon"], good: "well-integrated aims and feelings", mid: "a rich mix of motives", hard: "inner contrasts that fuel growth" }, career: { house: 10, planets: ["Saturn", "Sun"], good: "clear direction and recognition for sustained work", mid: "a career shaped by several competing interests", hard: "ambition tested by structure or authority" },
  finance: { house: 2, planets: ["Venus", "Jupiter"], good: "confidence in building resources", mid: "an uneven but workable relationship with money", hard: "a need to separate worth from spending" }, marriage: { house: 7, planets: ["Venus", "Saturn"], good: "commitment that feels natural", mid: "partnership as an area of active learning", hard: "caution or high standards in commitment" },
  relationships: { house: 5, planets: ["Venus", "Mars"], good: "open affection and lively attraction", mid: "attraction to people who are different", hard: "passion mixed with friction" }, education: { house: 9, planets: ["Mercury", "Jupiter"], good: "an appetite for study and broad understanding", mid: "learning driven by interest", hard: "a questioning mind that resists set courses" },
  family: { house: 4, planets: ["Moon"], good: "emotional security and strong roots", mid: "family bonds with some complexity", hard: "a need to define home on personal terms" }, property: { house: 4, planets: ["Saturn", "Moon"], good: "a natural interest in a settled base", mid: "property as a gradual project", hard: "restlessness or responsibility around home" },
  foreign: { house: 9, planets: ["Jupiter", "Uranus"], good: "a strong draw to other cultures", mid: "travel as enrichment", hard: "ties or caution that limit distance" }, spirituality: { house: 12, planets: ["Neptune", "Jupiter"], good: "ready access to intuition and meaning", mid: "periodic retreat and reflection", hard: "idealism that needs grounding" } };
export function westernInterpret(c: WesternChart, tr?: ReturnType<typeof transitsTo>): Interpretation[] {
  const get = (b: string) => c.planets.find((p) => p.id === b)!, DE: Record<WDignity, number> = { domicile: 1.5, exaltation: 1.2, peregrine: 0, detriment: -1, fall: -1 };
  return TOPICS.map((topic) => {
    const p = PLAN[topic], steps: ReasonStep[] = [], cs = signOf(c.cusps[p.house - 1]), ruler = rulerOf(cs, c.settings.rulers), r = get(ruler);
    const add = (stage: string, fact: string, rule: string, e: number) => steps.push({ stage, fact, rule, effect: Math.max(-2, Math.min(2, Math.round(e * 10) / 10)) });
    for (const b of p.planets) { const q = get(b); add("Planet in sign and house", `${b} in ${SIGNS[q.sign]}, ${ordinal(q.house)} house${q.retrograde ? ", retrograde" : ""}`, `${b} describes ${PLANET_ROLE[b]}. Here it is ${SIGN_STYLE[q.sign]}${q.dignity !== "peregrine" ? ` and in ${q.dignity}` : ""}.`, DE[q.dignity] + (q.retrograde ? -0.3 : 0)); }
    add("House cusp and ruler", `${SIGNS[cs]} on the ${ordinal(p.house)} cusp, ruled by ${ruler} in ${SIGNS[r.sign]}, ${ordinal(r.house)} house`, "The ruler carries the affairs of the house to where it stands.", DE[r.dignity] + ([1, 4, 7, 10].includes(r.house) ? 0.7 : 0.2));
    const occ = c.planets.slice(0, 10).filter((q) => q.house === p.house); if (occ.length) add("Occupants", `${listAnd(occ.map((q) => q.id))} in the ${ordinal(p.house)} house`, "Occupants bring their own agenda to the house.", occ.reduce((a, q) => a + (["Venus", "Jupiter", "Sun"].includes(q.id) ? 0.8 : ["Saturn", "Mars", "Pluto"].includes(q.id) ? -0.5 : 0.1), 0));
    const names = new Set<string>([...p.planets, ruler, ...(p.house === 1 ? ["Ascendant"] : p.house === 10 ? ["Midheaven"] : [])]);
    const asp = c.aspects.filter((x) => (names.has(x.a) || names.has(x.b)) && x.name !== "Quincunx").slice(0, 4);
    for (const x of asp) add("Aspect", `${x.a} ${x.name.toLowerCase()} ${x.b} (orb ${x.orb.toFixed(1)}°)`, x.nature > 0 ? "Trines and sextiles let two functions cooperate." : x.nature < 0 ? "Squares and oppositions create productive tension." : "A conjunction fuses two functions.", (x.nature || (["Saturn", "Mars", "Pluto"].some((m) => m === x.a || m === x.b) ? -0.3 : 0.7)) * (0.5 + x.strength / 100));
    const t = tr?.aspects.filter((x) => names.has(x.b) && ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].includes(x.a))[0]; if (t) add("Transit", `Transiting ${t.a} ${t.name.toLowerCase()} natal ${t.b}`, "Outer-planet transits mark the present chapter of this area.", t.nature * 0.8 || (t.a === "Jupiter" ? 0.8 : -0.3));
    const score = scoreSteps(steps), tone = toneOf(score);
    const lead = topic === "personality" ? `The Sun in ${SIGNS[get("Sun").sign]} is ${SIGN_STYLE[get("Sun").sign]}, the Moon in ${SIGNS[get("Moon").sign]} is ${SIGN_STYLE[get("Moon").sign]}, and ${SIGNS[signOf(c.asc)]} rising gives a manner that is ${SIGN_STYLE[signOf(c.asc)]}. ` : "";
    return { topic, title: TOPIC_LABEL[topic], score, tone, steps, caveat: DISCLAIMER, summary: `${lead}The tropical chart suggests ${tone === "supportive" ? p.good : tone === "mixed" ? p.mid : p.hard}. ${asp[0] ? `The closest aspect involved is ${asp[0].a} ${asp[0].name.toLowerCase()} ${asp[0].b}.` : ""}`.trim() };
  });
}
export function westernReport(birth: { jd: number; lat: number; lon: number }, now: number, s: WesternSettings = DEFAULT_WESTERN) { const chart = computeWesternChart(birth, s), transits = transitsTo(chart, now); return { chart, transits, interpretations: westernInterpret(chart, transits) }; }
export type WesternReport = ReturnType<typeof westernReport>;
export { ascendantFromArmc, armcOf };
