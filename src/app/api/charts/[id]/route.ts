import { and, eq } from "drizzle-orm";
import { ApiError, route, uuidParam } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { savedCharts } from "@/lib/server/schema";
export const DELETE = route({}, async ({ user, params }) => { const r = await (await getDb()).delete(savedCharts).where(and(eq(savedCharts.id, uuidParam(params.id)), eq(savedCharts.userId, user.id))).returning({ id: savedCharts.id }); if (!r.length) throw new ApiError(404, "Not found."); });
