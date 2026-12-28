import { route } from "@/lib/server/api";
import { listReports, ownProfile } from "@/lib/server/data";
import { getDb } from "@/lib/server/db";
import { reports } from "@/lib/server/schema";
import { reportSchema } from "@/lib/shared/schemas";
export const GET = route({}, async ({ user }) => ({ reports: await listReports(user.id) }));
export const POST = route({ body: reportSchema }, async ({ user, body }) => { await ownProfile(user.id, body.profileId); const [report] = await (await getDb()).insert(reports).values({ ...body, userId: user.id }).returning(); return { report }; });
