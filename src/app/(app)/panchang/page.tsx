import type { Metadata } from "next";
import { getUser } from "@/lib/server/auth";
import { settingsFor } from "@/lib/server/data";
import { panchangFor, today } from "@/lib/server/astro";
import { monthCalendar } from "@/lib/engines/panchang";
import { PageHead } from "@/components/ui";
import { PanchangView } from "@/components/features/panchang";
export const metadata: Metadata = { title: "Panchang and Hindu calendar", description: "Tithi, nakshatra, yoga, karana, Rahu Kalam, Choghadiya, festivals and ekadashis calculated for any place." };
export default async function Page() { const u = await getUser(), s = await settingsFor(u?.id ?? null), d = today(s.place.timezone); return <><PageHead title="Panchang and Hindu calendar">Every time is calculated for the place you choose. The Hindu day runs from sunrise to sunrise.</PageHead><PanchangView initial={panchangFor(d, s.place, s)} place={s.place} today={d} days0={monthCalendar(Number(d.slice(0, 4)), Number(d.slice(5, 7)), s.place, s.vedic.ayanamsa)} /></>; }
