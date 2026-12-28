import { bodyPosition, nodePosition, obliquity, armc, type Body } from "@/lib/core/ephemeris";
import { ayanamsa, ayanamsaOffset, toSidereal, type AyanamsaId } from "@/lib/core/ayanamsa";
import { armcForAscendant, houseOf, houses, housesFromArmc } from "@/lib/core/houses";
import { norm360, separation, signOf } from "@/lib/core/angles";
import { DASHA_ORDER, DASHA_YEARS, GRAHAS, mahadashas, NAK_SPAN, nakIndex, runningPeriods, subPeriods, type DashaPeriod, type Graha } from "@/lib/core/nakshatra";
import { DISCLAIMER, scoreSteps, toneOf, TOPIC_LABEL, type Interpretation, type ReasonStep, type Topic } from "@/lib/core/reasoning";
import { listAnd } from "@/lib/core/zodiac";

/**
 * Krishnamurti Paddhati. Imports only from lib/core: no Parashari dignity, aspect, yoga or varga rule is used here.
 * Judgement rests on Placidus cusps, star lords, sub lords, fourfold significators and ruling planets.
 */
const LORD: Graha[] = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
const DAY_LORD: Graha[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
export interface KpSettings { ayanamsa: AyanamsaId; node: "mean" | "true"; dashaYear: number }
export const DEFAULT_KP: KpSettings = { ayanamsa: "kp_new", node: "true", dashaYear: 365.25 };
export interface Lords { signLord: Graha; starLord: Graha; subLord: Graha; subSubLord: Graha }
export interface KpPoint extends Lords { lon: number; sign: number; degree: number; nakshatra: number }
export interface KpPlanet extends KpPoint { id: Graha; house: number; retrograde: boolean; owns: number[]; /** Houses signified through each of the four levels. */ levels: { A: number[]; B: number[]; C: number[]; D: number[] }; signifies: number[] }
export interface KpCusp extends KpPoint { house: number; occupants: Graha[]; significators: { A: Graha[]; B: Graha[]; C: Graha[]; D: Graha[] } }

/** Splits a span in Vimshottari proportion starting from `first` and returns the part holding `x`. */
function part(x: number, span: number, first: Graha): { lord: Graha; offset: number; span: number; start: number } {
  const i0 = DASHA_ORDER.indexOf(first);
  let s = 0;
  for (let k = 0; k < 9; k++) { const g = DASHA_ORDER[(i0 + k) % 9], w = (span * DASHA_YEARS[g]) / 120; if (x < s + w - 1e-11 || k === 8) return { lord: g, offset: x - s, span: w, start: s }; s += w; }
  throw new Error("unreachable");
}
export function lordsOf(lon: number): Lords {
  const L = norm360(lon), n = nakIndex(L), star = DASHA_ORDER[n % 9];
  const sub = part(Math.max(0, L - n * NAK_SPAN), NAK_SPAN, star), ss = part(sub.offset, sub.span, sub.lord);
  return { signLord: LORD[signOf(L)], starLord: star, subLord: sub.lord, subSubLord: ss.lord };
}
const point = (lon: number): KpPoint => ({ lon: norm360(lon), sign: signOf(lon), degree: norm360(lon) % 30, nakshatra: nakIndex(lon), ...lordsOf(lon) });

/** The 249 horary divisions: 243 subs, with six split where a sign boundary falls inside a sub. */
export const HORARY_TABLE: { n: number; start: number; end: number; lords: Lords }[] = (() => {
  const out: { n: number; start: number; end: number; lords: Lords }[] = [];
  for (let nk = 0; nk < 27; nk++) { let s = nk * NAK_SPAN; const i0 = nk % 9;
    for (let k = 0; k < 9; k++) { const e = s + (NAK_SPAN * DASHA_YEARS[DASHA_ORDER[(i0 + k) % 9]]) / 120, edge = Math.ceil((s + 1e-9) / 30) * 30;
      for (const [a, b] of edge > s + 1e-9 && edge < e - 1e-9 ? [[s, edge], [edge, e]] : [[s, e]]) out.push({ n: out.length + 1, start: a, end: b, lords: lordsOf(a + 1e-7) });
      s = e; } }
  return out;
})();

export interface KpChart { jd: number; lat: number; lon: number; settings: KpSettings; ayanamsaValue: number; planets: Record<Graha, KpPlanet>; cusps: KpCusp[]; houseWarning?: string; horaryNumber?: number }

function build(jd: number, lat: number, lon: number, s: KpSettings, tropCusps: number[], warning?: string, horaryNumber?: number, exactAsc?: number): KpChart {
  const off = ayanamsaOffset(jd, s.ayanamsa), cl = tropCusps.map((c) => toSidereal(c, off));
  if (exactAsc !== undefined) { cl[0] = exactAsc; cl[6] = norm360(exactAsc + 180); }
  const lonOf = {} as Record<Graha, { lon: number; retro: boolean }>;
  for (const g of GRAHAS) { const p = g === "Rahu" || g === "Ketu" ? nodePosition(jd, s.node) : bodyPosition(g as Body, jd); lonOf[g] = { lon: toSidereal(p.lon + (g === "Ketu" ? 180 : 0), off), retro: p.retrograde || g === "Rahu" || g === "Ketu" }; }
  const house = Object.fromEntries(GRAHAS.map((g) => [g, houseOf(lonOf[g].lon, cl)])) as Record<Graha, number>;
  const owns = (g: Graha) => cl.flatMap((c, i) => (LORD[signOf(c)] === g ? [i + 1] : []));
  // Nodes act for planets conjoined with them, aspecting them, then their sign lord; here conjunction and sign lord are used.
  const agent = (g: Graha): Graha[] => g === "Rahu" || g === "Ketu" ? [...new Set([...GRAHAS.filter((o) => o !== g && o !== "Rahu" && o !== "Ketu" && separation(lonOf[o].lon, lonOf[g].lon) < 3.3334), LORD[signOf(lonOf[g].lon)]])] : [];
  const ownsX = (g: Graha) => [...new Set([...owns(g), ...agent(g).flatMap(owns)])].sort((a, b) => a - b);
  const planets = {} as Record<Graha, KpPlanet>;
  for (const g of GRAHAS) { const pt = point(lonOf[g].lon), st = pt.starLord, levels = { A: [house[st]], B: [house[g]], C: ownsX(st), D: ownsX(g) };
    planets[g] = { id: g, ...pt, house: house[g], retrograde: lonOf[g].retro, owns: owns(g), levels, signifies: [...new Set([...levels.A, ...levels.B, ...levels.C, ...levels.D])].sort((a, b) => a - b) }; }
  const cusps = cl.map((c, i) => { const h = i + 1, occ = GRAHAS.filter((g) => house[g] === h), lord = LORD[signOf(c)], inStar = (ls: Graha[]) => GRAHAS.filter((g) => ls.includes(planets[g].starLord));
    return { house: h, ...point(c), occupants: occ, significators: { A: inStar(occ), B: occ, C: inStar([lord]), D: [lord] } }; });
  return { jd, lat, lon, settings: s, ayanamsaValue: ayanamsa(jd, s.ayanamsa), planets, cusps, houseWarning: warning, horaryNumber };
}
export function computeKpChart(b: { jd: number; lat: number; lon: number }, s: KpSettings = DEFAULT_KP): KpChart { const h = houses(b.jd, b.lat, b.lon, "placidus"); return build(b.jd, b.lat, b.lon, s, h.cusps, h.warning); }

/** Horary: the number fixes the ascendant, the other cusps follow for the astrologer's latitude, planets are for the moment of judgement. */
export function computeHorary(number: number, at: { jd: number; lat: number; lon: number }, s: KpSettings = DEFAULT_KP): KpChart {
  if (!Number.isInteger(number) || number < 1 || number > 249) throw new Error("The horary number must be a whole number from 1 to 249.");
  const row = HORARY_TABLE[number - 1], asc = row.start + 1e-6, eps = obliquity(at.jd).true, trop = norm360(asc + ayanamsaOffset(at.jd, s.ayanamsa));
  const h = housesFromArmc(armcForAscendant(trop, at.lat, eps), at.lat, eps, "placidus");
  return build(at.jd, at.lat, at.lon, s, h.cusps, h.warning, number, asc);
}

export interface RulingPlanets { ascSign: Graha; ascStar: Graha; ascSub: Graha; moonSign: Graha; moonStar: Graha; moonSub: Graha; day: Graha; ordered: Graha[] }
/** `weekday` must follow the Hindu day (sunrise to sunrise); 0 = Sunday. */
export function rulingPlanets(at: { jd: number; lat: number; lon: number }, weekday: number, s: KpSettings = DEFAULT_KP): RulingPlanets {
  const off = ayanamsaOffset(at.jd, s.ayanamsa), a = lordsOf(toSidereal(houses(at.jd, at.lat, at.lon, "equal").asc, off)), m = lordsOf(toSidereal(bodyPosition("Moon", at.jd).lon, off));
  const day = DAY_LORD[weekday];
  return { ascSign: a.signLord, ascStar: a.starLord, ascSub: a.subLord, moonSign: m.signLord, moonStar: m.starLord, moonSub: m.subLord, day, ordered: [...new Set([a.starLord, a.signLord, m.starLord, m.signLord, day])] };
}

export interface KpEvent { id: string; name: string; topic: Topic; cusp: number; favour: number[]; against: number[]; question: string }
export const KP_EVENTS: KpEvent[] = [
  { id: "marriage", name: "Marriage", topic: "marriage", cusp: 7, favour: [2, 7, 11], against: [1, 6, 10], question: "Is marriage promised?" },
  { id: "love", name: "Love and courtship", topic: "relationships", cusp: 5, favour: [5, 7, 11], against: [6, 8, 12], question: "Will a relationship develop?" },
  { id: "job", name: "Employment", topic: "career", cusp: 10, favour: [2, 6, 10, 11], against: [1, 5, 9, 12], question: "Will I get the job?" },
  { id: "business", name: "Business", topic: "career", cusp: 7, favour: [2, 7, 10, 11], against: [6, 8, 12], question: "Will the business do well?" },
  { id: "money", name: "Financial gain", topic: "finance", cusp: 2, favour: [2, 6, 11], against: [5, 8, 12], question: "Will finances improve?" },
  { id: "education", name: "Education", topic: "education", cusp: 4, favour: [4, 9, 11], against: [3, 5, 8], question: "Will I succeed in studies?" },
  { id: "property", name: "Buying property", topic: "property", cusp: 4, favour: [4, 11, 12], against: [3, 5, 10], question: "Will I buy a home?" },
  { id: "foreign", name: "Going abroad", topic: "foreign", cusp: 12, favour: [3, 9, 12], against: [2, 4, 11], question: "Will I settle abroad?" },
  { id: "children", name: "Children", topic: "family", cusp: 5, favour: [2, 5, 11], against: [1, 4, 10], question: "Are children promised?" },
  { id: "spiritual", name: "Spiritual progress", topic: "spirituality", cusp: 9, favour: [5, 9, 12], against: [3, 7, 11], question: "Will practice deepen?" },
];
export interface EventJudgement { event: KpEvent; verdict: "promised" | "conditional" | "not promised"; subLord: Graha; subSignifies: number[]; starSubSignifies: number[]; steps: ReasonStep[]; significators: { planet: Graha; houses: number[]; grade: string }[]; fruitful: Graha[] }

export function judgeEvent(c: KpChart, e: KpEvent, rp?: RulingPlanets): EventJudgement {
  const cusp = c.cusps[e.cusp - 1], sl = c.planets[cusp.subLord], star = c.planets[sl.starLord], steps: ReasonStep[] = [];
  const hit = (xs: number[], ys: number[]) => xs.filter((x) => ys.includes(x));
  // The sub lord gives the result of its star lord, so the star lord's houses count most.
  const viaStar = [...new Set([star.house, ...star.owns])], own = [...new Set([sl.house, ...sl.owns])];
  const pro = hit(viaStar, e.favour), con = hit(viaStar, e.against), pro2 = hit(own, e.favour), con2 = hit(own, e.against);
  const points = pro.length * 2 + pro2.length - con.length * 1.5 - con2.length * 0.75 + (viaStar.includes(e.cusp) ? 1 : 0);
  steps.push({ stage: "Cuspal sub lord", fact: `Cusp ${e.cusp} falls in the sub of ${cusp.subLord}`, rule: `In KP the sub lord of cusp ${e.cusp} decides whether ${e.name.toLowerCase()} is promised.`, effect: 0 });
  steps.push({ stage: "Star level", fact: `${cusp.subLord} is in the star of ${sl.starLord}, which signifies houses ${listAnd(viaStar.sort((a, b) => a - b).map(String))}`, rule: `Favourable houses are ${e.favour.join(", ")}; contrary houses are ${e.against.join(", ")}.`, effect: Math.max(-2, Math.min(2, pro.length - con.length)) });
  steps.push({ stage: "Own level", fact: `${cusp.subLord} itself signifies houses ${listAnd(own.sort((a, b) => a - b).map(String))}`, rule: "The planet's own occupation and ownership act after its star lord.", effect: Math.max(-1, Math.min(1, (pro2.length - con2.length) / 2)) });
  if (sl.retrograde && !["Rahu", "Ketu"].includes(cusp.subLord) && c.horaryNumber) steps.push({ stage: "Motion", fact: `${cusp.subLord} is retrograde`, rule: "In horary, a retrograde sub lord delays the matter until it turns direct.", effect: -0.5 });
  const verdict = points >= 2 ? "promised" : points >= 0 && pro.length + pro2.length > 0 ? "conditional" : "not promised";
  const significators = GRAHAS.map((g) => { const p = c.planets[g], hs = hit(p.signifies, e.favour); const grade = hit(p.levels.A, e.favour).length ? "A" : hit(p.levels.B, e.favour).length ? "B" : hit(p.levels.C, e.favour).length ? "C" : hit(p.levels.D, e.favour).length ? "D" : ""; return { planet: g, houses: hs, grade }; }).filter((x) => x.houses.length).sort((a, b) => a.grade.localeCompare(b.grade) || b.houses.length - a.houses.length);
  const fruitful = rp ? significators.filter((s) => rp.ordered.includes(s.planet)).map((s) => s.planet) : [];
  if (rp) steps.push({ stage: "Ruling planets", fact: fruitful.length ? `${listAnd(fruitful)} ${fruitful.length > 1 ? "are" : "is"} both significator and ruling planet` : "No significator appears among the ruling planets", rule: "Significators confirmed by the ruling planets of the moment are the ones expected to act.", effect: Math.min(1.5, fruitful.length * 0.5) });
  return { event: e, verdict, subLord: cusp.subLord, subSignifies: own, starSubSignifies: viaStar, steps, significators, fruitful };
}

export interface DbaWindow { path: Graha[]; start: number; end: number; score: number; covers: number[] }
/** Dasha-Bhukti-Antara windows whose lords jointly signify the event's houses. */
export function eventWindows(c: KpChart, e: KpEvent, from: number, years = 12, limit = 6): DbaWindow[] {
  const maha = mahadashas(c.planets.Moon.lon, c.jd, c.settings.dashaYear), out: DbaWindow[] = [], until = from + years * 365.25;
  const val = (g: Graha) => { const p = c.planets[g]; return e.favour.reduce((a, h) => a + (p.levels.A.includes(h) ? 4 : p.levels.B.includes(h) ? 3 : p.levels.C.includes(h) ? 2 : p.levels.D.includes(h) ? 1 : 0), 0) - e.against.reduce((a, h) => a + (p.levels.A.includes(h) ? 1.5 : p.levels.B.includes(h) ? 1 : 0), 0); };
  for (const m of maha) if (m.end > from && m.start < until) for (const b of subPeriods(m)) if (b.end > from && b.start < until) for (const a of subPeriods(b)) if (a.end > from && a.start < until) {
    const covers = e.favour.filter((h) => a.path.some((g) => c.planets[g].signifies.includes(h)));
    if (covers.length === e.favour.length && a.path.every((g) => val(g) > 0)) out.push({ path: a.path, start: Math.max(a.start, from), end: a.end, covers, score: a.path.reduce((s, g) => s + val(g), 0) }); }
  return out.sort((x, y) => y.score - x.score).slice(0, limit).sort((x, y) => x.start - y.start);
}

export function kpInterpret(c: KpChart, now: number, rp?: RulingPlanets): Interpretation[] {
  const running = runningPeriods(mahadashas(c.planets.Moon.lon, c.jd, c.settings.dashaYear), now, 3);
  const out = KP_EVENTS.filter((e) => e.id !== "business").map((e) => {
    const j = judgeEvent(c, e, rp), steps = [...j.steps], act = running.filter((r) => c.planets[r.lord].signifies.some((h) => e.favour.includes(h)));
    steps.push({ stage: "Dasha, Bhukti, Antara", fact: `Running ${running.map((r) => r.lord).join(" / ")}`, rule: act.length ? `${listAnd([...new Set(act.map((a) => a.lord))])} signif${new Set(act.map((a) => a.lord)).size > 1 ? "y" : "ies"} houses of this matter, so it can operate now.` : "None of the period lords signifies this matter at present.", effect: act.length === 3 ? 1.5 : act.length ? 0.5 : -0.5 });
    // The cuspal sub lord has the final word, so the other steps move the score only within the band its verdict allows.
    const [lo, hi] = j.verdict === "promised" ? [60, 92] : j.verdict === "conditional" ? [42, 59] : [10, 41], score = Math.max(lo, Math.min(hi, Math.round((lo + hi) / 2 + (scoreSteps(steps) - 50) / 2)));
    return { topic: e.topic, title: e.topic === "family" ? "Family (children)" : TOPIC_LABEL[e.topic], score, tone: toneOf(score), steps, caveat: DISCLAIMER,
      summary: `By KP rules, ${e.name.toLowerCase()} is ${j.verdict}. The sub lord of cusp ${e.cusp} is ${j.subLord}, acting through its star lord ${c.planets[j.subLord].starLord}. ${j.significators.length ? `The strongest significators are ${listAnd(j.significators.slice(0, 3).map((s) => s.planet))}.` : "No strong significators appear."}` } satisfies Interpretation; });
  const l = c.cusps[0], steps: ReasonStep[] = [{ stage: "First cusp", fact: `The ascendant is in the sign of ${l.signLord}, star of ${l.starLord} and sub of ${l.subLord}`, rule: "The sub lord of the first cusp shows how the person meets life.", effect: 0 },
    { stage: "Signification", fact: `${l.subLord} signifies houses ${listAnd(c.planets[l.subLord].signifies.map(String))}`, rule: "Houses 1, 3, 10 and 11 support initiative; 6, 8 and 12 bring strain.", effect: Math.max(-2, Math.min(2, c.planets[l.subLord].signifies.filter((h) => [1, 3, 10, 11].includes(h)).length - c.planets[l.subLord].signifies.filter((h) => [6, 8, 12].includes(h)).length)) }];
  const score = scoreSteps(steps);
  return [{ topic: "personality", title: TOPIC_LABEL.personality, score, tone: toneOf(score), steps, caveat: DISCLAIMER, summary: `The person acts through ${l.subLord}, the sub lord of the first cusp, which links to houses ${listAnd(c.planets[l.subLord].signifies.map(String))}. KP describes events rather than character, so this section is brief by design.` }, ...out];
}

export function kpReport(birth: { jd: number; lat: number; lon: number }, now: number, rp: RulingPlanets, settings: KpSettings = DEFAULT_KP) {
  const chart = computeKpChart(birth, settings), dashas = mahadashas(chart.planets.Moon.lon, chart.jd, settings.dashaYear);
  return { chart, rp, dashas, running: runningPeriods(dashas, now), events: KP_EVENTS.map((e) => ({ ...judgeEvent(chart, e, rp), windows: eventWindows(chart, e, now) })), interpretations: kpInterpret(chart, now, rp) };
}
export type KpReport = ReturnType<typeof kpReport>;
export type { DashaPeriod };
export const kpArmc = armc;
