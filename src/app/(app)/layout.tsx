import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Shell } from "@/components/features/shell";
import { getUser } from "@/lib/server/auth";
import { listProfiles, PROFILE_COOKIE, settingsFor } from "@/lib/server/data";
export default async function AppLayout({ children }: { children: ReactNode }) {
  const u = await getUser(), [ps, s, jar] = await Promise.all([u ? listProfiles(u.id) : [], settingsFor(u?.id ?? null), cookies()]), id = jar.get(PROFILE_COOKIE)?.value;
  // The attribute is set on the wrapper as well, so the first paint already has the right theme.
  return <div data-theme={s.display.theme} className="bg-page text-ink"><Shell user={u ? { name: u.name, isGuest: u.isGuest } : null} profiles={ps.map((p) => ({ id: p.id, name: p.name }))} activeId={(ps.find((p) => p.id === id) ?? ps[0])?.id ?? null} theme={s.display.theme}>{children}</Shell></div>;
}
