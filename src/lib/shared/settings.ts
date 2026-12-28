import { z } from "zod";

/** User preferences and calculation settings. Each engine reads only its own block. */
export const settingsSchema = z.object({
  vedic: z.object({ ayanamsa: z.enum(["lahiri", "true_chitra", "raman", "krishnamurti", "kp_new", "yukteshwar", "fagan"]), node: z.enum(["mean", "true"]), dashaYear: z.union([z.literal(365.25), z.literal(365.2425), z.literal(360)]), karakas: z.union([z.literal(7), z.literal(8)]) }),
  kp: z.object({ ayanamsa: z.enum(["kp_new", "krishnamurti", "lahiri"]), node: z.enum(["mean", "true"]), dashaYear: z.union([z.literal(365.25), z.literal(365.2425), z.literal(360)]) }),
  western: z.object({ houseSystem: z.enum(["placidus", "koch", "porphyry", "campanus", "equal", "whole"]), node: z.enum(["mean", "true"]), rulers: z.enum(["modern", "traditional"]), orbScale: z.number().min(0.5).max(1.5) }),
  display: z.object({ chartStyle: z.enum(["north", "south", "east"]), theme: z.enum(["light", "dark"]), numerology: z.enum(["pythagorean", "chaldean"]), preferredSystem: z.enum(["vedic", "kp", "western"]) }),
  place: z.object({ name: z.string().max(120), lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180), timezone: z.string().max(60) }),
});
export type AppSettings = z.infer<typeof settingsSchema>;
export const DEFAULT_SETTINGS: AppSettings = {
  vedic: { ayanamsa: "lahiri", node: "mean", dashaYear: 365.25, karakas: 7 }, kp: { ayanamsa: "kp_new", node: "true", dashaYear: 365.25 },
  western: { houseSystem: "placidus", node: "true", rulers: "modern", orbScale: 1 }, display: { chartStyle: "north", theme: "light", numerology: "pythagorean", preferredSystem: "vedic" },
  place: { name: "New Delhi, India", lat: 28.6139, lon: 77.209, timezone: "Asia/Kolkata" },
};
