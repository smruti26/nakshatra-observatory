import { route } from "@/lib/server/api";
import { ownProfile } from "@/lib/server/data";
import { getDb } from "@/lib/server/db";
import { savedInterpretations } from "@/lib/server/schema";
import { interpretationSchema } from "@/lib/shared/schemas";
export const POST = route({ body: interpretationSchema }, async ({ user, body }) => { await ownProfile(user.id, body.profileId); const [note] = await (await getDb()).insert(savedInterpretations).values({ ...body, userId: user.id }).returning(); return { note }; });
