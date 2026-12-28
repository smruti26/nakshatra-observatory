import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { route } from "@/lib/server/api";
import { SESSION_COOKIE } from "@/lib/server/auth";
import { listProfiles, listReports, listSaved, settingsFor } from "@/lib/server/data";
import { getDb } from "@/lib/server/db";
import { users } from "@/lib/server/schema";

/** Everything the account holds, as JSON. */
export const GET = route({ limit: ["export", 10, 3600] }, async ({ user }) => new Response(JSON.stringify({ exportedAt: new Date().toISOString(), user: { name: user.name, email: user.email }, settings: await settingsFor(user.id), profiles: await listProfiles(user.id), reports: await listReports(user.id), ...(await listSaved(user.id)) }, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="account-export.json"', "cache-control": "no-store" } }));
/** Deletes the account; profiles, charts, reports and sessions go with it through cascading keys. */
export const DELETE = route({ limit: ["account-delete", 5, 3600] }, async ({ user }) => { await (await getDb()).delete(users).where(eq(users.id, user.id)); (await cookies()).delete(SESSION_COOKIE); });
