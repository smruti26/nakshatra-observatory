import { route } from "@/lib/server/api";
import { createSession } from "@/lib/server/auth";
import { addSamples } from "@/lib/server/data";
import { getDb } from "@/lib/server/db";
import { users } from "@/lib/server/schema";

/** A guest is a real, private user row without an email, filled with the labelled sample profiles. */
export const POST = route({ auth: false, limit: ["guest", 20, 3600] }, async ({ user }) => {
  if (user) return { id: user.id };
  const [u] = await (await getDb()).insert(users).values({ name: "Guest", isGuest: true }).returning();
  await addSamples(u.id); await createSession(u.id);
  return { id: u.id };
});
