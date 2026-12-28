import type { Graha } from "@/lib/core/nakshatra";
import { diff180, norm360, separation } from "@/lib/core/angles";
import { meanLongitude } from "@/lib/core/ephemeris";
import { ayanamsaOffset } from "@/lib/core/ayanamsa";
import { DASHA_ORDER } from "@/lib/core/nakshatra";
import { EXALT, SEVEN, type Varga } from "./constants";
import { compoundRelation, dignityIn, type VedicChart } from "./chart";

export interface BalaRow {
  planet: Graha; sthana: number; dig: number; kala: number; cheshta: number; naisargika: number; drik: number; total: number; rupas: number; required: number; ratio: number;
  detail: Record<string, number>; ishta: number; kashta: number; rank: number;
}
/** Minimum virupas (BPHS). */
const REQUIRED: Record<string, number> = { Sun: 390, Moon: 360, Mars: 300, Mercury: 420, Jupiter: 390, Venus: 330, Saturn: 300 };
const NAISARGIKA: Record<string, number> = { Sun: 60, Moon: 51.43, Venus: 42.86, Jupiter: 34.29, Mercury: 25.71, Mars: 17.14, Saturn: 8.57 };
const CREATION = 714402296627;
const WEEK: Graha[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
/** Chaldean order for planetary hours. */
const HORA: Graha[] = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon"];

/** Sphuta drishti in virupas, for the angle from aspecting to aspected body (BPHS). */
export function drishtiValue(g: Graha, from: number, to: number): number {
  const a = norm360(to - from);
  let v = a < 30 || a >= 300 ? 0 : a < 60 ? (a - 30) / 2 : a < 90 ? a - 45 : a < 120 ? (120 - a) / 2 + 30 : a < 150 ? 150 - a : a < 180 ? (a - 150) * 2 : (300 - a) / 2;
  if (g === "Saturn" && ((a >= 60 && a < 90) || (a >= 270 && a < 300))) v += 45;
  if (g === "Jupiter" && ((a >= 120 && a < 150) || (a >= 240 && a < 270))) v += 30;
  if (g === "Mars" && ((a >= 90 && a < 120) || (a >= 210 && a < 240))) v += 15;
  return Math.min(60, v);
}

export function shadbala(c: VedicChart): BalaRow[] {
  const P = c.planets, signs = Object.fromEntries(Object.values(P).map((p) => [p.id, p.sign])) as Record<Graha, number>;
  const off = ayanamsaOffset(c.jd, c.settings.ayanamsa);
  const dayLen = c.sunset - c.sunrise, nightLen = c.nextSunrise - c.sunset;
  const noon = c.sunrise + dayLen / 2;
  // Nathonnatha: distance from true midnight, 0 at midnight to 60 at noon.
  let fromNoon = Math.abs(c.jd - noon); if (fromNoon > 0.5) fromNoon = 1 - fromNoon;
  const diurnal = Math.max(0, Math.min(60, 60 * (1 - fromNoon / 0.5)));
  const elong = separation(P.Moon.lon, P.Sun.lon), paksha = elong / 3;
  // Civil days since the Kali epoch (midnight 17/18 Feb 3102 BCE, a Friday). Year and month lords use the Surya Siddhanta count from
  // creation, 714,402,296,627 days earlier; this has the same phase as the 1827 epoch in B. V. Raman's Graha and Bhava Balas.
  const ahargana = Math.floor(c.sunrise + c.lon / 360 + 0.5) - 588466;
  const wd = (d: number) => WEEK[(((d + 5) % 7) + 7) % 7];
  const vara = wd(ahargana), firstDay = (n: number) => wd(Math.floor((ahargana + CREATION) / n) * n - CREATION), masa = firstDay(30), abda = firstDay(360);
  const horaIndex = c.jd < c.sunset ? Math.floor(((c.jd - c.sunrise) / dayLen) * 12) : 12 + Math.floor(((c.jd - c.sunset) / nightLen) * 12);
  const horaLord = HORA[(HORA.indexOf(vara) + horaIndex) % 7];
  const third = c.isDay ? Math.floor(((c.jd - c.sunrise) / dayLen) * 3) : Math.floor(((c.jd - c.sunset) / nightLen) * 3);
  const tribhaga = (c.isDay ? ["Mercury", "Sun", "Saturn"] : ["Moon", "Venus", "Mars"])[Math.min(2, Math.max(0, third))];

  const rows = SEVEN.map((g) => {
    const p = P[g], d: Record<string, number> = {};
    d.uccha = separation(p.lon, norm360(EXALT[g] + 180)) / 3;
    const rel = (l: Graha) => compoundRelation(g, l, signs);
    d.saptavargaja = ([1, 2, 3, 7, 9, 12, 30] as Varga[]).reduce((a, v) => {
      // Exaltation carries no separate value in this bala, so such signs are scored by the lord's friendship.
      let dg = dignityIn(g, p.vargas[v], v === 1 ? p.degree : null, rel);
      if (dg === "exalted" || dg === "debilitated") { const r = g === "Mercury" && dg === "exalted" ? 9 : rel(["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"][p.vargas[v]] as Graha);
        dg = r === 9 ? "own" : r >= 2 ? "great friend" : r === 1 ? "friend" : r === 0 ? "neutral" : r === -1 ? "enemy" : "great enemy"; }
      return a + ({ moolatrikona: v === 1 ? 45 : 30, own: 30, "great friend": 22.5, friend: 15, neutral: 7.5, enemy: 3.75, "great enemy": 1.875 } as Record<string, number>)[dg];
    }, 0);
    const wantsEven = g === "Moon" || g === "Venus";
    d.ojayugma = ([p.sign, p.vargas[9]] as number[]).filter((s) => (s % 2 === 1) === wantsEven).length * 15;
    d.kendradi = [60, 30, 15][(p.house - 1) % 3];
    const dk = Math.floor(p.degree / 10);
    d.drekkana = (["Sun", "Mars", "Jupiter"].includes(g) && dk === 0) || (["Mercury", "Saturn"].includes(g) && dk === 1) || (["Moon", "Venus"].includes(g) && dk === 2) ? 15 : 0;
    const sthana = d.uccha + d.saptavargaja + d.ojayugma + d.kendradi + d.drekkana;

    const ic = norm360(c.mc + 180), desc = norm360(c.asc.lon + 180);
    const weakest = g === "Sun" || g === "Mars" ? ic : g === "Mercury" || g === "Jupiter" ? desc : g === "Saturn" ? c.asc.lon : c.mc;
    const dig = separation(p.lon, weakest) / 3;

    d.nathonnatha = g === "Mercury" ? 60 : ["Sun", "Jupiter", "Venus"].includes(g) ? diurnal : 60 - diurnal;
    d.paksha = (p.naturalBenefic || g === "Moon" ? paksha : 60 - paksha) * (g === "Moon" ? 2 : 1);
    d.tribhaga = g === "Jupiter" || g === tribhaga ? 60 : 0;
    d.abda = g === abda ? 15 : 0; d.masa = g === masa ? 30 : 0; d.vara = g === vara ? 45 : 0; d.hora = g === horaLord ? 60 : 0;
    const north = ["Sun", "Mars", "Jupiter", "Venus"].includes(g) ? p.declination : g === "Mercury" ? Math.abs(p.declination) : -p.declination;
    d.ayana = Math.max(0, ((24 + north) / 48) * 60) * (g === "Sun" ? 2 : 1);
    d.yuddha = 0;
    const kala = () => d.nathonnatha + d.paksha + d.tribhaga + d.abda + d.masa + d.vara + d.hora + d.ayana + d.yuddha;

    let cheshta: number;
    if (g === "Sun") cheshta = d.ayana / 2; else if (g === "Moon") cheshta = d.paksha / 2;
    else {
      const inner = g === "Mercury" || g === "Venus", sun = meanLongitude("Sun", c.jd), own = meanLongitude(g as "Mars", c.jd);
      const mean = norm360((inner ? sun : own) - off), apex = norm360((inner ? own : sun) - off);
      const mid = norm360(mean + diff180(p.lon, mean) / 2);
      cheshta = separation(apex, mid) / 3;
    }
    const drik = SEVEN.filter((o) => o !== g).reduce((a, o) => a + (P[o].naturalBenefic ? 1 : -1) * drishtiValue(o, P[o].lon, p.lon), 0) / 4;
    return { g, d, sthana, dig, kala, cheshta, drik };
  });
  // Graha yuddha: when two star-planets stand within one degree, the one further north gains what the other loses.
  const stars = rows.filter((r) => !["Sun", "Moon"].includes(r.g));
  for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
    const [a, b] = [stars[i], stars[j]];
    if (separation(P[a.g].lon, P[b.g].lon) >= 1) continue;
    const partial = (r: typeof a) => r.sthana + r.dig + r.kala();
    const diff = Math.abs(partial(a) - partial(b)), aWins = P[a.g].lat > P[b.g].lat;
    a.d.yuddha += aWins ? diff : -diff; b.d.yuddha += aWins ? -diff : diff;
  }
  const out = rows.map((r) => {
    const kala = r.kala(), nais = NAISARGIKA[r.g], total = r.sthana + r.dig + kala + r.cheshta + nais + r.drik;
    const uc = r.d.uccha, ch = Math.min(60, r.cheshta);
    return { planet: r.g, sthana: r.sthana, dig: r.dig, kala, cheshta: r.cheshta, naisargika: nais, drik: r.drik, total, rupas: total / 60, required: REQUIRED[r.g], ratio: total / REQUIRED[r.g], detail: r.d,
      ishta: Math.sqrt(uc * ch), kashta: Math.sqrt((60 - uc) * (60 - ch)), rank: 0 };
  });
  [...out].sort((a, b) => b.ratio - a.ratio).forEach((r, i) => (r.rank = i + 1));
  return out;
}
export { DASHA_ORDER };
