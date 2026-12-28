import { route } from "@/lib/server/api";
import { destroySession } from "@/lib/server/auth";
export const POST = route({ auth: false }, async () => { await destroySession(); });
