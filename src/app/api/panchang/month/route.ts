import { z } from "zod";
import { ApiError, route } from "@/lib/server/api";
import { monthCalendar } from "@/lib/engines/panchang";
import { placeSchema } from "@/lib/shared/schemas";
const schema = placeSchema.extend({ year: z.coerce.number().int().min(1900).max(2100), month: z.coerce.number().int().min(1).max(12) });
/** Public. ?year=&month=&lat=&lon=&timezone= */
export const GET = route({ auth: false, limit: ["panchang-month", 40, 60] }, async ({ req }) => { const p = schema.safeParse(Object.fromEntries(req.nextUrl.searchParams)); if (!p.success) throw new ApiError(422, "Give a year (1900-2100), a month and a place."); return { days: monthCalendar(p.data.year, p.data.month, p.data) }; });
