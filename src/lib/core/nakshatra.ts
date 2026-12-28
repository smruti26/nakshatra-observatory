import { norm360 } from "./angles";

/** Nakshatra and Vimshottari proportion tables: reference arithmetic shared by the sidereal engines, no interpretation. */
export type Graha = "Sun" | "Moon" | "Mars" | "Mercury" | "Jupiter" | "Venus" | "Saturn" | "Rahu" | "Ketu";
export const GRAHAS: Graha[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
export const DASHA_ORDER: Graha[] = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
export const DASHA_YEARS: Record<Graha, number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
export const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
  "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta",
  "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
export const NAK_SPAN = 360 / 27;
export const nakIndex = (lon: number) => Math.floor(norm360(lon) / NAK_SPAN + 1e-12) % 27;
export const padaOf = (lon: number) => Math.floor((norm360(lon) % NAK_SPAN) / (NAK_SPAN / 4) + 1e-12) + 1;
export const nakLord = (i: number): Graha => DASHA_ORDER[i % 9];

export interface DashaPeriod { lord: Graha; path: Graha[]; start: number; end: number; level: number }
/** Nine sub-periods in Vimshottari proportion, starting from the parent's own lord. */
export function subPeriods(p: DashaPeriod): DashaPeriod[] {
  const i0 = DASHA_ORDER.indexOf(p.lord), span = p.end - p.start;
  let s = p.start;
  return Array.from({ length: 9 }, (_, k) => {
    const lord = DASHA_ORDER[(i0 + k) % 9];
    const e = k === 8 ? p.end : s + (span * DASHA_YEARS[lord]) / 120;
    const r = { lord, path: [...p.path, lord], start: s, end: e, level: p.level + 1 };
    s = e;
    return r;
  });
}
/** Mahadashas from the sidereal Moon. The first one starts before birth. */
export function mahadashas(moonLon: number, birthJd: number, yearDays: number): DashaPeriod[] {
  const n = nakIndex(moonLon), lord0 = nakLord(n), elapsed = (norm360(moonLon) % NAK_SPAN) / NAK_SPAN;
  let s = birthJd - elapsed * DASHA_YEARS[lord0] * yearDays;
  const i0 = DASHA_ORDER.indexOf(lord0);
  return Array.from({ length: 9 }, (_, k) => {
    const lord = DASHA_ORDER[(i0 + k) % 9], e = s + DASHA_YEARS[lord] * yearDays;
    const r = { lord, path: [lord], start: s, end: e, level: 1 };
    s = e;
    return r;
  });
}
/** Running periods at a moment, from Mahadasha down to `depth` (5 = Prana). */
export function runningPeriods(maha: DashaPeriod[], jd: number, depth = 5): DashaPeriod[] {
  const out: DashaPeriod[] = [];
  let level = maha;
  while (out.length < depth) {
    const p = level.find((x) => jd >= x.start && jd < x.end);
    if (!p) break;
    out.push(p);
    level = subPeriods(p);
  }
  return out;
}
