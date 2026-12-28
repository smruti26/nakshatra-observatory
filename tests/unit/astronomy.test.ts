import { describe, expect, it } from "vitest";
import swe from "../fixtures/swisseph.json";
import jpl from "../fixtures/jpl_de421.json";
import rs from "../fixtures/riseset.json";
import { bodyPosition, nextRiseSet, nodeLongitude, tropicalLongitude, armc, type Body, type RiseSetEvent } from "@/lib/core/ephemeris";
import { ayanamsa, ayanamsaOffset, toSidereal, type AyanamsaId } from "@/lib/core/ayanamsa";
import { armcForAscendant, houses, housesFromArmc, houseOf, type HouseSystem } from "@/lib/core/houses";
import { diff180, separation } from "@/lib/core/angles";
import { J2000, localMidnight, resolveMoment } from "@/lib/core/time";
import { obliquity } from "@/lib/core/ephemeris";
import * as A from "astronomy-engine";

const BODIES: Body[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const arcsec = (a: number, b: number) => separation(a, b) * 3600;
const report: Record<string, number> = {};
const track = (k: string, v: number) => { report[k] = Math.max(report[k] ?? 0, v); };
type Case = { jd: number; lat: number; lon: number; asc: number; mc: number; armc: number; bodies: Record<string, number[]>; ayanamsa: Record<string, number>; houses: Record<string, number[]>; sidereal_lahiri: Record<string, number> };
const cases = swe as unknown as Case[];

describe("planetary longitudes", () => {
  it("agree with NASA/JPL DE421 within 60 arcseconds, 1906-2044", () => {
    for (const c of jpl as unknown as { tt: number; bodies: Record<string, number[]> }[]) {
      // Fixtures are in TT; find the UT that has this TT.
      let ut = c.tt;
      for (let i = 0; i < 3; i++) ut = c.tt - (A.MakeTime(ut - J2000).tt - (ut - J2000));
      for (const b of BODIES) { const e = arcsec(tropicalLongitude(b, ut), c.bodies[b][0]); track(`JPL ${b}`, e); expect(e, `${b} ${c.tt}`).toBeLessThan(60); }
    }
  });
  it("agree with Swiss Ephemeris within 60 arcseconds, including direction of motion", () => {
    for (const c of cases) for (const b of BODIES) {
      const p = bodyPosition(b, c.jd), [lon, , speed] = c.bodies[b];
      track(`SWE ${b}`, arcsec(p.lon, lon));
      expect(arcsec(p.lon, lon), `${b} ${c.jd}`).toBeLessThan(60);
      expect(Math.abs(p.speed - speed)).toBeLessThan(b === "Moon" ? 0.02 : 0.003);
      if (Math.abs(speed) > 0.003) expect(p.retrograde).toBe(speed < 0);
    }
  });
  it("places the lunar nodes: mean within 10 arcseconds, true within 3 arcminutes", () => {
    for (const c of cases) {
      const m = arcsec(nodeLongitude(c.jd, "mean"), c.bodies.MeanNode[0]), t = arcsec(nodeLongitude(c.jd, "true"), c.bodies.TrueNode[0]);
      track("SWE mean node", m); track("SWE true node", t);
      expect(m).toBeLessThan(10); expect(t).toBeLessThan(180);
    }
  });
});

describe("ayanamsa", () => {
  it("matches Swiss Ephemeris within 2 arcseconds for every shared definition", () => {
    const map: [AyanamsaId, string][] = [["lahiri", "lahiri"], ["raman", "raman"], ["krishnamurti", "krishnamurti"], ["yukteshwar", "yukteshwar"], ["fagan", "fagan"], ["true_chitra", "true_chitra"]];
    for (const c of cases) for (const [id, k] of map) { const e = Math.abs(ayanamsa(c.jd, id) - c.ayanamsa[k]) * 3600; track(`AYAN ${id}`, e); expect(e, id).toBeLessThan(2); }
  });
  it("KP New lies within 1.5 arcminutes of the VP291 variant and below Lahiri", () => {
    for (const c of cases) { expect(Math.abs(ayanamsa(c.jd, "kp_new") - c.ayanamsa.kp_vp291) * 60).toBeLessThan(1.5); expect(ayanamsa(c.jd, "kp_new")).toBeLessThan(ayanamsa(c.jd, "lahiri")); }
  });
  it("gives sidereal longitudes that match Swiss Ephemeris", () => {
    for (const c of cases) for (const b of ["Sun", "Moon", "Saturn"] as Body[])
      expect(arcsec(toSidereal(tropicalLongitude(b, c.jd), ayanamsaOffset(c.jd, "lahiri")), c.sidereal_lahiri[b])).toBeLessThan(60);
  });
});

describe("houses", () => {
  it("angles and cusps match Swiss Ephemeris within 5 arcseconds", () => {
    const map: [HouseSystem, string][] = [["placidus", "P"], ["koch", "K"], ["porphyry", "O"], ["campanus", "C"]];
    for (const c of cases) {
      track("ARMC", arcsec(armc(c.jd, c.lon), c.armc));
      for (const [s, k] of map) {
        const h = houses(c.jd, c.lat, c.lon, s);
        expect(arcsec(h.asc, c.asc)).toBeLessThan(5); expect(arcsec(h.mc, c.mc)).toBeLessThan(5);
        h.cusps.forEach((x, i) => { const e = arcsec(x, c.houses[k][i]); track(`CUSP ${s}`, e); expect(e, `${s} cusp ${i + 1}`).toBeLessThan(5); });
      }
    }
  });
  it("falls back openly inside the polar circle", () => {
    const h = houses(2451545, 78, 15, "placidus");
    expect(h.system).toBe("porphyry"); expect(h.warning).toMatch(/undefined/);
  });
  it("inverts the ascendant for horary charts and assigns every longitude to one house", () => {
    const eps = obliquity(J2000).true;
    for (const lat of [-35, 5, 20, 52]) for (const asc of [3, 77, 181, 299]) expect(arcsec(housesFromArmc(armcForAscendant(asc, lat, eps), lat, eps, "placidus").asc, asc)).toBeLessThan(0.01);
    const h = houses(J2000, 28.6, 77.2, "placidus");
    h.cusps.forEach((c, i) => expect(houseOf(c + 0.001, h.cusps)).toBe(i + 1));
  });
});

describe("rise and set", () => {
  it("match Swiss Ephemeris within 30 seconds of time", () => {
    for (const r of rs) for (const ev of ["sunrise", "sunset", "moonrise", "moonset"] as RiseSetEvent[]) {
      const mine = nextRiseSet(ev, r.jd0, r.lat, r.lon, 2)!;
      const e = Math.abs(mine - r[ev]) * 86400; track(`RISE ${ev} (s)`, e); expect(e, `${r.place} ${ev}`).toBeLessThan(30);
    }
  });
});

describe("civil time", () => {
  it("uses historical offsets", () => {
    expect(resolveMoment({ date: "1943-06-01", time: "12:00", timezone: "Asia/Kolkata" }).offsetMinutes).toBe(390);
    expect(resolveMoment({ date: "1990-08-15", time: "10:30", timezone: "Asia/Kolkata" }).utc).toBe("1990-08-15T05:00:00.000Z");
    expect(resolveMoment({ date: "1970-01-15", time: "12:00", timezone: "Europe/London" }).offsetMinutes).toBe(60);
  });
  it("flags skipped and repeated clock times", () => {
    expect(resolveMoment({ date: "2021-03-14", time: "02:30", timezone: "America/New_York" }).warnings.join()).toMatch(/skipped/);
    expect(resolveMoment({ date: "2021-11-07", time: "01:30", timezone: "America/New_York" }).warnings.join()).toMatch(/twice/);
  });
  it("honours a manual offset and rejects bad input", () => {
    expect(resolveMoment({ date: "2000-01-01", time: "05:30", timezone: "Asia/Kolkata", utcOffsetMinutes: 330 }).jd).toBeCloseTo(2451544.5, 8);
    expect(() => resolveMoment({ date: "2000-13-01", time: "05:30", timezone: "Asia/Kolkata" })).toThrow();
    expect(diff180(localMidnight("2024-01-01", "Asia/Kolkata"), 2460310.5 - 5.5 / 24)).toBeCloseTo(0, 6);
  });
});

describe("accuracy report", () => {
  it("prints the worst error of each check (arcseconds unless marked)", () => {
    console.log(Object.entries(report).map(([k, v]) => `${k.padEnd(28)} ${v.toFixed(2)}`).join("\n"));
    expect(Object.keys(report).length).toBeGreaterThan(20);
  });
});
