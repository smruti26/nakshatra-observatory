import { mahadashas, NAKSHATRAS, runningPeriods, type DashaPeriod, type Graha } from "@/lib/core/nakshatra";
import { houseFrom } from "@/lib/core/angles";
import { listAnd, ordinal, RASHIS, SIGNS } from "@/lib/core/zodiac";
import { DISCLAIMER, scoreSteps, toneOf, TOPIC_LABEL, TOPICS, type Interpretation, type ReasonStep, type Topic } from "@/lib/core/reasoning";
import { GRAHA_THEME, HOUSE_THEME, LAGNA_TEXT, NAK_TEXT, type Varga } from "./constants";
import { inDusthana, isStrongDignity, isWeakDignity, planetsIn, type VedicChart } from "./chart";
import type { BalaRow } from "./shadbala";
import type { Ashtakavarga } from "./ashtakavarga";
import type { YogaResult } from "./yogas";
import type { GocharaRow } from "./transits";

interface Plan { house: number; karaka: Graha; varga: Varga; also: number[]; good: string; mid: string; hard: string }
const PLAN: Record<Topic, Plan> = {
  personality: { house: 1, karaka: "Sun", varga: 9, also: [5], good: "a settled sense of self and good recovery from setbacks", mid: "a capable character that does best with clear structure", hard: "a self that is built through effort, where health and routine deserve care" },
  career: { house: 10, karaka: "Saturn", varga: 10, also: [6, 2], good: "steady professional growth and visible responsibility", mid: "progress that comes in phases and rewards patience", hard: "changes of direction before the right work is found" },
  finance: { house: 2, karaka: "Jupiter", varga: 2, also: [11, 9], good: "a sound ability to earn, keep and grow resources", mid: "good earning with a need for deliberate saving", hard: "uneven cash flow, where caution and planning matter most" },
  marriage: { house: 7, karaka: "Venus", varga: 9, also: [2, 8], good: "partnership as a source of support", mid: "a rewarding partnership that needs honest negotiation", hard: "lessons through partnership, where timing and clear expectations help" },
  relationships: { house: 5, karaka: "Venus", varga: 9, also: [7, 11], good: "warmth, attraction and ease in forming bonds", mid: "genuine affection, with some mismatch of expectations", hard: "guarded feelings and a slow path to trust" },
  education: { house: 5, karaka: "Mercury", varga: 24, also: [4, 9], good: "quick learning and success in formal study", mid: "solid learning when interest is engaged", hard: "interruptions or a non-linear path through study" },
  family: { house: 4, karaka: "Moon", varga: 12, also: [2, 3], good: "emotional security and supportive roots", mid: "close family ties with some obligations", hard: "distance or duty within the family that asks for patience" },
  property: { house: 4, karaka: "Mars", varga: 4, also: [2, 11], good: "favourable prospects for owning land or a home", mid: "property gained with planning and some delay", hard: "delay or dispute around property, so check documents closely" },
  foreign: { house: 12, karaka: "Rahu", varga: 9, also: [9, 7, 4], good: "a real pull toward living or working abroad", mid: "foreign links and travel more than permanent settlement", hard: "stronger ties to the birthplace than to distant places" },
  spirituality: { house: 9, karaka: "Jupiter", varga: 20, also: [12, 5], good: "a natural inclination to practice and reflection", mid: "interest that deepens with age and experience", hard: "a practical outlook, where meaning is found through work" },
};
export interface VedicContext { chart: VedicChart; bala: BalaRow[]; av: Ashtakavarga; yogas: YogaResult[]; dashas: DashaPeriod[]; running: DashaPeriod[]; transits: GocharaRow[]; now: number }
export const vedicDashas = (c: VedicChart) => mahadashas(c.planets.Moon.lon, c.jd, c.settings.dashaYear);
export const vedicRunning = (c: VedicChart, jd: number, depth = 5) => runningPeriods(vedicDashas(c), jd, depth);

const dignEffect = (d: string) => (d === "exalted" || d === "moolatrikona" ? 2 : d === "own" || d === "great friend" ? 1.5 : d === "friend" ? 0.5 : d === "neutral" ? 0 : d === "enemy" ? -1 : d === "great enemy" ? -1.5 : -2);

