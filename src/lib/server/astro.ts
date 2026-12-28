import "server-only";
import { createHash } from "node:crypto";
import { jdNow, resolveMoment, localDate } from "@/lib/core/time";
import { vedicReport, computeVedicChart } from "@/lib/engines/vedic";
import { kpReport, rulingPlanets } from "@/lib/engines/kp";
import { westernReport } from "@/lib/engines/western";
import { computePanchang, hinduWeekday, type Place } from "@/lib/engines/panchang";
import type { AppSettings } from "@/lib/shared/settings";
import type { profiles } from "./schema";
import { getDb } from "./db";
import { calculations } from "./schema";
import { log } from "./logger";

/** Bump when a change alters results; it is part of every cache key and is stored with the calculation history. */
export const ENGINE_VERSION = "1.0.0";
export type Profile = typeof profiles.$inferSelect;
type Birth = Pick<Profile, "date" | "time" | "timezone" | "utcOffsetMinutes" | "lat" | "lon">;

/** Small LRU. Calculations take about 10-40 ms, so a warm function instance skips nearly all repeated work. */
const LIMIT = 200, store: Map<string, unknown> = ((globalThis as unknown as { __calc?: Map<string, unknown> }).__calc ??= new Map());
function cached<T>(kind: string, input: unknown, fn: () => T): T {
  const k = `${kind}:${createHash("sha1").update(JSON.stringify([ENGINE_VERSION, input])).digest("hex")}`;
  if (store.has(k)) { const v = store.get(k) as T; store.delete(k); store.set(k, v); return v; }
  const v = fn(); store.set(k, v); if (store.size > LIMIT) store.delete(store.keys().next().value!);
  return v;
}
/** "Now" rounded to ten minutes, so that results are shareable between requests. */
export const nowJd = () => Math.floor(jdNow() * 144) / 144;
export const birthOf = (p: Birth) => { const m = resolveMoment(p); return { jd: m.jd, lat: p.lat, lon: p.lon, warnings: m.warnings, offsetMinutes: m.offsetMinutes, utc: m.utc }; };
const key = (p: Birth) => [p.date, p.time, p.timezone, p.utcOffsetMinutes, p.lat, p.lon];
const placeKey = (p: Place) => [p.lat, p.lon, p.timezone];

export const vedicFor = (p: Birth, s: AppSettings, now = nowJd()) => cached("vedic", [key(p), s.vedic, now], () => vedicReport(birthOf(p), now, s.vedic));
export const vedicChartFor = (p: Birth, s: AppSettings) => cached("vedic-chart", [key(p), s.vedic], () => computeVedicChart(birthOf(p), s.vedic));
/** Ruling planets are taken for the place where the question is judged, which is the user's saved location. */
export const kpFor = (p: Birth, s: AppSettings, now = nowJd()) => cached("kp", [key(p), s.kp, now, placeKey(s.place)], () => kpReport(birthOf(p), now, rulingPlanets({ jd: now, lat: s.place.lat, lon: s.place.lon }, hinduWeekday(now, s.place), s.kp), s.kp));
export const westernFor = (p: Birth, s: AppSettings, now = nowJd()) => cached("western", [key(p), s.western, now], () => westernReport(birthOf(p), now, s.western));
export const panchangFor = (date: string, place: Place, s: AppSettings) => cached("panchang", [date, placeKey(place), s.vedic.ayanamsa], () => computePanchang(date, { lat: place.lat, lon: place.lon, timezone: place.timezone }, s.vedic.ayanamsa));
export const today = (zone: string) => localDate(jdNow(), zone);

/** Records which inputs, settings and engine version produced a result. Failure to record never blocks the page. */
export async function recordCalculation(userId: string, p: Profile, kind: "vedic" | "kp" | "western", s: AppSettings) {
  try {
    const inputHash = createHash("sha256").update(JSON.stringify([ENGINE_VERSION, key(p), s[kind]])).digest("hex");
    await (await getDb()).insert(calculations).values({ userId, profileId: p.id, kind, inputHash, engineVersion: ENGINE_VERSION, settings: s[kind] }).onConflictDoUpdate({ target: [calculations.userId, calculations.kind, calculations.inputHash], set: { createdAt: new Date() } });
  } catch (e) { log.error("calculation-history", e); }
}
