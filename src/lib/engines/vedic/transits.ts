import { bodyPosition, crossings, nodeLongitude, tropicalLongitude, bisect, type Body } from "@/lib/core/ephemeris";
import { ayanamsaOffset, toSidereal } from "@/lib/core/ayanamsa";
import { houseFrom, signOf } from "@/lib/core/angles";
import { GRAHAS, nakIndex, padaOf, type Graha } from "@/lib/core/nakshatra";
import type { VedicSettings } from "./chart";
import type { Ashtakavarga } from "./ashtakavarga";
import { ordinal, RASHIS } from "@/lib/core/zodiac";

export interface GocharaRow { planet: Graha; lon: number; sign: number; degree: number; nakshatra: number; pada: number; retrograde: boolean; fromMoon: number; fromLagna: number; bindus: number | null; favourable: boolean; vedhaBy: Graha | null; text: string }
/** Favourable houses from the natal Moon (Phaladeepika) with the vedha point that obstructs each. */
const GOOD: Record<Graha, Record<number, number>> = {
  Sun: { 3: 9, 6: 12, 10: 4, 11: 5 }, Moon: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 }, Mars: { 3: 12, 6: 9, 11: 5 }, Mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 }, Venus: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 }, Saturn: { 3: 12, 6: 9, 11: 5 }, Rahu: { 3: 12, 6: 9, 11: 5 }, Ketu: { 3: 12, 6: 9, 11: 5 } };
const EFFECT: Record<Graha, [string, string]> = {
  Sun: ["recognition and clear energy", "fatigue or friction with authority"], Moon: ["ease of mind and helpful company", "a sensitive or unsettled mood"], Mars: ["energy that wins through", "haste, heat and argument"], Mercury: ["good news, study and trade", "miscommunication and scattered attention"],
  Jupiter: ["growth, guidance and goodwill", "expansion that costs more than expected"], Venus: ["pleasure, affection and comfort", "indulgence or strain in relationships"], Saturn: ["steady gains through work", "delay, pressure and extra duty"], Rahu: ["bold openings", "confusion and restlessness"], Ketu: ["insight and useful detachment", "withdrawal and loose ends"] };

export const siderealAt = (g: Graha, jd: number, s: Pick<VedicSettings, "ayanamsa" | "node">) =>
  toSidereal(g === "Rahu" ? nodeLongitude(jd, s.node) : g === "Ketu" ? nodeLongitude(jd, s.node) + 180 : tropicalLongitude(g as Body, jd), ayanamsaOffset(jd, s.ayanamsa));

export function gochara(moonSign: number, lagna: number | null, jd: number, s: Pick<VedicSettings, "ayanamsa" | "node">, av?: Ashtakavarga): GocharaRow[] {
  const lons = Object.fromEntries(GRAHAS.map((g) => [g, siderealAt(g, jd, s)])) as Record<Graha, number>;
  return GRAHAS.map((g) => {
    const lon = lons[g], sign = signOf(lon), fm = houseFrom(moonSign, sign), vedha = GOOD[g][fm];
    const exempt = (o: Graha) => (g === "Sun" && o === "Saturn") || (g === "Saturn" && o === "Sun") || (g === "Moon" && o === "Mercury") || (g === "Mercury" && o === "Moon");
    const vedhaBy = vedha ? (GRAHAS.find((o) => o !== g && o !== "Rahu" && o !== "Ketu" && !exempt(o) && houseFrom(moonSign, signOf(lons[o])) === vedha) ?? null) : null;
    const favourable = !!vedha && !vedhaBy;
    return { planet: g, lon, sign, degree: lon % 30, nakshatra: nakIndex(lon), pada: padaOf(lon), retrograde: g === "Rahu" || g === "Ketu" ? true : bodyPosition(g as Body, jd).retrograde, fromMoon: fm, fromLagna: lagna === null ? 0 : houseFrom(lagna, sign),
      bindus: av?.bav[g]?.[sign] ?? null, favourable, vedhaBy, text: `${g} in the ${ordinal(fm)} from the Moon: ${favourable ? EFFECT[g][0] : vedhaBy ? `${EFFECT[g][0]}, held back by ${vedhaBy} at the vedha point` : EFFECT[g][1]}.` };
  });
}

