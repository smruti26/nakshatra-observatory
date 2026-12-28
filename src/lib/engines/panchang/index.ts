import { nextRiseSet, tropicalLongitude } from "@/lib/core/ephemeris";
import { ayanamsaOffset, toSidereal, type AyanamsaId } from "@/lib/core/ayanamsa";
import { diff180, norm360, signOf } from "@/lib/core/angles";
import { NAKSHATRAS, NAK_SPAN, nakIndex, nakLord, padaOf } from "@/lib/core/nakshatra";
import { localDate, localMidnight, weekdayInZone } from "@/lib/core/time";
import { RASHIS } from "@/lib/core/zodiac";

export interface Place { lat: number; lon: number; timezone: string }
export const TITHIS = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"];
export const tithiName = (i: number) => (i === 14 ? "Purnima" : i === 29 ? "Amavasya" : TITHIS[i % 15]);
export const pakshaOf = (i: number) => (i < 15 ? "Shukla" : "Krishna");
export const YOGAS = ["Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana", "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti"];
export const VARAS = ["Ravivara", "Somavara", "Mangalavara", "Budhavara", "Guruvara", "Shukravara", "Shanivara"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MASA = ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada", "Ashwina", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna"];
export const RITU = ["Vasanta (spring)", "Grishma (summer)", "Varsha (monsoon)", "Sharad (autumn)", "Hemanta (pre-winter)", "Shishira (winter)"];
const KAR = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti (Bhadra)"];
export const karanaName = (i: number) => (i === 0 ? "Kimstughna" : i >= 57 ? ["Shakuni", "Chatushpada", "Naga"][i - 57] : KAR[(i - 1) % 7]);

const elong = (jd: number) => norm360(tropicalLongitude("Moon", jd) - tropicalLongitude("Sun", jd));
export const tithiAt = (jd: number) => Math.floor(elong(jd) / 12) % 30;
/** First time after jd that an always-increasing angle reaches `target`. `rate` is its mean speed in degrees per day. */
function reach(f: (jd: number) => number, target: number, jd: number, rate: number): number {
  let t = jd + norm360(target - f(jd)) / rate;
  for (let i = 0; i < 20; i++) { const d = diff180(f(t), target); if (Math.abs(d) < 1e-6) break; t -= d / rate; }
  return t;
}
const sid = (b: "Sun" | "Moon", jd: number, a: AyanamsaId) => toSidereal(tropicalLongitude(b, jd), ayanamsaOffset(jd, a));

export interface Limb { index: number; name: string; start: number; end: number; extra?: string }
/** All values of a limb that run between two moments. */
function limbs(f: (jd: number) => number, size: number, rate: number, from: number, to: number, name: (i: number) => string, extra?: (i: number, jd: number) => string): Limb[] {
  const out: Limb[] = [], count = Math.round(360 / size); let t = from;
  while (t < to && out.length < 6) { const i = Math.floor(f(t) / size + 1e-9) % count, end = reach(f, norm360((i + 1) * size), t, rate), start = reach(f, i * size, t - size / rate * 1.6, rate); out.push({ index: i, name: name(i), start: start > t ? t : start, end, extra: extra?.(i, t) }); t = end + 1e-4; }
  return out;
}
export interface Span { name: string; start: number; end: number; quality: "good" | "avoid" | "neutral" }
export interface Panchang {
  date: string; place: Place; weekday: number; vara: string; sunrise: number | null; sunset: number | null; nextSunrise: number | null; moonrise: number | null; moonset: number | null;
  tithi: Limb[]; nakshatra: Limb[]; yoga: Limb[]; karana: Limb[]; paksha: string; amantaMonth: string; purnimantaMonth: string; adhika: boolean; shakaYear: number; vikramYear: number; ritu: string; ayana: string; sunSign: string; moonSign: string;
  inauspicious: Span[]; auspicious: Span[]; choghadiya: { day: Span[]; night: Span[] }; festivals: Festival[]; warning?: string;
}
const CHO: [string, Span["quality"]][] = [["Udveg", "avoid"], ["Char", "neutral"], ["Labh", "good"], ["Amrit", "good"], ["Kaal", "avoid"], ["Shubh", "good"], ["Rog", "avoid"]];
const CHO_DAY = [0, 3, 6, 2, 5, 1, 4], CHO_NIGHT = [5, 1, 4, 0, 3, 6, 2];

