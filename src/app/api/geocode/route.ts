import { z } from "zod";
import { ApiError, route } from "@/lib/server/api";
import { searchOffline, searchOnline, zoneAt } from "@/lib/server/geocode";
const query = z.object({ q: z.string().trim().min(2).max(120).optional(), online: z.enum(["1"]).optional(), lat: z.coerce.number().min(-90).max(90).optional(), lon: z.coerce.number().min(-180).max(180).optional() });
/** ?q= searches the bundled city list; &online=1 asks OpenStreetMap; ?lat=&lon= returns the time zone only. */
export const GET = route({ limit: ["geocode", 120, 60] }, async ({ req, user }) => {
  const p = query.safeParse(Object.fromEntries(req.nextUrl.searchParams)); if (!p.success) throw new ApiError(422, "Enter at least two letters of a place name.");
  const { q, online, lat, lon } = p.data;
  if (lat !== undefined && lon !== undefined) return { timezone: zoneAt(lat, lon) };
  if (!q) throw new ApiError(422, "Enter at least two letters of a place name.");
  return online ? { source: "OpenStreetMap Nominatim", results: await searchOnline(q, user.id) } : { source: "Bundled city list", results: searchOffline(q) };
});
