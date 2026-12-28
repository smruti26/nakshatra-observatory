import { ApiError, route } from "@/lib/server/api";
import { settingsFor } from "@/lib/server/data";
import { horarySchema } from "@/lib/shared/schemas";
import { jdNow } from "@/lib/core/time";
import { computeHorary, eventWindows, judgeEvent, KP_EVENTS, rulingPlanets } from "@/lib/engines/kp";
import { hinduWeekday } from "@/lib/engines/panchang";
export const POST = route({ body: horarySchema, limit: ["horary", 30, 60] }, async ({ user, body }) => {
  const s = await settingsFor(user.id), e = KP_EVENTS.find((x) => x.id === body.event); if (!e) throw new ApiError(422, "Choose the kind of question.");
  const at = { jd: jdNow(), lat: body.lat, lon: body.lon }, chart = computeHorary(body.number, at, s.kp), rp = rulingPlanets(at, hinduWeekday(at.jd, body), s.kp), judgement = judgeEvent(chart, e, rp);
  return { chart, rp, judgement, windows: judgement.verdict === "not promised" ? [] : eventWindows(chart, e, at.jd, 5, 4), question: body.question };
});