const conjunctionBefore = (jd: number): number => { let t = jd - elong(jd) / 12.190749; for (let i = 0; i < 20; i++) { const d = diff180(elong(t), 0); if (Math.abs(d) < 1e-7) break; t -= d / 12.190749; } return t > jd ? conjunctionBefore(t - 2) : t; };
export interface LunarMonth { start: number; end: number; index: number; adhika: boolean }
/** Amanta month holding jd. It is named from the Sun's sign at the opening new moon; a month without a sankranti is adhika. */
export function lunarMonth(jd: number, a: AyanamsaId = "lahiri"): LunarMonth { const start = conjunctionBefore(jd), end = reach(elong, 0, start + 25, 12.190749), s0 = signOf(sid("Sun", start, a)), s1 = signOf(sid("Sun", end, a)); return { start, end, index: (s0 + 1) % 12, adhika: s0 === s1 }; }

export function sunTimes(date: string, p: Place) {
  const mid = localMidnight(date, p.timezone), sunrise = nextRiseSet("sunrise", mid, p.lat, p.lon, 1), sunset = sunrise === null ? null : nextRiseSet("sunset", sunrise, p.lat, p.lon, 1), nextSunrise = sunrise === null ? null : nextRiseSet("sunrise", sunrise + 0.3, p.lat, p.lon, 1.2);
  return { mid, sunrise, sunset, nextSunrise };
}
/** Weekday of the Hindu day, which runs from sunrise to sunrise. */
export function hinduWeekday(jd: number, p: Place): number { const { sunrise } = sunTimes(localDate(jd, p.timezone), p), w = weekdayInZone(jd, p.timezone); return sunrise !== null && jd < sunrise ? (w + 6) % 7 : w; }

export function computePanchang(date: string, p: Place, a: AyanamsaId = "lahiri", withFestivals = true): Panchang {
  const { mid, sunrise, sunset, nextSunrise } = sunTimes(date, p), sr = sunrise ?? mid + 0.25, ss = sunset ?? mid + 0.75, nsr = nextSunrise ?? sr + 1;
  const wd = weekdayInZone(mid + 0.5, p.timezone), day = ss - sr, night = nsr - ss, e8 = day / 8, seg = (n: number): [number, number] => [sr + (n - 1) * e8, sr + n * e8];
  const yogaF = (jd: number) => norm360(sid("Sun", jd, a) + sid("Moon", jd, a));
  const tithi = limbs(elong, 12, 12.190749, sr, nsr, (i) => tithiName(i), (i) => pakshaOf(i)), t0 = tithi[0].index, m = lunarMonth(sr, a);
  const span = (name: string, [start, end]: [number, number], quality: Span["quality"]): Span => ({ name, start, end, quality }), mu = day / 15, nmu = night / 15;
  const sunS = signOf(sid("Sun", sr, a)), gy = Number(date.slice(0, 4)), newYear = Number(date.slice(5, 7)) <= 4 && m.index >= 8 ? 1 : 0; // Chaitra falls in March or April
  const cho = (start: number, len: number, first: number, order: number[]) => Array.from({ length: 8 }, (_, i) => { const [n, q] = CHO[(first + i * (order === CHO_DAY ? 1 : 5)) % 7]; return span(n, [start + (i * len) / 8, start + ((i + 1) * len) / 8], q); });
  const pm = t0 >= 15 && !m.adhika ? (m.index + 1) % 12 : m.index;
  return { date, place: p, weekday: wd, vara: VARAS[wd], sunrise, sunset, nextSunrise, moonrise: nextRiseSet("moonrise", mid, p.lat, p.lon, 1), moonset: nextRiseSet("moonset", mid, p.lat, p.lon, 1), tithi,
    nakshatra: limbs((j) => sid("Moon", j, a), NAK_SPAN, 13.17636, sr, nsr, (i) => NAKSHATRAS[i], (i, j) => `Lord ${nakLord(i)}, pada ${padaOf(sid("Moon", j, a))} at start`), yoga: limbs(yogaF, NAK_SPAN, 14.16201, sr, nsr, (i) => YOGAS[i]), karana: limbs(elong, 6, 12.190749, sr, nsr, karanaName),
    paksha: pakshaOf(t0), amantaMonth: MASA[m.index], purnimantaMonth: MASA[pm], adhika: m.adhika, shakaYear: gy - 78 - newYear, vikramYear: gy + 57 - newYear, ritu: RITU[Math.floor(m.index / 2)],
    ayana: norm360(tropicalLongitude("Sun", sr) - 270) < 180 ? "Uttarayana" : "Dakshinayana", sunSign: RASHIS[sunS], moonSign: RASHIS[signOf(sid("Moon", sr, a))],
    inauspicious: [span("Rahu Kalam", seg([8, 2, 7, 5, 6, 4, 3][wd]), "avoid"), span("Yamaganda", seg([5, 4, 3, 2, 1, 7, 6][wd]), "avoid"), span("Gulika Kalam", seg([7, 6, 5, 4, 3, 2, 1][wd]), "avoid")],
    auspicious: [span("Brahma Muhurta", [sr - 2 * nmu, sr - nmu], "good"), span(wd === 3 ? "Abhijit Muhurta (not used on Wednesday)" : "Abhijit Muhurta", [sr + 7 * mu, sr + 8 * mu], wd === 3 ? "neutral" : "good"), span("Vijaya Muhurta", [sr + 10 * mu, sr + 11 * mu], "good"), span("Pradosha", [ss, ss + 3 * nmu], "neutral"), span("Nishita", [ss + 7 * nmu, ss + 8 * nmu], "neutral")],
    choghadiya: { day: cho(sr, day, CHO_DAY[wd], CHO_DAY), night: cho(ss, night, CHO_NIGHT[wd], CHO_NIGHT) }, festivals: withFestivals ? festivalsInRange(date, date, p, a) : [], warning: sunrise === null ? "The Sun does not rise and set here on this date, so civil 6:00 and 18:00 are used." : undefined };
}