export function interpretTopic(x: VedicContext, topic: Topic): Interpretation {
  const { chart: c, bala, av, yogas, running, transits } = x, p = PLAN[topic], P = c.planets, steps: ReasonStep[] = [];
  const add = (stage: string, fact: string, rule: string, effect: number) => steps.push({ stage, fact, rule, effect: Math.max(-2, Math.min(2, Math.round(effect * 10) / 10)) });
  const k = P[p.karaka], lord = c.lordOfHouse[p.house], l = P[lord], sign = c.signOfHouse[p.house];

  if (topic === "personality") {
    add("Ascendant", `${RASHIS[c.asc.sign]} (${SIGNS[c.asc.sign]}) rises in ${NAKSHATRAS[c.asc.nakshatra]}`, `The rising sign describes outward manner: ${LAGNA_TEXT[c.asc.sign]}.`, 0);
    add("Moon", `The Moon is in ${RASHIS[P.Moon.sign]}, ${NAKSHATRAS[P.Moon.nakshatra]} pada ${P.Moon.pada}`, `The birth star describes the habits of mind: ${NAK_TEXT[P.Moon.nakshatra]}.`, 0);
  }
  add("Planetary placement", `${p.karaka}, natural significator of this area, is in ${RASHIS[k.sign]}, house ${k.house}, ${k.dignity}${k.combust ? ", combust" : ""}`, "A significator in a good sign and clear of combustion supports its subject.", dignEffect(k.dignity) - (k.combust ? 1 : 0) + (topic === "foreign" && [3, 7, 9, 12].includes(k.house) ? 1.5 : 0));
  add("House ownership", `The ${ordinal(p.house)} house (${HOUSE_THEME[p.house]}) is ${RASHIS[sign]}, ruled by ${lord}`, `${lord} brings ${GRAHA_THEME[lord]} to this area and is a functional ${l.functional} for this ascendant.`, l.functional === "yogakaraka" ? 1.5 : l.functional === "benefic" ? 1 : l.functional === "malefic" ? -0.5 : 0);
  const abroad = topic === "foreign" || topic === "spirituality";
  add("House placement", `${lord} is in the ${ordinal(l.house)} house (${HOUSE_THEME[l.house]}), ${l.dignity}`, inDusthana(l.house) && !(abroad && l.house === 12) ? "A lord in the 6th, 8th or 12th works against resistance." : "A lord in an angle, trine or gain house can act freely.", (inDusthana(l.house) && !(abroad && l.house === 12) ? -1 : [1, 4, 5, 7, 9, 10, 11].includes(l.house) ? 1 : 0.3) + dignEffect(l.dignity) * 0.5);
  const occ = planetsIn(c, p.house);
  if (occ.length) add("Occupants", `${listAnd(occ)} ${occ.length > 1 ? "occupy" : "occupies"} the house`, "Natural benefics ease a house; malefics make it work harder, though they do well in 3, 6, 10 and 11.", occ.reduce((a, g) => a + (P[g].naturalBenefic ? 1 : [3, 6, 10, 11].includes(p.house) ? 0.5 : -0.8), 0));
  const asp = (Object.values(P)).filter((q) => q.aspectsHouses.includes(p.house)).map((q) => q.id);
  add("Aspects", asp.length ? `The house receives the aspect of ${listAnd(asp)}` : "No planet aspects the house", "Jupiter's aspect protects. Saturn's delays and matures, and Mars's adds heat. A lord aspecting its own house strengthens it.", asp.reduce((a, g) => a + (g === lord ? 1 : P[g].naturalBenefic ? 0.8 : -0.5), 0));
  add("Nakshatra", `${lord} is in ${NAKSHATRAS[l.nakshatra]}, whose lord is ${l.nakLord} (house ${P[l.nakLord].house})`, "The star lord shows where the house lord draws its results from.", inDusthana(P[l.nakLord].house) ? -0.5 : 0.5);
  const vd = P[lord].vargas[p.varga], strongV = [0, 3, 6, 9, 4, 8].includes((vd - c.asc.vargas[p.varga] + 12) % 12);
  add("Divisional chart", `In D${p.varga}, ${lord} is in ${RASHIS[vd]}, the ${ordinal(houseFrom(c.asc.vargas[p.varga], vd))} from that chart's ascendant`, "The divisional chart confirms or tempers the promise of the main chart.", strongV ? 1 : [5, 7, 11].includes((vd - c.asc.vargas[p.varga] + 12) % 12) ? -1 : 0);
  const b = bala.find((r) => r.planet === lord), s = av.sav[sign];
  add("Strength", `${lord} has ${b ? `${b.rupas.toFixed(2)} rupas (${Math.round(b.ratio * 100)}% of its requirement)` : "no Shadbala value"}; the house has ${s} bindus`, "Above 100% Shadbala and above 28 bindus are supportive.", (b ? Math.max(-1, Math.min(1, (b.ratio - 1) * 3)) : 0) + Math.max(-1, Math.min(1, (s - 28) / 5)));
  const rel = yogas.filter((y) => y.verdict !== "cancelled" && y.category !== "Pattern" && y.houses.includes(p.house)).slice(0, 2);
  if (rel.length) add("Yogas", rel.map((y) => `${y.name} (${y.verdict}, ${y.strength}/100)`).join("; "), "Yogas involving this house are weighed by their strength, not merely counted.", rel.reduce((a, y) => a + (y.category === "Challenging" ? -1 : 1) * (y.strength / 60), 0));
  if (running.length >= 2) {
    const active = [running[0].lord, running[1].lord], hs = [p.house, ...p.also], hit = active.filter((g) => hs.includes(P[g].house) || P[g].owns.some((h) => hs.includes(h)) || g === p.karaka);
    add("Dasha", `Running ${running[0].lord} Mahadasha, ${running[1].lord} Antardasha`, hit.length ? `${listAnd([...new Set(hit)])} ${new Set(hit).size > 1 ? "are" : "is"} linked to this area, so it is active now.` : "Neither period lord is directly linked to this area, so it stays in the background for now.", hit.length ? (hit.some((g) => isStrongDignity(P[g].dignity)) ? 1 : hit.some((g) => isWeakDignity(P[g].dignity)) ? -0.5 : 0.5) : 0);
  }
  const jup = transits.find((t) => t.planet === "Jupiter"), sat = transits.find((t) => t.planet === "Saturn");
  if (jup && sat) {
    const target = c.signOfHouse[p.house], jh = [1, 5, 7, 9].includes(houseFrom(jup.sign, target)), sh = [1, 3, 7, 10].includes(houseFrom(sat.sign, target));
    add("Transit", `Jupiter is in ${RASHIS[jup.sign]} and Saturn in ${RASHIS[sat.sign]}`, jh && sh ? "Both touch this house. This double transit is the classical trigger for events." : jh ? "Jupiter touches this house, which opens opportunity." : sh ? "Saturn touches this house, which asks for effort and commitment." : "Neither touches this house at present.", jh && sh ? 1 : jh ? 1 : sh ? -0.5 : 0);
  }
  const score = scoreSteps(steps), tone = toneOf(score);
  const best = [...steps].sort((a, z) => z.effect - a.effect)[0], worst = [...steps].sort((a, z) => a.effect - z.effect)[0];
  const lead = topic === "personality" ? `With ${SIGNS[c.asc.sign]} rising, the manner is ${LAGNA_TEXT[c.asc.sign]}. Inwardly, a ${NAKSHATRAS[P.Moon.nakshatra]} Moon is ${NAK_TEXT[P.Moon.nakshatra]}. ` : "";
  const summary = `${lead}The chart indicates ${tone === "supportive" ? p.good : tone === "mixed" ? p.mid : p.hard}. ${best.effect > 0.4 ? `In its favour: ${best.fact}. ` : ""}${worst.effect < -0.4 ? `Working against it: ${worst.fact}.` : "No single factor works strongly against it."}`;
  return { topic, title: TOPIC_LABEL[topic], summary, score, tone, steps, caveat: DISCLAIMER };
}
export const interpretAll = (x: VedicContext) => TOPICS.map((t) => interpretTopic(x, t));

