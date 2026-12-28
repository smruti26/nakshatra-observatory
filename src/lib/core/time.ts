import { DateTime, IANAZone } from "luxon";

/** Julian Day (UT) helpers. All engines pass time around as JD(UT). */
export const J2000 = 2451545.0;
export const jdFromMs = (ms: number) => ms / 86400000 + 2440587.5;
export const msFromJd = (jd: number) => (jd - 2440587.5) * 86400000;
export const jdFromIso = (iso: string) => jdFromMs(Date.parse(iso));
export const isoFromJd = (jd: number) => new Date(Math.round(msFromJd(jd))).toISOString();
export const jdNow = () => jdFromMs(Date.now());

export interface LocalMoment {
  /** YYYY-MM-DD */ date: string;
  /** HH:mm or HH:mm:ss */ time: string;
  /** IANA zone */ timezone: string;
  /** Overrides the time-zone database when the person knows the exact offset used on the birth record. */
  utcOffsetMinutes?: number | null;
}
export interface ResolvedMoment {
  jd: number;
  utc: string;
  offsetMinutes: number;
  warnings: string[];
}

export const isValidZone = (z: string) => IANAZone.isValidZone(z);

/** Converts a civil birth time into UT using historical IANA rules, and reports DST gaps and overlaps. */
export function resolveMoment(m: LocalMoment): ResolvedMoment {
  const warnings: string[] = [];
  const wall = DateTime.fromISO(`${m.date}T${m.time}`, { zone: "utc" });
  if (!wall.isValid) throw new Error(`Invalid date or time: ${m.date} ${m.time}`);
  if (m.utcOffsetMinutes !== undefined && m.utcOffsetMinutes !== null) {
    const ms = wall.toMillis() - m.utcOffsetMinutes * 60000;
    return { jd: jdFromMs(ms), utc: new Date(ms).toISOString(), offsetMinutes: m.utcOffsetMinutes, warnings: ["A manual UTC offset was used instead of the time-zone database."] };
  }
  if (!isValidZone(m.timezone)) throw new Error(`Unknown time zone: ${m.timezone}`);
  const local = DateTime.fromISO(`${m.date}T${m.time}`, { zone: m.timezone });
  if (local.toFormat("yyyy-MM-dd HH:mm") !== wall.toFormat("yyyy-MM-dd HH:mm"))
    warnings.push("This clock time was skipped by a daylight-saving change, so it was moved forward. Check the birth record.");
  const possible = local.getPossibleOffsets();
  if (possible.length > 1)
    warnings.push("This clock time happened twice because of a daylight-saving change. The first occurrence was used; set a manual UTC offset to choose the other.");
  const chosen = possible.length > 1 ? possible.reduce((a, b) => (a.toMillis() < b.toMillis() ? a : b)) : local;
  if (chosen.year < 1906) warnings.push("Before about 1906 many places used local mean time. Check the UTC offset against the birth record.");
  return { jd: jdFromMs(chosen.toMillis()), utc: chosen.toUTC().toISO()!, offsetMinutes: chosen.offset, warnings };
}

export const formatInZone = (jd: number, zone: string, fmt = "d LLL yyyy, HH:mm") => DateTime.fromMillis(Math.round(msFromJd(jd)), { zone }).toFormat(fmt);
/** JD of local midnight that begins the given civil date. */
export const localMidnight = (date: string, zone: string) => jdFromMs(DateTime.fromISO(date, { zone }).startOf("day").toMillis());
export const localDate = (jd: number, zone: string) => formatInZone(jd, zone, "yyyy-MM-dd");
/** 0 = Sunday … 6 = Saturday, for the civil day containing jd. */
export const weekdayInZone = (jd: number, zone: string) => DateTime.fromMillis(Math.round(msFromJd(jd)), { zone }).weekday % 7;
