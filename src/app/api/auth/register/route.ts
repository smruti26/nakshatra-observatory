import { eq } from "drizzle-orm";
import { ApiError, route } from "@/lib/server/api";
import { createSession, hashPassword } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { users } from "@/lib/server/schema";
import { registerSchema } from "@/lib/shared/schemas";

/** Creates an account. A guest who registers keeps their profiles, because the same row is upgraded. */
export const POST = route({ auth: false, body: registerSchema, limit: ["register", 10, 3600] }, async ({ body, user }) => {
  const db = await getDb(), passwordHash = await hashPassword(body.password), row = { email: body.email, name: body.name, passwordHash, isGuest: false };
  const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, body.email));
  if (taken) throw new ApiError(409, "An account with this email already exists. Sign in instead.", { email: "Already registered." });
  const [u] = user?.isGuest ? await db.update(users).set(row).where(eq(users.id, user.id)).returning() : await db.insert(users).values(row).returning();
  await createSession(u.id);
  return { id: u.id };
});
