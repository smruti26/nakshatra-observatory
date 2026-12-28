import { boolean, doublePrecision, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { AppSettings } from "@/lib/shared/settings";
import type { ReportConfig } from "@/lib/shared/schemas";

const id = () => uuid("id").primaryKey().defaultRandom();
const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const owner = () => uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" });

export const users = pgTable("users", { id: id(), email: text("email"), name: text("name").notNull(), passwordHash: text("password_hash"), googleId: text("google_id"), isGuest: boolean("is_guest").notNull().default(false), createdAt: created() },
  (t) => [uniqueIndex("users_email_idx").on(t.email), uniqueIndex("users_google_idx").on(t.googleId)]);
/** Only a SHA-256 hash of the session token is stored. */
export const sessions = pgTable("sessions", { id: text("id").primaryKey(), userId: owner(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), createdAt: created() }, (t) => [index("sessions_user_idx").on(t.userId)]);
export const profiles = pgTable("birth_profiles", {
  id: id(), userId: owner(), name: text("name").notNull(), date: text("date").notNull(), time: text("time").notNull(), place: text("place").notNull(), lat: doublePrecision("lat").notNull(), lon: doublePrecision("lon").notNull(),
  timezone: text("timezone").notNull(), utcOffsetMinutes: integer("utc_offset_minutes"), gender: text("gender"), timeAccuracy: text("time_accuracy").notNull().default("exact"), notes: text("notes").notNull().default(""), isDefault: boolean("is_default").notNull().default(false),
  isSample: boolean("is_sample").notNull().default(false), createdAt: created(), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("profiles_user_idx").on(t.userId)]);
export const savedCharts = pgTable("saved_charts", { id: id(), userId: owner(), profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }), name: text("name").notNull(), system: text("system").notNull(), config: jsonb("config").$type<Record<string, unknown>>().notNull(), createdAt: created() }, (t) => [index("charts_user_idx").on(t.userId)]);
/** Reports store their configuration; the PDF is rebuilt on demand, so nothing binary lives in the database. */
export const reports = pgTable("reports", { id: id(), userId: owner(), profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }), title: text("title").notNull(), config: jsonb("config").$type<ReportConfig>().notNull(), createdAt: created() }, (t) => [index("reports_user_idx").on(t.userId)]);
export const savedInterpretations = pgTable("saved_interpretations", { id: id(), userId: owner(), profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }), system: text("system").notNull(), topic: text("topic").notNull(), title: text("title").notNull(), body: text("body").notNull(), createdAt: created() }, (t) => [index("interp_user_idx").on(t.userId)]);
export const settings = pgTable("user_settings", { userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }), data: jsonb("data").$type<AppSettings>().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow() });
export const calculations = pgTable("calculation_history", { id: id(), userId: owner(), profileId: uuid("profile_id").references(() => profiles.id, { onDelete: "cascade" }), kind: text("kind").notNull(), inputHash: text("input_hash").notNull(), engineVersion: text("engine_version").notNull(), settings: jsonb("settings").$type<unknown>().notNull(), createdAt: created() },
  (t) => [uniqueIndex("calc_unique_idx").on(t.userId, t.kind, t.inputHash)]);
export const rateLimits = pgTable("rate_limits", { key: text("key").primaryKey(), count: integer("count").notNull(), resetAt: timestamp("reset_at", { withTimezone: true }).notNull() });
export const geocodeCache = pgTable("geocode_cache", { query: text("query").primaryKey(), results: jsonb("results").$type<unknown>().notNull(), createdAt: created() });
