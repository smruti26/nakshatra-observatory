import { route } from "@/lib/server/api";
import { explain } from "@/lib/server/explain";
import { ownProfile, settingsFor } from "@/lib/server/data";
import { explainSchema } from "@/lib/shared/schemas";
export const maxDuration = 60;
export const POST = route({ body: explainSchema, limit: ["explain", 20, 600] }, async ({ user, body }) => explain(await ownProfile(user.id, body.profileId), await settingsFor(user.id), body));
