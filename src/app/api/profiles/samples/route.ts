import { route } from "@/lib/server/api";
import { addSamples } from "@/lib/server/data";
export const POST = route({ limit: ["samples", 5, 3600] }, async ({ user }) => { await addSamples(user.id); });
