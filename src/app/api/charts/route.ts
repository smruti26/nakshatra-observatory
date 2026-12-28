import { route } from "@/lib/server/api";
import { ownProfile } from "@/lib/server/data";
import { getDb } from "@/lib/server/db";
import { savedCharts } from "@/lib/server/schema";
import { savedChartSchema } from "@/lib/shared/schemas";
export const POST = route({ body: savedChartSchema }, async ({ user, body }) => { await ownProfile(user.id, body.profileId); const [chart] = await (await getDb()).insert(savedCharts).values({ ...body, userId: user.id }).returning(); return { chart }; });