export interface DashaReading { lord: Graha; text: string; themes: string[]; tone: "supportive" | "mixed" | "demanding" }
/** Reading of a dasha lord from its own condition in the chart. */
export function readDashaLord(c: VedicChart, bala: BalaRow[], g: Graha): DashaReading {
  const p = c.planets[g], r = bala.find((b) => b.planet === g)?.ratio ?? 1, via = p.owns.length ? null : p.signLord;
  const v = dignEffect(p.dignity) + (p.functional === "yogakaraka" ? 2 : p.functional === "benefic" ? 1 : p.functional === "malefic" ? -1 : 0) + (inDusthana(p.house) ? -1 : 0.5) + (r - 1) * 2 - (p.combust ? 1 : 0);
  const tone = v > 1.2 ? "supportive" : v < -1 ? "demanding" : "mixed", hs = [...new Set([p.house, ...p.owns, ...(via ? [c.planets[via].house] : [])])];
  return { lord: g, tone, themes: hs.map((h) => HOUSE_THEME[h]), text: `${g} is in the ${ordinal(p.house)} house in ${RASHIS[p.sign]} (${p.dignity})${p.owns.length ? ` and rules house${p.owns.length > 1 ? "s" : ""} ${listAnd(p.owns.map(String))}` : `, acting through its dispositor ${via}`}. Its period brings forward ${hs.slice(0, 3).map((h) => HOUSE_THEME[h]).join("; ")}. ${tone === "supportive" ? "The planet is well placed to deliver." : tone === "demanding" ? "The planet is under strain, so results ask for more effort and care." : "Results are mixed and follow the sub-period lord closely."}` };
}
/** Important life periods: every Mahadasha graded, plus sub-periods of yogakaraka and strong lords. */
export function lifePeriods(x: VedicContext) {
  return x.dashas.map((d) => ({ ...d, reading: readDashaLord(x.chart, x.bala, d.lord), current: x.now >= d.start && x.now < d.end }));
}
