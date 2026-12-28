import type { ProfileInput } from "./schemas";
/** Fictional people for demonstration. Every sample is labelled as such in the interface. */
export const SAMPLE_PROFILES: ProfileInput[] = [
  { name: "Ananya Rao (sample)", date: "1990-08-15", time: "10:30", place: "New Delhi, India", lat: 28.6139, lon: 77.209, timezone: "Asia/Kolkata", utcOffsetMinutes: null, gender: "female", timeAccuracy: "exact", notes: "Fictional sample profile.", isDefault: true },
  { name: "Vikram Iyer (sample)", date: "1987-03-21", time: "05:48", place: "Chennai, India", lat: 13.0827, lon: 80.2707, timezone: "Asia/Kolkata", utcOffsetMinutes: null, gender: "male", timeAccuracy: "exact", notes: "Fictional sample profile.", isDefault: false },
  { name: "Clara Whitfield (sample)", date: "1995-11-02", time: "18:12", place: "London, United Kingdom", lat: 51.5074, lon: -0.1278, timezone: "Europe/London", utcOffsetMinutes: null, gender: "female", timeAccuracy: "approximate", notes: "Fictional sample profile.", isDefault: false },
];
