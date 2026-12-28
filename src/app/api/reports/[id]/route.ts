import { and, eq } from "drizzle-orm";
import { ApiError, route, uuidParam } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { reports } from "@/lib/server/schema";
export const DELETE = route({}, async ({ user, params }) => { const r = await (await getDb()).delete(reports).where(and(eq(reports.id, uuidParam(params.id)), eq(reports.userId, user.id))).returning({ id: reports.id }); if (!r.length) throw new ApiError(404, "Not found."); });
