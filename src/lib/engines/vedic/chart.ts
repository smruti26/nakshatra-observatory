import { bodyPosition, nodePosition, type NodeType, type Body, nextRiseSet } from "@/lib/core/ephemeris";
import { ayanamsa, ayanamsaOffset, toSidereal, type AyanamsaId } from "@/lib/core/ayanamsa";
import { houses, houseOf } from "@/lib/core/houses";
import { degInSign, diff180, houseFrom, norm360, separation, signOf } from "@/lib/core/angles";
import { GRAHAS, nakIndex, nakLord, padaOf, type Graha } from "@/lib/core/nakshatra";
import { ASPECTS, COMBUST, DUSTHANA, EXALT, KENDRA, MOOLATRIKONA, OWN, SEVEN, SIGN_LORD, naturalRelation, type Varga } from "./constants";
import { VARGAS, vargaSign } from "./vargas";

export interface VedicSettings { ayanamsa: AyanamsaId; node: NodeType; dashaYear: number; karakas: 7 | 8 }
export const DEFAULT_VEDIC: VedicSettings = { ayanamsa: "lahiri", node: "mean", dashaYear: 365.25, karakas: 7 };
export type Dignity = "exalted" | "moolatrikona" | "own" | "great friend" | "friend" | "neutral" | "enemy" | "great enemy" | "debilitated";
export type FunctionalNature = "yogakaraka" | "benefic" | "neutral" | "malefic";
export interface VedicPlanet {
  id: Graha; lon: number; lat: number; speed: number; declination: number; retrograde: boolean;
  sign: number; degree: number; house: number; bhavaChalit: number; nakshatra: number; pada: number; nakLord: Graha; signLord: Graha;
  dignity: Dignity; combust: boolean; sunDistance: number; vargottama: boolean; vargas: Record<Varga, number>; navamsaDignity: Dignity;
  owns: number[]; aspectsHouses: number[]; aspectedBy: Graha[]; conjunct: Graha[]; naturalBenefic: boolean; functional: FunctionalNature; functionalReason: string;
  avasthas: { baladi: string; jagradadi: string; deeptadi: string };
}
export interface VedicChart {
  jd: number; lat: number; lon: number; settings: VedicSettings; ayanamsaValue: number;
  asc: { lon: number; sign: number; degree: number; nakshatra: number; pada: number; vargas: Record<Varga, number> };
  mc: number; planets: Record<Graha, VedicPlanet>; signOfHouse: number[]; lordOfHouse: Graha[];
  /** Sripati bhava starts, for the Bhava Chalit view. */ bhavaCusps: number[]; bhavaMid: number[]; isDay: boolean; sunrise: number; sunset: number; nextSunrise: number; warnings: string[];
}

export const allVargas = (lon: number) => Object.fromEntries(VARGAS.map((v) => [v.d, vargaSign(lon, v.d)])) as Record<Varga, number>;

/** Dignity in a sign. `deg` limits moolatrikona and exaltation where the degree is known. */
export function dignityIn(g: Graha, sign: number, deg: number | null, relation: (lord: Graha) => number): Dignity {
  const exS = signOf(EXALT[g]);
  if (sign === (exS + 6) % 12) return "debilitated";
  const mt = MOOLATRIKONA[g];
  // Mercury in Virgo and the Moon in Taurus hold exaltation first and moolatrikona after it.
  if (sign === exS && !(deg !== null && ((g === "Mercury" && deg > 15) || (g === "Moon" && deg > 3)))) return "exalted";
  if (mt && mt[0] === sign && (deg === null || (deg >= mt[1] && deg < mt[2]))) return "moolatrikona";
  if (OWN[g].includes(sign)) return "own";
  if (sign === exS) return "exalted";
  const r = relation(SIGN_LORD[sign]);
  return r >= 2 ? "great friend" : r === 1 ? "friend" : r === 0 ? "neutral" : r === -1 ? "enemy" : "great enemy";
}
/** Panchadha maitri: natural plus temporary friendship from D1 placement. */
export function compoundRelation(a: Graha, b: Graha, signs: Record<Graha, number>): number {
  if (a === b) return 2;
  const h = houseFrom(signs[a], signs[b]);
  return naturalRelation(a, b) + ([2, 3, 4, 10, 11, 12].includes(h) ? 1 : -1);
}

