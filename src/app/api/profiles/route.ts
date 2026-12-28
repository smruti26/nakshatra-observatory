import { route } from "@/lib/server/api";
import { createProfile, listProfiles } from "@/lib/server/data";
import { profileSchema } from "@/lib/shared/schemas";
export const GET = route({}, async ({ user }) => ({ profiles: await listProfiles(user.id) }));
export const POST = route({ body: profileSchema }, async ({ user, body }) => ({ profile: await createProfile(user.id, body) }));
