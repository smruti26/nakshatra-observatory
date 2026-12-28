import { ApiError, route } from "@/lib/server/api";
import { panchangFor, today } from "@/lib/server/astro";
import { settingsFor } from "@/lib/server/data";
import { dateString, placeSchema } from "@/lib/shared/schemas";
/** Public. ?date=&lat=&lon=&timezone= */
export const GET = route({ auth: false, limit: ["panchang", 60, 60] }, async ({ req, user }) => { const q = Object.fromEntries(req.nextUrl.searchParams), p = placeSchema.safeParse(q); if (!p.success) throw new ApiError(422, "Give a latitude, longitude and time zone."); const d = dateString.safeParse(q.date ?? today(p.data.timezone)); if (!d.success) throw new ApiError(422, "Give a date as YYYY-MM-DD."); return { panchang: panchangFor(d.data, p.data, await settingsFor(user?.id ?? null)) }; });
