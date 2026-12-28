import { norm360 } from "./angles";
import { obliquity, spicaLongitude } from "./ephemeris";
import { J2000 } from "./time";

export type AyanamsaId = "lahiri" | "true_chitra" | "raman" | "krishnamurti" | "kp_new" | "yukteshwar" | "fagan";
/** Mean ayanamsa (degrees) at J2000.0. Each is the traditional epoch definition carried to J2000. */
const AT_J2000: Record<Exclude<AyanamsaId, "true_chitra" | "kp_new">, number> = {
  lahiri: 23.85709233, raman: 22.41079101, krishnamurti: 23.76024001, yukteshwar: 22.478803, fagan: 24.74029997,
};
export const AYANAMSAS: { id: AyanamsaId; name: string; note: string }[] = [
  { id: "lahiri", name: "Lahiri (Chitrapaksha)", note: "Indian Calendar Reform Committee standard, 23°15′00.658″ on 21 March 1956." },
  { id: "true_chitra", name: "True Chitrapaksha", note: "Keeps the star Spica at exactly 0° Libra on every date." },
  { id: "raman", name: "B. V. Raman", note: "Used in Dr B. V. Raman's books; about 1°27′ less than Lahiri." },
  { id: "krishnamurti", name: "Krishnamurti (original KP)", note: "K. S. Krishnamurti's original value; about 6′ less than Lahiri." },
  { id: "kp_new", name: "KP New (Newcomb, Balachandran)", note: "22°22′15″ on 15 April 1900 plus Newcomb precession: 50.2388475″ t + 0.000111″ t²." },
  { id: "yukteshwar", name: "Sri Yukteshwar", note: "From The Holy Science." },
  { id: "fagan", name: "Fagan–Bradley", note: "Western sidereal tradition; offered for research." },
];

/** General precession in longitude since J2000 (IAU 2006), degrees. */
export function precession(jd: number): number {
  const T = (jd - J2000) / 36525;
  return (5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T ** 3 - 0.000023857 * T ** 4) / 3600;
}
/** Mean ayanamsa: excludes nutation. */
export function ayanamsa(jd: number, id: AyanamsaId): number {
  if (id === "true_chitra") return norm360(spicaLongitude(jd) - obliquity(jd).dpsi - 180);
  if (id === "kp_new") {
    const y = (jd - 2415124.5) / 365.24219879; // tropical years since 15 April 1900
    return (22 * 3600 + 22 * 60 + 15 + 50.2388475 * y + 0.000111 * y * y) / 3600;
  }
  return AT_J2000[id] + precession(jd);
}
/** Amount subtracted from an apparent tropical longitude: mean ayanamsa plus nutation in longitude. */
export const ayanamsaOffset = (jd: number, id: AyanamsaId) => ayanamsa(jd, id) + obliquity(jd).dpsi;
export const toSidereal = (tropical: number, offset: number) => norm360(tropical - offset);
