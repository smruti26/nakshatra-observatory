import { z } from "zod";
import { isValidZone } from "@/lib/core/time";
import { TOPICS } from "@/lib/core/reasoning";

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
export const dateString = z.string().refine(isDate, "Enter a real date as YYYY-MM-DD.");
export const zone = z.string().max(60).refine(isValidZone, "Choose a valid time zone, such as Asia/Kolkata.");
export const placeSchema = z.object({ lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180), timezone: zone });
export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(120), date: dateString.refine((d) => d >= "1800-01-01" && d <= "2100-12-31", "Dates from 1800 to 2100 are supported."), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Enter the time as HH:MM in 24-hour form."),
  place: z.string().trim().min(1, "Choose a birthplace.").max(200), lat: z.number({ error: "Enter a latitude." }).min(-90).max(90), lon: z.number({ error: "Enter a longitude." }).min(-180).max(180), timezone: zone,
  utcOffsetMinutes: z.number().int().min(-900).max(900).nullable().default(null), gender: z.enum(["female", "male", "other"]).nullable().default(null), timeAccuracy: z.enum(["exact", "approximate", "unknown"]).default("exact"), notes: z.string().max(2000).default(""), isDefault: z.boolean().default(false),
});
export type ProfileInput = z.infer<typeof profileSchema>;
export const SYSTEMS = ["vedic", "kp", "western"] as const;
export type System = (typeof SYSTEMS)[number];
export const REPORT_SECTIONS = [
  { id: "birth", label: "Birth details and settings", system: "all" }, { id: "vedic-charts", label: "D1, D9 and D10 charts", system: "vedic" }, { id: "vargas", label: "All sixteen divisional charts", system: "vedic" }, { id: "planets", label: "Planetary positions", system: "vedic" }, { id: "houses", label: "House analysis", system: "vedic" },
  { id: "strength", label: "Shadbala and Ashtakavarga", system: "vedic" }, { id: "yogas", label: "Yoga analysis", system: "vedic" }, { id: "dasha", label: "Vimshottari Dasha", system: "vedic" }, { id: "vedic-reading", label: "Vedic interpretation", system: "vedic" },
  { id: "kp", label: "KP cusps, significators and events", system: "kp" }, { id: "western", label: "Western chart and aspects", system: "western" }, { id: "western-reading", label: "Western interpretation", system: "western" }, { id: "panchang", label: "Panchang at birth", system: "all" }, { id: "numerology", label: "Numerology", system: "all" } ] as const;
export type ReportSection = (typeof REPORT_SECTIONS)[number]["id"];
export const reportConfigSchema = z.object({ sections: z.array(z.enum(REPORT_SECTIONS.map((s) => s.id) as [ReportSection, ...ReportSection[]])).min(1, "Choose at least one section."), chartStyle: z.enum(["north", "south", "east"]).default("north"), paper: z.enum(["A4", "LETTER"]).default("A4") });
export type ReportConfig = z.infer<typeof reportConfigSchema>;
export const reportSchema = z.object({ profileId: z.uuid(), title: z.string().trim().min(1).max(120), config: reportConfigSchema });
export const savedChartSchema = z.object({ profileId: z.uuid(), name: z.string().trim().min(1).max(120), system: z.enum(SYSTEMS), config: z.record(z.string(), z.unknown()).refine((c) => JSON.stringify(c).length < 5000, "Configuration is too large.") });
export const interpretationSchema = z.object({ profileId: z.uuid(), system: z.enum(SYSTEMS), topic: z.string().max(40), title: z.string().trim().min(1).max(160), body: z.string().min(1).max(20000) });
export const credentials = z.object({ email: z.email("Enter a valid email address.").max(200).transform((s) => s.trim().toLowerCase()), password: z.string().min(10, "Use at least 10 characters.").max(200) });
export const registerSchema = credentials.extend({ name: z.string().trim().min(1, "Enter your name.").max(100) });
export const explainSchema = z.object({ profileId: z.uuid(), system: z.enum(SYSTEMS), topic: z.enum(TOPICS).optional(), question: z.string().trim().max(500).optional() });
export const horarySchema = z.object({ number: z.number().int().min(1).max(249), event: z.string().max(30), question: z.string().trim().max(300).default(""), lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180), timezone: zone });
export const matchSchema = z.object({ a: z.uuid(), b: z.uuid() });
