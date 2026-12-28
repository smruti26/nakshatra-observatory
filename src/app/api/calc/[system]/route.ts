import { ApiError, route, uuidParam } from "@/lib/server/api";
import { ENGINE_VERSION, kpFor, vedicFor, westernFor } from "@/lib/server/astro";
import { ownProfile, settingsFor } from "@/lib/server/data";
/** Raw calculation output for one system, with the exact settings used. ?profileId= */
export const GET = route({ limit: ["calc", 60, 60] }, async ({ user, params, req }) => {
  const p = await ownProfile(user.id, uuidParam(req.nextUrl.searchParams.get("profileId") ?? undefined)), s = await settingsFor(user.id), fn = { vedic: vedicFor, kp: kpFor, western: westernFor }[params.system as "vedic"]; if (!fn) throw new ApiError(404, "Unknown system. Use vedic, kp or western.");
  return { system: params.system, engineVersion: ENGINE_VERSION, settings: s[params.system as "vedic"], result: fn(p, s) };
});
