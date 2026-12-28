import type { Graha } from "@/lib/core/nakshatra";
import { houseFrom } from "@/lib/core/angles";
import { SIGN_LORD } from "./constants";
import type { VedicChart } from "./chart";

/** Jaimini sub-system. Uses sign aspects and movable significators, and never the Parashari planetary aspects. */
export const KARAKA_NAMES = ["Atmakaraka", "Amatyakaraka", "Bhratrikaraka", "Matrikaraka", "Putrakaraka", "Gnatikaraka", "Darakaraka"];
const KARAKA_8 = ["Atmakaraka", "Amatyakaraka", "Bhratrikaraka", "Matrikaraka", "Pitrikaraka", "Putrakaraka", "Gnatikaraka", "Darakaraka"];
export const KARAKA_MEANING: Record<string, string> = { Atmakaraka: "the soul's central lesson", Amatyakaraka: "career and counsel", Bhratrikaraka: "siblings and teachers", Matrikaraka: "mother and home", Pitrikaraka: "father", Putrakaraka: "children and creativity", Gnatikaraka: "rivals, relatives and obstacles", Darakaraka: "spouse and partners" };

export interface CharaPeriod { sign: number; years: number; start: number; end: number; sub: { sign: number; start: number; end: number }[] }
export interface JaiminiResult { karakas: { name: string; planet: Graha; degree: number }[]; karakamsa: number; swamsa: number; arudhas: { house: number; sign: number; label: string }[]; rashiAspects: Record<number, number[]>; charaDasha: CharaPeriod[] }

/** Movable signs aspect fixed signs except the adjacent one, fixed aspect movable except the adjacent one, dual aspect dual. */
export function rashiDrishti(s: number): number[] {
  const m = s % 3;
  if (m === 2) return [s + 3, s + 6, s + 9].map((x) => x % 12);
  const cands = Array.from({ length: 12 }, (_, i) => i).filter((x) => x % 3 === (m === 0 ? 1 : 0));
  const adjacent = m === 0 ? (s + 1) % 12 : (s + 11) % 12;
  return cands.filter((x) => x !== adjacent);
}
const co = (c: VedicChart, s: number) => Object.values(c.planets).filter((p) => p.sign === s).length;
/** Scorpio and Aquarius have two lords in Jaimini; the stronger one is used (not in the sign, then more companions, then higher degree). */
export function jaiminiLord(c: VedicChart, sign: number): Graha {
  if (sign !== 7 && sign !== 10) return SIGN_LORD[sign];
  const [a, b]: Graha[] = sign === 7 ? ["Mars", "Ketu"] : ["Saturn", "Rahu"];
  const A = c.planets[a], B = c.planets[b];
  if (A.sign === sign && B.sign !== sign) return b;
  if (B.sign === sign && A.sign !== sign) return a;
  const ca = co(c, A.sign), cb = co(c, B.sign);
  if (ca !== cb) return ca > cb ? a : b;
  return A.degree >= B.degree ? a : b;
}
export function arudha(c: VedicChart, house: number): number {
  const s = c.signOfHouse[house], l = c.planets[jaiminiLord(c, s)].sign, d = houseFrom(s, l);
  const a = (l + d - 1) % 12, h = houseFrom(s, a);
  // The arudha may not fall in the house itself or its 7th; it then moves to the 10th from there.
  return h === 1 || h === 7 ? (a + 9) % 12 : a;
}
const DIRECT = [0, 1, 2, 6, 7, 8]; // savya signs in K. N. Rao's Chara dasha

export function charaDasha(c: VedicChart): CharaPeriod[] {
  const lagna = c.asc.sign, forward = DIRECT.includes((lagna + 8) % 12), order = Array.from({ length: 12 }, (_, i) => (forward ? lagna + i : lagna - i + 12) % 12);
  let t = c.jd;
  return order.map((s) => {
    const l = c.planets[jaiminiLord(c, s)].sign;
    const count = DIRECT.includes(s) ? houseFrom(s, l) : houseFrom(l, s);
    const years = count === 1 ? 12 : count - 1, start = t, len = years * c.settings.dashaYear;
    t += len;
    // Antardashas start from the sign after the dasha sign and finish with the dasha sign itself.
    const dir = DIRECT.includes((s + 8) % 12) ? 1 : -1;
    return { sign: s, years, start, end: t, sub: Array.from({ length: 12 }, (_, i) => ({ sign: (s + dir * (i + 1) + 24) % 12, start: start + (len * i) / 12, end: start + (len * (i + 1)) / 12 })) };
  });
}
export function jaimini(c: VedicChart): JaiminiResult {
  const eight = c.settings.karakas === 8;
  const list = (["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", ...(eight ? ["Rahu"] : [])] as Graha[])
    .map((g) => ({ planet: g, degree: g === "Rahu" ? 30 - c.planets[g].degree : c.planets[g].degree })).sort((a, b) => b.degree - a.degree);
  const names = eight ? KARAKA_8 : KARAKA_NAMES, ak = list[0].planet;
  return { karakas: list.map((x, i) => ({ name: names[i], ...x })), karakamsa: c.planets[ak].vargas[9], swamsa: c.asc.vargas[9],
    arudhas: Array.from({ length: 12 }, (_, i) => ({ house: i + 1, sign: arudha(c, i + 1), label: i === 0 ? "AL (Arudha Lagna)" : i === 11 ? "UL (Upapada)" : `A${i + 1}` })),
    rashiAspects: Object.fromEntries(Array.from({ length: 12 }, (_, s) => [s, rashiDrishti(s)])), charaDasha: charaDasha(c) };
}