export interface Festival { date: string; name: string; kind: "festival" | "ekadashi" | "purnima" | "amavasya" | "sankranti" | "vrata"; note: string }
type Rule = "sunrise" | "madhyahna" | "aparahna" | "pradosha" | "nishita" | "moonrise" | "arunodaya";
/** Amanta month, tithi index (0-29) and the part of the day at which that tithi must be present. */
const FEST: [string, number, number, Rule, string][] = [
  ["Ugadi / Gudi Padwa", 0, 0, "sunrise", "Lunar new year in the Deccan"], ["Rama Navami", 0, 8, "madhyahna", "Birth of Rama"], ["Hanuman Jayanti", 0, 14, "sunrise", "North Indian date"], ["Akshaya Tritiya", 1, 2, "madhyahna", "Auspicious for beginnings"], ["Buddha Purnima", 1, 14, "sunrise", "Birth of the Buddha"],
  ["Vat Savitri (Amavasya)", 1, 29, "aparahna", "North Indian date"], ["Ganga Dussehra", 2, 9, "sunrise", "Descent of the Ganga"], ["Rath Yatra", 3, 1, "sunrise", "Jagannath, Puri"], ["Guru Purnima", 3, 14, "sunrise", "Honouring teachers"], ["Hariyali Teej", 4, 2, "sunrise", ""], ["Nag Panchami", 4, 4, "sunrise", ""], ["Raksha Bandhan", 4, 14, "sunrise", "Avoid Bhadra for tying rakhi"],
  ["Krishna Janmashtami", 4, 22, "nishita", "Smarta rule: Ashtami at midnight"], ["Hartalika Teej", 5, 2, "sunrise", ""], ["Ganesh Chaturthi", 5, 3, "madhyahna", ""], ["Anant Chaturdashi", 5, 13, "sunrise", ""], ["Sarva Pitri Amavasya", 5, 29, "aparahna", "End of Pitru Paksha"], ["Sharad Navaratri begins", 6, 0, "sunrise", ""], ["Durga Ashtami", 6, 7, "sunrise", ""], ["Maha Navami", 6, 8, "sunrise", ""],
  ["Vijayadashami (Dussehra)", 6, 9, "aparahna", ""], ["Sharad Purnima", 6, 14, "pradosha", ""], ["Karwa Chauth", 6, 18, "moonrise", "Chaturthi at moonrise"], ["Dhanteras", 6, 27, "pradosha", ""], ["Naraka Chaturdashi", 6, 28, "arunodaya", "Chaturdashi before sunrise"], ["Diwali (Lakshmi Puja)", 6, 29, "pradosha", "Amavasya in the evening"], ["Govardhan Puja", 7, 0, "sunrise", ""], ["Bhai Dooj", 7, 1, "aparahna", ""], ["Chhath Puja", 7, 5, "sunrise", ""], ["Dev Uthani Ekadashi", 7, 10, "sunrise", ""], ["Kartika Purnima", 7, 14, "sunrise", "Dev Deepavali, Guru Nanak Jayanti"],
  ["Gita Jayanti", 8, 10, "sunrise", ""], ["Vasant Panchami", 10, 4, "madhyahna", "Saraswati Puja"], ["Maha Shivaratri", 10, 28, "nishita", "Chaturdashi at midnight"], ["Holika Dahan", 11, 14, "pradosha", "Holi is the following day"] ];
