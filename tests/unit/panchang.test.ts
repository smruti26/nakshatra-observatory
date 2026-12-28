import { describe, expect, it } from "vitest";
import { computePanchang, festivalsInRange, hinduWeekday, monthCalendar } from "@/lib/engines/panchang";
import { formatInZone, jdFromIso } from "@/lib/core/time";
const D = { lat: 28.6139, lon: 77.209, timezone: "Asia/Kolkata" };
const year = (y: number) => { const f = festivalsInRange(`${y}-01-01`, `${y}-12-31`, D); return (n: string) => f.filter((x) => x.name.startsWith(n)).map((x) => x.date.slice(5)); };

describe("daily panchang", () => {
  const p = computePanchang("2026-12-25", D);
  it("chains limbs without gaps through the solar day", () => { for (const l of [p.tithi, p.nakshatra, p.yoga, p.karana]) { expect(l[0].start).toBeLessThanOrEqual(p.sunrise!); expect(l[l.length - 1].end).toBeGreaterThanOrEqual(p.nextSunrise!); for (let i = 1; i < l.length; i++) { expect(l[i].start).toBeCloseTo(l[i - 1].end, 3); expect(l[i].index).not.toBe(l[i - 1].index); } } });
  it("splits the day correctly", () => { expect(p.vara).toBe("Shukravara"); const r = p.inauspicious[0]; expect((r.end - r.start) * 8).toBeCloseTo(p.sunset! - p.sunrise!, 8); expect(formatInZone(r.start, D.timezone, "HH")).toBe("11"); expect(p.choghadiya.day[0].name).toBe("Char"); expect(p.choghadiya.night[7].end).toBeCloseTo(p.nextSunrise!, 8); });
  it("numbers the eras", () => { expect([p.shakaYear, p.vikramYear]).toEqual([1948, 2083]); const f = computePanchang("2026-02-01", D); expect([f.shakaYear, f.vikramYear]).toEqual([1947, 2082]); });
  it("changes with place", () => { const ny = computePanchang("2026-12-25", { lat: 40.71, lon: -74.0, timezone: "America/New_York" }); expect(Math.abs(ny.sunrise! - p.sunrise!)).toBeGreaterThan(0.3); });
  it("starts the weekday at sunrise", () => { expect(hinduWeekday(jdFromIso("2026-12-24T23:30:00Z"), D)).toBe(4); expect(hinduWeekday(jdFromIso("2026-12-25T04:00:00Z"), D)).toBe(5); });
  it("copes with polar night", () => { const x = computePanchang("2026-12-25", { lat: 78.2, lon: 15.6, timezone: "Arctic/Longyearbyen" }); expect(x.warning).toBeTruthy(); expect(x.tithi.length).toBeGreaterThan(0); });
});
describe("festival dates for New Delhi against published calendars", () => {
  it("2025", () => { const f = year(2025); expect(f("Maha Shivaratri")).toEqual(["02-26"]); expect(f("Holika")).toEqual(["03-13"]); expect(f("Ugadi")).toEqual(["03-30"]); expect(f("Akshaya")).toEqual(["04-30"]); expect(f("Karwa")).toEqual(["10-10"]); expect(f("Dhanteras")).toEqual(["10-18"]); expect(f("Diwali")).toEqual(["10-20"]); });
  it("2026, a year with an adhika month", () => { const f = year(2026); expect(f("Vasant")).toEqual(["01-23"]); expect(f("Maha Shivaratri")).toEqual(["02-15"]); expect(f("Ugadi")).toEqual(["03-19"]); expect(f("Akshaya")).toEqual(["04-19"]); expect(f("Vat Savitri")).toEqual(["05-16"]); expect(f("Rath")).toEqual(["07-16"]); expect(f("Raksha")).toEqual(["08-28"]); expect(f("Krishna Janma")).toEqual(["09-04"]); expect(f("Vijayadashami")).toEqual(["10-20"]); expect(f("Karwa")).toEqual(["10-29"]); expect(f("Dhanteras")).toEqual(["11-06"]); expect(f("Diwali")).toEqual(["11-08"]); expect(f("Padmini")).toHaveLength(1); });
  it("a month view has 2 ekadashis and every day", () => { const m = monthCalendar(2026, 11, D); expect(m).toHaveLength(30); expect(m.flatMap((d) => d.festivals).filter((f) => f.kind === "ekadashi")).toHaveLength(2); });
});
