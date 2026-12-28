import { cookies } from "next/headers";
import { z } from "zod";
import { route } from "@/lib/server/api";
import { ownProfile, PROFILE_COOKIE } from "@/lib/server/data";
/** Remembers which birth profile the pages show. */
export const POST = route({ body: z.object({ id: z.uuid() }) }, async ({ user, body }) => { const p = await ownProfile(user.id, body.id); (await cookies()).set(PROFILE_COOKIE, p.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 31536000 }); });