/** Functional nature from house lordship, following the principles of Laghu Parashari. */
export function functionalNature(g: Graha, lagna: number): { nature: FunctionalNature; reason: string } {
  const owned = OWN[g].map((s) => houseFrom(lagna, s)).sort((a, b) => a - b);
  if (!owned.length) return { nature: "neutral", reason: "Nodes own no sign; they act through their dispositor and companions." };
  const o = `Rules house${owned.length > 1 ? "s" : ""} ${owned.join(" and ")}. `;
  const has = (xs: number[]) => owned.some((h) => xs.includes(h));
  if (has([5, 9]) && has([4, 7, 10])) return { nature: "yogakaraka", reason: o + "One planet ruling both an angle and a trine is a yogakaraka." };
  if (owned.includes(1)) return { nature: "benefic", reason: o + "The lagna lord is always treated as favourable." };
  if (has([5, 9])) return { nature: "benefic", reason: o + "Trinal lordship makes a planet favourable." };
  if (has([3, 6, 11])) return { nature: "malefic", reason: o + "Lordship of 3, 6 or 11 makes a planet unfavourable." };
  if (has([8])) return g === "Sun" || g === "Moon" ? { nature: "neutral", reason: o + "The Sun and Moon are exempt from the 8th-lord blemish." } : { nature: "malefic", reason: o + "Lordship of the 8th is unfavourable." };
  if (has([4, 7, 10])) {
    const benefic = ["Jupiter", "Venus", "Mercury", "Moon"].includes(g);
    return benefic ? { nature: "neutral", reason: o + "A natural benefic ruling an angle loses some of its good (kendradhipati dosha)." } : { nature: "neutral", reason: o + "A natural malefic ruling an angle loses some of its harm." };
  }
  return { nature: "neutral", reason: o + "Lords of 2 and 12 act according to their association." };
}

const BALADI = ["Bala (infant)", "Kumara (youth)", "Yuva (adult)", "Vriddha (old)", "Mrita (spent)"];

