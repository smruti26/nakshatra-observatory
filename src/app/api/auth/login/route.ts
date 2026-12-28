import { eq } from "drizzle-orm";
import { ApiError, rateLimit, route } from "@/lib/server/api";
import { createSession, verifyPassword } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { users } from "@/lib/server/schema";
import { z } from "zod";

const body = z.object({ email: z.string().max(200).transform((s) => s.trim().toLowerCase()), password: z.string().max(200) });
export const POST = route({ auth: false, body, limit: ["login", 20, 900] }, async ({ body }) => {
  await rateLimit(`login-email:${body.email}`, 10, 900);
  const [u] = await (await getDb()).select().from(users).where(eq(users.email, body.email));
  if (!(await verifyPassword(body.password, u?.passwordHash ?? null))) throw new ApiError(401, "That email and password do not match an account.");
  await createSession(u.id);
  return { id: u.id };
});
