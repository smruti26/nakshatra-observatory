import { ApiError, route } from "@/lib/server/api";
import { vedicChartFor } from "@/lib/server/astro";
import { ownProfile, settingsFor } from "@/lib/server/data";
import { matchCharts } from "@/lib/engines/vedic/matching";
import { matchSchema } from "@/lib/shared/schemas";
export const POST = route({ body: matchSchema }, async ({ user, body }) => { if (body.a === body.b) throw new ApiError(422, "Choose two different birth profiles."); const [a, b, s] = await Promise.all([ownProfile(user.id, body.a), ownProfile(user.id, body.b), settingsFor(user.id)]); return { match: matchCharts(vedicChartFor(a, s), vedicChartFor(b, s), [a.name, b.name]) }; });
