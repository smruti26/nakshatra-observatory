import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "./db";
import { calculations, profiles, reports, savedCharts, savedInterpretations, settings } from "./schema";
import { getUser } from "./auth";
import { DEFAULT_SETTINGS, settingsSchema, type AppSettings } from "@/lib/shared/settings";
import { SAMPLE_PROFILES } from "@/lib/shared/samples";
import type { ProfileInput } from "@/lib/shared/schemas";
import { ApiError } from "./api";

export const PROFILE_COOKIE = "nk_profile";
export const settingsFor = cache(async (userId: string | null): Promise<AppSettings> => { if (!userId) return DEFAULT_SETTINGS; const [r] = await (await getDb()).select().from(settings).where(eq(settings.userId, userId)); const p = settingsSchema.safeParse(r?.data); return p.success ? p.data : DEFAULT_SETTINGS; });
export const listProfiles = cache(async (userId: string) => (await getDb()).select().from(profiles).where(eq(profiles.userId, userId)).orderBy(desc(profiles.isDefault), profiles.name));
/** Every read and write is scoped by user id, so one account can never address another's rows. */
export async function ownProfile(userId: string, id: string) { const [p] = await (await getDb()).select().from(profiles).where(and(eq(profiles.id, id), eq(profiles.userId, userId))); if (!p) throw new ApiError(404, "That birth profile was not found."); return p; }
export async function createProfile(userId: string, input: ProfileInput, isSample = false) {
  const db = await getDb(), existing = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.userId, userId)); if (existing.length >= 200) throw new ApiError(409, "An account can hold 200 birth profiles. Delete one to add another.");
  return db.transaction(async (tx) => { const isDefault = input.isDefault || !existing.length; if (isDefault) await tx.update(profiles).set({ isDefault: false }).where(eq(profiles.userId, userId)); const [p] = await tx.insert(profiles).values({ ...input, isDefault, isSample, userId }).returning(); return p; });
}
export async function updateProfile(userId: string, id: string, input: ProfileInput) {
  await ownProfile(userId, id);
  return (await getDb()).transaction(async (tx) => { if (input.isDefault) await tx.update(profiles).set({ isDefault: false }).where(eq(profiles.userId, userId)); const [p] = await tx.update(profiles).set({ ...input, isSample: false, updatedAt: new Date() }).where(and(eq(profiles.id, id), eq(profiles.userId, userId))).returning(); return p; });
}
export async function addSamples(userId: string) { for (const s of SAMPLE_PROFILES) await createProfile(userId, { ...s, isDefault: false }, true); }
export const listReports = async (userId: string) => (await getDb()).select({ report: reports, profile: profiles.name }).from(reports).innerJoin(profiles, eq(profiles.id, reports.profileId)).where(eq(reports.userId, userId)).orderBy(desc(reports.createdAt)).limit(100);
export const listSaved = async (userId: string) => { const db = await getDb(); const [charts, notes, history] = await Promise.all([
  db.select({ chart: savedCharts, profile: profiles.name }).from(savedCharts).innerJoin(profiles, eq(profiles.id, savedCharts.profileId)).where(eq(savedCharts.userId, userId)).orderBy(desc(savedCharts.createdAt)).limit(200),
  db.select({ note: savedInterpretations, profile: profiles.name }).from(savedInterpretations).innerJoin(profiles, eq(profiles.id, savedInterpretations.profileId)).where(eq(savedInterpretations.userId, userId)).orderBy(desc(savedInterpretations.createdAt)).limit(200),
  db.select({ calc: calculations, profile: profiles.name }).from(calculations).innerJoin(profiles, eq(profiles.id, calculations.profileId)).where(eq(calculations.userId, userId)).orderBy(desc(calculations.createdAt)).limit(50)]); return { charts, notes, history }; };

/** For pages: the signed-in user, settings, profiles and the profile being viewed. Redirects when something is missing. */
export async function pageContext(path: string) {
  const user = await getUser(); if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  const [s, list, jar] = await Promise.all([settingsFor(user.id), listProfiles(user.id), cookies()]), id = jar.get(PROFILE_COOKIE)?.value;
  return { user, settings: s, profiles: list, active: list.find((p) => p.id === id) ?? list[0] ?? null };
}
export async function chartContext(path: string) { const c = await pageContext(path); if (!c.active) redirect(`/generate?next=${encodeURIComponent(path)}`); return { ...c, active: c.active }; }
