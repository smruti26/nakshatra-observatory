import { eq } from "drizzle-orm";
import { z } from "zod";
import { ApiError, route } from "@/lib/server/api";
import { destroyOtherSessions, hashPassword, verifyPassword } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { users } from "@/lib/server/schema";

export const POST = route({ body: z.object({ current: z.string().max(200), next: z.string().min(10, "Use at least 10 characters.").max(200) }), limit: ["password", 10, 900] }, async ({ body, user }) => {
  const db = await getDb(), [u] = await db.select().from(users).where(eq(users.id, user.id));
  if (!u.passwordHash || !(await verifyPassword(body.current, u.passwordHash))) throw new ApiError(403, "The current password is not correct.", { current: "Not correct." });
  await db.update(users).set({ passwordHash: await hashPassword(body.next) }).where(eq(users.id, user.id));
  await destroyOtherSessions(user.id);
});
