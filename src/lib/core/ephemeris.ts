import * as A from "astronomy-engine";
import { norm360, diff180, sind, cosd } from "./angles";
import { J2000, jdFromMs, msFromJd } from "./time";

/**
 * Astronomy layer. Wraps Astronomy Engine (MIT, pure JavaScript, VSOP87/ELP-derived) and returns apparent geocentric
 * tropical longitudes referred to the true equinox of date. Contains no astrological rule of any tradition.
 */
export type Body = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto";
export type NodeType = "mean" | "true";
export interface BodyPosition { lon: number; lat: number; speed: number; declination: number; retrograde: boolean }

const tm = (jd: number) => A.MakeTime(new Date(msFromJd(jd)));
/** MakeTime(number) counts UT days since J2000, which keeps sub-millisecond precision. */
const t = (jd: number) => A.MakeTime(jd - J2000);

export interface Obliquity { true: number; mean: number; dpsi: number }
export function obliquity(jd: number): Obliquity {
  const e = A.e_tilt(t(jd));
  return { true: e.tobl, mean: e.mobl, dpsi: e.dpsi / 3600 };
}

function eclipticOfDate(body: Body, jd: number): { lon: number; lat: number } {
  const time = t(jd);
  const v = body === "Moon" ? A.GeoMoon(time) : A.GeoVector(A.Body[body], time, true);
  const e = A.RotateVector(A.Rotation_EQJ_ECT(time), v);
  const s = A.SphereFromVector(e);
  return { lon: norm360(s.lon), lat: s.lat };
}
export const tropicalLongitude = (body: Body, jd: number) => eclipticOfDate(body, jd).lon;

export function bodyPosition(body: Body, jd: number): BodyPosition {
  const h = body === "Moon" ? 0.02 : 0.25;
  const p = eclipticOfDate(body, jd);
  const speed = diff180(tropicalLongitude(body, jd + h), tropicalLongitude(body, jd - h)) / (2 * h);
  const eps = obliquity(jd).true;
  const declination = Math.asin(sind(p.lat) * cosd(eps) + cosd(p.lat) * sind(eps) * sind(p.lon)) * (180 / Math.PI);
  return { ...p, speed, declination, retrograde: speed < 0 };
}

/** Longitude of the Moon's ascending node (Rahu), true equinox of date. */
export function nodeLongitude(jd: number, type: NodeType): number {
  const time = t(jd);
  if (type === "mean") {
    const T = time.tt / 36525;
    const mean = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000;
    return norm360(mean + obliquity(jd).dpsi);
  }
  const s = A.RotateState(A.Rotation_EQJ_ECT(time), A.GeoMoonState(time));
  const hx = s.y * s.vz - s.z * s.vy, hy = s.z * s.vx - s.x * s.vz;
  return norm360(Math.atan2(hx, -hy) * (180 / Math.PI));
}
export function nodePosition(jd: number, type: NodeType): BodyPosition {
  const lon = nodeLongitude(jd, type);
  const speed = diff180(nodeLongitude(jd + 0.05, type), nodeLongitude(jd - 0.05, type)) / 0.1;
  const declination = Math.asin(sind(obliquity(jd).true) * sind(lon)) * (180 / Math.PI);
  return { lon, lat: 0, speed, declination, retrograde: speed < 0 };
}

/** Local apparent sidereal time as an angle in degrees (ARMC). */
export const armc = (jd: number, longitude: number) => norm360(A.SiderealTime(t(jd)) * 15 + longitude);

/** Apparent ecliptic longitude of Spica (Chitra), used by the True Chitrapaksha ayanamsa. */
export function spicaLongitude(jd: number): number {
  const time = t(jd), yrs = time.tt / 365.25;
  const dec = -11.161322 + (-31.73e-3 / 3600) * yrs;
  const ra = 201.298247 + ((-42.5e-3 / 3600) * yrs) / cosd(dec);
  const dir = new A.Vector(cosd(dec) * cosd(ra), cosd(dec) * sind(ra), sind(dec), time);
  const v = A.HelioState(A.Body.Earth, time);
  const c = 173.1446326846693; // au/day
  const app = new A.Vector(dir.x + v.vx / c, dir.y + v.vy / c, dir.z + v.vz / c, time);
  return norm360(A.SphereFromVector(A.RotateVector(A.Rotation_EQJ_ECT(time), app)).lon);
}

export type RiseSetEvent = "sunrise" | "sunset" | "moonrise" | "moonset";
/** Next upper-limb rise or set with standard refraction after jd; null if none within `days`. */
export function nextRiseSet(ev: RiseSetEvent, jd: number, lat: number, lon: number, days = 1.1): number | null {
  const body = ev.startsWith("sun") ? A.Body.Sun : A.Body.Moon;
  const r = A.SearchRiseSet(body, new A.Observer(lat, lon, 0), ev.endsWith("rise") ? 1 : -1, tm(jd), days);
  return r ? jdFromMs(r.date.getTime()) : null;
}

/** Bisection on a function that changes sign once in [a,b]. Precision about 0.1 s. */
export function bisect(f: (jd: number) => number, a: number, b: number): number {
  let fa = f(a);
  for (let i = 0; i < 40 && b - a > 1e-6; i++) {
    const m = (a + b) / 2, fm = f(m);
    if (fa < 0 === fm < 0) { a = m; fa = fm; } else b = m;
  }
  return (a + b) / 2;
}

/** All moments in [start,end] when `lonFn` crosses `target`, in either direction. */
export function crossings(lonFn: (jd: number) => number, target: number, start: number, end: number, step: number): number[] {
  const f = (x: number) => diff180(lonFn(x), target);
  const out: number[] = [];
  let a = start, fa = f(a);
  while (a < end) {
    const b = Math.min(a + step, end), fb = f(b);
    if (fa < 0 !== fb < 0 && Math.abs(fa) < 90 && Math.abs(fb) < 90) out.push(bisect(f, a, b));
    a = b; fa = fb;
  }
  return out;
}

/** Heliocentric mean longitude (tropical, of date), used only by Cheshta Bala. */
export function meanLongitude(body: "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Sun", jd: number): number {
  const T = (jd - J2000) / 36525;
  const L = { Mercury: [252.250906, 149474.0722491], Venus: [181.979801, 58519.2130302], Mars: [355.433, 19141.6964471],
    Jupiter: [34.351519, 3036.3027748], Saturn: [50.077444, 1223.5110686], Sun: [280.46645, 36000.76983] }[body];
  return norm360(L[0] + L[1] * T);
}
