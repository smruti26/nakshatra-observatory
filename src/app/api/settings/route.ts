import { route } from "@/lib/server/api";
import { settingsFor } from "@/lib/server/data";
import { getDb } from "@/lib/server/db";
import { settings } from "@/lib/server/schema";
import { settingsSchema } from "@/lib/shared/settings";
import { isValidZone } from "@/lib/core/time";
export const GET = route({}, async ({ user }) => ({ settings: await settingsFor(user.id) }));
export const PUT = route({ body: settingsSchema.refine((s) => isValidZone(s.place.timezone), { error: "Choose a valid time zone.", path: ["place", "timezone"] }) }, async ({ user, body }) => { await (await getDb()).insert(settings).values({ userId: user.id, data: body }).onConflictDoUpdate({ target: settings.userId, set: { data: body, updatedAt: new Date() } }); return { settings: body }; });
