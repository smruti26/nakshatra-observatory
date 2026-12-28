import { and, eq } from "drizzle-orm";
import { ApiError, route, uuidParam } from "@/lib/server/api";
import { ownProfile, settingsFor } from "@/lib/server/data";
import { getDb } from "@/lib/server/db";
import { reports } from "@/lib/server/schema";
import { renderReport } from "@/lib/server/pdf/render";
export const maxDuration = 60;
export const GET = route({ limit: ["pdf", 20, 600] }, async ({ user, params, req }) => {
  const [r] = await (await getDb()).select().from(reports).where(and(eq(reports.id, uuidParam(params.id)), eq(reports.userId, user.id))); if (!r) throw new ApiError(404, "That report was not found.");
  const pdf = await renderReport(await ownProfile(user.id, r.profileId), await settingsFor(user.id), r.title, r.config);
  const file = r.title.normalize("NFKD").replace(/[^\w .-]+/g, "").trim() || "report";
  return new Response(new Uint8Array(pdf), { headers: { "content-type": "application/pdf", "content-disposition": `${req.nextUrl.searchParams.has("view") ? "inline" : "attachment"}; filename="${file}.pdf"`, "cache-control": "private, no-store" } });
});
