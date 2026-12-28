import { and, eq } from "drizzle-orm";
import { ApiError, route, uuidParam } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { savedInterpretations } from "@/lib/server/schema";
export const DELETE = route({}, async ({ user, params }) => { const r = await (await getDb()).delete(savedInterpretations).where(and(eq(savedInterpretations.id, uuidParam(params.id)), eq(savedInterpretations.userId, user.id))).returning({ id: savedInterpretations.id }); if (!r.length) throw new ApiError(404, "Not found."); });