export function computeVedicChart(input: { jd: number; lat: number; lon: number }, settings: VedicSettings = DEFAULT_VEDIC): VedicChart {
  const { jd, lat, lon } = input, warnings: string[] = [];
  const off = ayanamsaOffset(jd, settings.ayanamsa);
  const h = houses(jd, lat, lon, "porphyry");
  const ascLon = toSidereal(h.asc, off), lagna = signOf(ascLon);
  const mids = h.cusps.map((c) => toSidereal(c, off));
  const starts = mids.map((m, i) => { const prev = mids[(i + 11) % 12]; return norm360(prev + norm360(m - prev) / 2); });

  const raw = {} as Record<Graha, { lon: number; lat: number; speed: number; declination: number; retrograde: boolean }>;
  for (const g of GRAHAS) {
    const p = g === "Rahu" || g === "Ketu" ? nodePosition(jd, settings.node) : bodyPosition(g as Body, jd);
    raw[g] = { ...p, lon: toSidereal(p.lon + (g === "Ketu" ? 180 : 0), off), declination: g === "Ketu" ? -p.declination : p.declination, retrograde: g === "Rahu" || g === "Ketu" ? true : p.retrograde };
  }
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, signOf(raw[g].lon)])) as Record<Graha, number>;
  const waxing = norm360(raw.Moon.lon - raw.Sun.lon) < 180;
  const mercuryAfflicted = (["Sun", "Mars", "Saturn", "Rahu", "Ketu"] as Graha[]).some((g) => signs[g] === signs.Mercury) && !(["Jupiter", "Venus"] as Graha[]).some((g) => signs[g] === signs.Mercury);
  const benefic: Record<Graha, boolean> = { Sun: false, Moon: waxing, Mars: false, Mercury: !mercuryAfflicted, Jupiter: true, Venus: true, Saturn: false, Rahu: false, Ketu: false };

  const planets = {} as Record<Graha, VedicPlanet>;
  for (const g of GRAHAS) {
    const p = raw[g], s = signs[g], deg = degInSign(p.lon), vargas = allVargas(p.lon);
    const rel = (l: Graha) => compoundRelation(g, l, signs);
    const sunDistance = separation(p.lon, raw.Sun.lon), orb = COMBUST[g];
    const combust = !!orb && sunDistance <= orb[p.retrograde ? 1 : 0];
    const dignity = dignityIn(g, s, deg, rel), house = houseFrom(lagna, s);
    const fn = functionalNature(g, lagna);
    const strongSign = ["exalted", "moolatrikona", "own"].includes(dignity);
    const b = Math.floor(deg / 6);
    planets[g] = {
      id: g, ...p, sign: s, degree: deg, house, bhavaChalit: houseOf(p.lon, starts), nakshatra: nakIndex(p.lon), pada: padaOf(p.lon), nakLord: nakLord(nakIndex(p.lon)), signLord: SIGN_LORD[s],
      dignity, combust, sunDistance, vargottama: vargas[9] === s, vargas, navamsaDignity: dignityIn(g, vargas[9], null, rel),
      owns: OWN[g].map((x) => houseFrom(lagna, x)).sort((a, c) => a - c),
      aspectsHouses: ASPECTS[g].map((a) => ((house + a - 2) % 12) + 1),
      aspectedBy: GRAHAS.filter((o) => o !== g && ASPECTS[o].includes(houseFrom(signs[o], s))), conjunct: GRAHAS.filter((o) => o !== g && signs[o] === s),
      naturalBenefic: benefic[g], functional: fn.nature, functionalReason: fn.reason,
      avasthas: {
        baladi: BALADI[s % 2 === 0 ? b : 4 - b],
        jagradadi: strongSign ? "Jagrat (awake)" : dignity === "debilitated" || dignity === "enemy" || dignity === "great enemy" ? "Sushupti (asleep)" : "Swapna (dreaming)",
        deeptadi: combust ? "Kopa (angry, combust)" : ({ exalted: "Deepta (radiant)", moolatrikona: "Swastha (content)", own: "Swastha (content)", "great friend": "Pramudita (joyful)", friend: "Shanta (peaceful)", neutral: "Deena (subdued)",
          enemy: "Duhkhita (distressed)", "great enemy": "Vikala (impaired)", debilitated: "Khala (base)" } as const)[dignity],
      },
    };
  }
  // Solar day containing the birth, used by Panchang-based strengths.
  let sunrise = nextRiseSet("sunrise", jd - 1.02, lat, lon, 1.2), nextSunrise = sunrise === null ? null : nextRiseSet("sunrise", sunrise + 0.01, lat, lon, 1.2);
  if (nextSunrise !== null && nextSunrise <= jd) { sunrise = nextSunrise; nextSunrise = nextRiseSet("sunrise", sunrise + 0.01, lat, lon, 1.2); }
  let sunset = sunrise === null ? null : nextRiseSet("sunset", sunrise, lat, lon, 1.2);
  if (sunrise === null || sunset === null || nextSunrise === null) {
    const noon = Math.floor(jd + lon / 360) - lon / 360;
    sunrise = noon - 0.25 > jd ? noon - 1.25 : noon - 0.25; sunset = sunrise + 0.5; nextSunrise = sunrise + 1;
    warnings.push("The Sun does not rise and set normally here on this date. Day-based strengths assume 6:00–18:00 local mean time.");
  }
  return {
    jd, lat, lon, settings, ayanamsaValue: ayanamsa(jd, settings.ayanamsa), mc: toSidereal(h.mc, off),
    asc: { lon: ascLon, sign: lagna, degree: degInSign(ascLon), nakshatra: nakIndex(ascLon), pada: padaOf(ascLon), vargas: allVargas(ascLon) },
    planets, signOfHouse: [-1, ...Array.from({ length: 12 }, (_, i) => (lagna + i) % 12)], lordOfHouse: ["Sun" as Graha, ...Array.from({ length: 12 }, (_, i) => SIGN_LORD[(lagna + i) % 12])],
    bhavaCusps: starts, bhavaMid: mids, isDay: jd >= sunrise && jd < sunset, sunrise, sunset, nextSunrise, warnings,
  };
}
export const isStrongDignity = (d: Dignity) => ["exalted", "moolatrikona", "own", "great friend"].includes(d);
export const isWeakDignity = (d: Dignity) => ["debilitated", "enemy", "great enemy"].includes(d);
export const inKendra = (h: number) => KENDRA.includes(h);
export const inDusthana = (h: number) => DUSTHANA.includes(h);
export const planetsIn = (c: VedicChart, house: number) => GRAHAS.filter((g) => c.planets[g].house === house);
export const signedElongation = (c: VedicChart) => diff180(c.planets.Moon.lon, c.planets.Sun.lon);
export { SEVEN };