const EKA: Record<number, string> = { 10: "Kamada", 25: "Varuthini", 110: "Mohini", 125: "Apara", 210: "Nirjala", 225: "Yogini", 310: "Devshayani", 325: "Kamika", 410: "Shravana Putrada", 425: "Aja", 510: "Parsva", 525: "Indira", 610: "Papankusha", 625: "Rama", 710: "Devutthana", 725: "Utpanna", 810: "Mokshada", 825: "Saphala", 910: "Pausha Putrada", 925: "Shattila", 1010: "Jaya", 1025: "Vijaya", 1110: "Amalaki", 1125: "Papmochani" };
const SANK: Record<number, string> = { 9: "Makar Sankranti / Pongal", 0: "Mesha Sankranti (solar new year)" };

interface DayTimes { date: string; rise: number; set: number; next: number }
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
function moment(rule: Rule, d: DayTimes, p: Place): [number, number] {
  const len = d.set - d.rise, night = d.next - d.set;
  switch (rule) { case "sunrise": return [d.rise, d.rise]; case "madhyahna": return [d.rise + len * 0.4, d.rise + len * 0.6]; case "aparahna": return [d.rise + len * 0.6, d.rise + len * 0.8]; case "pradosha": return [d.set, d.set + night / 5];
    case "nishita": return [d.set + (night * 7) / 15, d.set + (night * 8) / 15]; case "arunodaya": return [d.rise - night / 7.5, d.rise]; case "moonrise": { const m = nextRiseSet("moonrise", d.set - 0.1, p.lat, p.lon, 1.1) ?? d.set; return [m, m]; } }
}
/** Festivals, ekadashis, full and new moons and sankrantis computed from tithi rules for the place, never from a fixed table of dates. */
export function festivalsInRange(from: string, to: string, p: Place, a: AyanamsaId = "lahiri"): Festival[] {
  const out: Festival[] = [], cache = new Map<string, DayTimes>();
  const day = (date: string): DayTimes => { let d = cache.get(date); if (!d) { const s = sunTimes(date, p), rise = s.sunrise ?? s.mid + 0.25; d = { date, rise, set: s.sunset ?? rise + 0.5, next: s.nextSunrise ?? rise + 1 }; cache.set(date, d); } return d; };
  /** Day on which the tithi is present at the required time; if on both or neither, the day covering more of it wins. */
  const pick = (ts: number, te: number, rule: Rule): string => {
    const d0 = localDate(ts, p.timezone); let best = d0, bestCover = -1;
    for (const c of [addDays(d0, -1), d0, addDays(d0, 1), addDays(d0, 2)]) { const [x, y] = moment(rule, day(c), p), cover = x === y ? (x >= ts && x < te ? 1 : 0) : Math.max(0, Math.min(y, te) - Math.max(x, ts)) / (y - x);
      if (cover > bestCover + 0.02 && cover > 0) { bestCover = cover; best = c; } }
    // Neither day has the tithi at the required time: use the day on which it is running at sunrise.
    if (bestCover < 0) { for (const c of [d0, addDays(d0, 1)]) { const d = day(c); if (d.rise >= ts && d.rise < te) return c; } }
    return best;
  };
  const startJd = localMidnight(from, p.timezone) - 3, endJd = localMidnight(to, p.timezone) + 4;
  for (let m = lunarMonth(startJd, a); m.start < endJd; m = lunarMonth(m.end + 1, a)) {
    const t = (i: number) => reach(elong, i * 12, m.start + Math.max(0, i - 2) * 0.984 , 12.190749), tithiSpan = (i: number): [number, number] => [i === 0 ? m.start : t(i), i === 29 ? m.end : t(i + 1)];
    if (!m.adhika) for (const [name, mi, ti, rule, note] of FEST) if (mi === m.index) { const [s, e] = tithiSpan(ti); if (e > startJd && s < endJd) out.push({ date: pick(s, e, rule), name, kind: "festival", note }); }
    for (const i of [10, 25]) { const [s, e] = tithiSpan(i); if (e > startJd && s < endJd) out.push({ date: pick(s, e, "sunrise"), name: `${m.adhika ? (i === 10 ? "Padmini" : "Parama") : EKA[m.index * 100 + i]} Ekadashi`, kind: "ekadashi", note: "Sunrise rule; Vaishnava observance may fall a day later" }); }
    for (const i of [12, 27]) { const [s, e] = tithiSpan(i); if (e > startJd && s < endJd) out.push({ date: pick(s, e, "pradosha"), name: "Pradosh Vrat", kind: "vrata", note: `${pakshaOf(i)} Trayodashi at dusk` }); }
    { const [s, e] = tithiSpan(18); if (e > startJd && s < endJd) out.push({ date: pick(s, e, "moonrise"), name: "Sankashti Chaturthi", kind: "vrata", note: "Krishna Chaturthi at moonrise" }); }
    { const [s, e] = tithiSpan(14); if (e > startJd && s < endJd) out.push({ date: pick(s, e, "sunrise"), name: `${MASA[m.index]} Purnima${m.adhika ? " (adhika)" : ""}`, kind: "purnima", note: "Full moon" }); }
    { const [s, e] = tithiSpan(29); if (e > startJd && s < endJd) out.push({ date: pick(s, e, "sunrise"), name: `${MASA[m.index]} Amavasya${m.adhika ? " (adhika)" : ""}`, kind: "amavasya", note: "New moon, amanta month name" }); }
  }
  const sun = (j: number) => sid("Sun", j, a); let j = startJd;
  while (j < endJd) { const s = (signOf(sun(j)) + 1) % 12, x = reach(sun, s * 30, j, 0.9856); if (x < endJd) { const c = localDate(x, p.timezone), d = day(c); // an ingress after sunset is observed on the next day
      out.push({ date: x > d.set ? addDays(c, 1) : c, name: SANK[s] ?? `${RASHIS[s]} Sankranti`, kind: SANK[s] ? "festival" : "sankranti", note: `Sun enters ${RASHIS[s]}` }); } j = x + 5; }
  const seen = new Set<string>();
  return out.filter((f) => f.date >= from && f.date <= to && !seen.has(f.date + f.name) && seen.add(f.date + f.name)).sort((x, y) => x.date.localeCompare(y.date) || x.name.localeCompare(y.name));
}
export interface CalendarDay { date: string; weekday: number; tithi: number; tithiName: string; nakshatra: string; festivals: Festival[] }
export function monthCalendar(year: number, month: number, p: Place, a: AyanamsaId = "lahiri"): CalendarDay[] {
  const n = new Date(Date.UTC(year, month, 0)).getUTCDate(), pre = `${year}-${String(month).padStart(2, "0")}-`, f = festivalsInRange(`${pre}01`, `${pre}${n}`, p, a);
  return Array.from({ length: n }, (_, i) => { const date = `${pre}${String(i + 1).padStart(2, "0")}`, { mid, sunrise } = sunTimes(date, p), sr = sunrise ?? mid + 0.25, t = tithiAt(sr); return { date, weekday: weekdayInZone(mid + 0.5, p.timezone), tithi: t, tithiName: tithiName(t), nakshatra: NAKSHATRAS[nakIndex(sid("Moon", sr, a))], festivals: f.filter((x) => x.date === date) }; });
}
