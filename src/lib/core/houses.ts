import { asind, atan2d, cosd, diff180, norm360, sind, tand } from "./angles";
import { armc as armcOf, obliquity } from "./ephemeris";

export type HouseSystem = "placidus" | "koch" | "porphyry" | "campanus" | "equal" | "whole";
export const HOUSE_SYSTEMS: { id: HouseSystem; name: string }[] = [
  { id: "placidus", name: "Placidus" }, { id: "whole", name: "Whole sign" }, { id: "equal", name: "Equal house" },
  { id: "koch", name: "Koch" }, { id: "porphyry", name: "Porphyry" }, { id: "campanus", name: "Campanus" },
];
export interface Houses { asc: number; mc: number; armc: number; cusps: number[]; system: HouseSystem; warning?: string }

/** Ascendant for a given right ascension of the meridian (tropical, of date). */
export function ascendantFromArmc(ramc: number, lat: number, eps: number): number {
  return norm360(atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(lat) * sind(eps))));
}
const mcFromArmc = (ramc: number, eps: number) => norm360(atan2d(sind(ramc), cosd(ramc) * cosd(eps)));

function placidusCusp(ramc: number, lat: number, eps: number, offset: number, frac: number, diurnal: boolean): number | null {
  let ra = norm360(ramc + offset), lon = 0;
  for (let i = 0; i < 100; i++) {
    lon = norm360(atan2d(sind(ra), cosd(ra) * cosd(eps)));
    const dec = asind(sind(eps) * sind(lon));
    const x = tand(lat) * tand(dec);
    if (Math.abs(x) >= 1) return null;
    const ad = asind(x);
    const next = diurnal ? norm360(ramc + (90 + ad) * frac) : norm360(ramc + 180 - (90 - ad) * frac);
    const d = Math.abs(diff180(next, ra));
    ra = next;
    if (d < 1e-9) break;
  }
  return norm360(atan2d(sind(ra), cosd(ra) * cosd(eps)));
}

/** Cusps from ARMC. Exposed separately because KP horary needs charts cast for a chosen ascendant. */
export function housesFromArmc(ramc: number, lat: number, eps: number, system: HouseSystem): Houses {
  let asc = ascendantFromArmc(ramc, lat, eps);
  const mc = mcFromArmc(ramc, eps);
  // Beyond the polar circles the formula can return the descendant.
  if (diff180(asc, mc) < 0) asc = norm360(asc + 180);
  const quad = (c11: number, c12: number, c2: number, c3: number) =>
    [asc, c2, c3, norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180), norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12];
  const porphyry = () => {
    const q1 = norm360(asc - mc) / 3, q2 = norm360(mc + 180 - asc) / 3;
    return quad(norm360(mc + q1), norm360(mc + 2 * q1), norm360(asc + q2), norm360(asc + 2 * q2));
  };
  const base = { asc, mc, armc: ramc, system };
  switch (system) {
    case "whole": { const s = Math.floor(asc / 30) * 30; return { ...base, cusps: Array.from({ length: 12 }, (_, i) => norm360(s + i * 30)) }; }
    case "equal": return { ...base, cusps: Array.from({ length: 12 }, (_, i) => norm360(asc + i * 30)) };
    case "porphyry": return { ...base, cusps: porphyry() };
    case "campanus": {
      const c = [30, 60, 120, 150].map((h) => {
        const pole = asind(sind(lat) * sind(h));
        const off = atan2d(sind(h) * cosd(lat), cosd(h));
        // Oblique ascension under the pole of each prime-vertical division.
        return ascendantFromArmc(norm360(ramc + off - 90), pole, eps);
      });
      return { ...base, cusps: quad(c[0], c[1], c[2], c[3]) };
    }
    case "placidus": {
      const c = [placidusCusp(ramc, lat, eps, 30, 1 / 3, true), placidusCusp(ramc, lat, eps, 60, 2 / 3, true),
        placidusCusp(ramc, lat, eps, 120, 2 / 3, false), placidusCusp(ramc, lat, eps, 150, 1 / 3, false)];
      if (c.every((x) => x !== null)) return { ...base, cusps: quad(c[0]!, c[1]!, c[2]!, c[3]!) };
      break;
    }
    case "koch": {
      const x = tand(lat) * tand(asind(sind(eps) * sind(mc)));
      if (Math.abs(x) < 1) {
        const ad = asind(x);
        const at = (f: number, base0: number) => ascendantFromArmc(norm360(ramc + base0 + ad * f), lat, eps);
        return { ...base, cusps: quad(at(-2 / 3, -60), at(-1 / 3, -30), at(1 / 3, 30), at(2 / 3, 60)) };
      }
      break;
    }
  }
  return { ...base, cusps: porphyry(), system: "porphyry", warning: `${system === "koch" ? "Koch" : "Placidus"} cusps are undefined at this latitude, so Porphyry houses were used.` };
}

export const houses = (jd: number, lat: number, lon: number, system: HouseSystem) => housesFromArmc(armcOf(jd, lon), lat, obliquity(jd).true, system);

/** ARMC at which a given tropical degree rises. */
export function armcForAscendant(asc: number, lat: number, eps: number): number {
  const ra = atan2d(sind(asc) * cosd(eps), cosd(asc));
  const dec = asind(sind(eps) * sind(asc));
  return norm360(ra - asind(tand(lat) * tand(dec)) - 90);
}

/** House (1..12) containing a longitude for the given cusps. */
export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) if (norm360(lon - cusps[i]) < norm360(cusps[(i + 1) % 12] - cusps[i])) return i + 1;
  return 12;
}