export interface TransitEvent { jd: number; planet: string; kind: "ingress" | "station"; text: string }
/** Sidereal sign changes and stations between two dates. */
export function upcomingEvents(start: number, days: number, s: Pick<VedicSettings, "ayanamsa" | "node">, bodies: Graha[] = ["Sun", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu"]): TransitEvent[] {
  const out: TransitEvent[] = [];
  for (const g of bodies) {
    const step = ["Jupiter", "Saturn", "Rahu"].includes(g) ? 6 : 2;
    let a = start, sa = signOf(siderealAt(g, a, s)), va = g === "Rahu" || g === "Sun" ? 0 : bodyPosition(g as Body, a).speed;
    while (a < start + days) {
      const b = Math.min(a + step, start + days), sb = signOf(siderealAt(g, b, s));
      if (sa !== sb) { const forward = (sb - sa + 12) % 12 === 1, edge = (forward ? sb : sa) * 30; const [t] = crossings((x) => siderealAt(g, x, s), edge, a, b, step); if (t) out.push({ jd: t, planet: g, kind: "ingress", text: `${g} enters ${RASHIS[sb]}${forward || g === "Rahu" ? "" : " (retrograde)"}` }); }
      if (g !== "Rahu" && g !== "Sun") { const vb = bodyPosition(g as Body, b).speed; if (va < 0 !== vb < 0) out.push({ jd: bisect((x) => bodyPosition(g as Body, x).speed, a, b), planet: g, kind: "station", text: `${g} turns ${vb < 0 ? "retrograde" : "direct"}` }); va = vb; }
      a = b; sa = sb;
    }
  }
  return out.sort((x, y) => x.jd - y.jd);
}

export interface SadeSatiPhase { phase: "Rising" | "Peak" | "Setting"; start: number; end: number }
/** Saturn over the 12th, 1st and 2nd from the natal Moon. Retrograde re-entries appear as separate spans. */
export function sadeSati(moonSign: number, start: number, years: number, s: Pick<VedicSettings, "ayanamsa" | "node">): SadeSatiPhase[] {
  const phaseAt = (jd: number) => ({ 12: "Rising", 1: "Peak", 2: "Setting" } as Record<number, SadeSatiPhase["phase"]>)[houseFrom(moonSign, signOf(siderealAt("Saturn", jd, s)))];
  const out: SadeSatiPhase[] = [];
  let cur = phaseAt(start), from = start;
  for (let t = start + 10; t <= start + years * 365.25; t += 10) { const p = phaseAt(t);
    if (p !== cur) { let lo = t - 10, hi = t; while (hi - lo > 0.01) { const m = (lo + hi) / 2; if (phaseAt(m) === cur) lo = m; else hi = m; } if (cur) out.push({ phase: cur, start: from, end: hi }); cur = p; from = hi; } }
  if (cur) out.push({ phase: cur, start: from, end: start + years * 365.25 });
  return out;
}

export interface DailyHoroscope { sign: number; score: number; headline: string; rows: GocharaRow[]; guidance: { area: string; text: string }[] }
/** Daily reading for a Moon sign, built from the real transits of the day. */
export function dailyHoroscope(moonSign: number, jd: number, s: Pick<VedicSettings, "ayanamsa" | "node">): DailyHoroscope {
  const rows = gochara(moonSign, null, jd, s), W: Record<string, number> = { Moon: 4, Sun: 2, Mars: 1.5, Mercury: 1.5, Venus: 1.5, Jupiter: 2, Saturn: 2, Rahu: 0.5, Ketu: 0.5 };
  const tot = Object.values(W).reduce((a, b) => a + b, 0), score = Math.round((rows.reduce((a, r) => a + (r.favourable ? W[r.planet] : r.vedhaBy ? W[r.planet] / 2 : 0), 0) / tot) * 100);
  const get = (g: Graha) => rows.find((r) => r.planet === g)!, moon = get("Moon");
  const say = (g: Graha, yes: string, no: string) => (get(g).favourable ? yes : no);
  return { sign: moonSign, score, rows, headline: moon.favourable ? "The Moon supports you today; use the clearer hours for what matters." : moon.vedhaBy ? "A helpful Moon is partly obstructed, so expect good intentions and slower replies." : "The Moon asks for patience today; keep commitments light and routines steady.",
    guidance: [{ area: "Work", text: say("Sun", "Sun well placed: raise the matter with a senior person.", "Sun not supportive: finish pending work before asking for approval.") + " " + say("Saturn", "Saturn rewards consistency at present.", "Saturn adds duties, so plan for delay.") },
      { area: "Money", text: say("Jupiter", "Jupiter favours considered growth.", "Jupiter is not in a supportive place; avoid over-committing.") + " " + say("Mercury", "Paperwork and trade move easily.", "Read the small print twice.") }, { area: "Relationships", text: say("Venus", "Venus brings warmth and ease.", "Venus is not helping; say plainly what you need.") + " " + say("Mars", "Direct talk clears the air.", "Hold back sharp replies.") } ] };
}
