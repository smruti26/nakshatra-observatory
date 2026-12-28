import "server-only";
import { eq } from "drizzle-orm";
import { cityMapping } from "city-timezones";
import tzlookup from "@photostructure/tz-lookup";
import { ApiError, rateLimit } from "./api";
import { getDb } from "./db";
import { geocodeCache } from "./schema";
import { log } from "./logger";

export interface PlaceResult { name: string; lat: number; lon: number; timezone: string }
export const zoneAt = (lat: number, lon: number) => { const z = tzlookup(lat, lon); return z === "Asia/Calcutta" ? "Asia/Kolkata" : z; };
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const CITIES = cityMapping.map((c) => ({ c, k: fold(c.city_ascii || c.city), full: fold(`${c.city_ascii || c.city} ${c.province} ${c.country}`) }));
/** Around 7,300 cities shipped with the app: instant, private and works offline. */
export function searchOffline(q: string): PlaceResult[] {
  const w = fold(q).split(/[\s,]+/).filter(Boolean);
  return CITIES.filter((x) => x.k.startsWith(w[0]) || x.full.includes(` ${w[0]}`) || x.k.includes(w.join(" "))).filter((x) => w.every((y) => x.full.includes(y)))
    .sort((a, b) => Number(b.k.startsWith(w[0])) - Number(a.k.startsWith(w[0])) || (b.c.pop ?? 0) - (a.c.pop ?? 0)).slice(0, 8)
    .map(({ c }) => ({ name: [c.city, c.province !== c.city ? c.province : "", c.country].filter(Boolean).join(", "), lat: Math.round(c.lat * 1e4) / 1e4, lon: Math.round(c.lng * 1e4) / 1e4, timezone: zoneAt(c.lat, c.lng) }));
}
/**
 * OpenStreetMap Nominatim. Its policy allows one request a second and forbids search-as-you-type, so this runs only when the
 * person presses the button, is limited globally through the database, and every answer is cached.
 */
export async function searchOnline(q: string, userId: string): Promise<PlaceResult[]> {
  const db = await getDb(), key = fold(q).trim(), [hit] = await db.select().from(geocodeCache).where(eq(geocodeCache.query, key)); if (hit) return hit.results as PlaceResult[];
  await rateLimit(`nominatim-user:${userId}`, 10, 60); await rateLimit("nominatim-global", 1, 1);
  const u = new URL("/search", process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org"); u.search = new URLSearchParams({ q, format: "jsonv2", limit: "8", "accept-language": "en" }).toString();
  let raw: { display_name: string; lat: string; lon: string }[];
  try { const r = await fetch(u, { headers: { "user-agent": `NakshatraObservatory/1.0 (${process.env.CONTACT_EMAIL ?? "self-hosted; contact not configured"})` }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`Nominatim answered ${r.status}`); raw = await r.json(); }
  catch (e) { log.warn("nominatim", { message: String(e) }); throw new ApiError(502, "OpenStreetMap could not be reached. Choose a nearby city from the list, or type the coordinates."); }
  const out = raw.map((x) => ({ name: x.display_name, lat: Math.round(Number(x.lat) * 1e5) / 1e5, lon: Math.round(Number(x.lon) * 1e5) / 1e5, timezone: zoneAt(Number(x.lat), Number(x.lon)) }));
  if (out.length) await db.insert(geocodeCache).values({ query: key, results: out }).onConflictDoNothing();
  return out;
}
