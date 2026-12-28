import { and, eq } from "drizzle-orm";
import { route, uuidParam } from "@/lib/server/api";
import { ownProfile, updateProfile } from "@/lib/server/data";
import { getDb } from "@/lib/server/db";
import { profiles } from "@/lib/server/schema";
import { profileSchema } from "@/lib/shared/schemas";
export const GET = route({}, async ({ user, params }) => ({ profile: await ownProfile(user.id, uuidParam(params.id)) }));
export const PUT = route({ body: profileSchema }, async ({ user, params, body }) => ({ profile: await updateProfile(user.id, uuidParam(params.id), body) }));
export const DELETE = route({}, async ({ user, params }) => { const p = await ownProfile(user.id, uuidParam(params.id)); await (await getDb()).delete(profiles).where(and(eq(profiles.id, p.id), eq(profiles.userId, user.id))); });
