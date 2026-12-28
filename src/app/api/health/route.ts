import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { ENGINE_VERSION } from "@/lib/server/astro";
import { getDb } from "@/lib/server/db";
import { log } from "@/lib/server/logger";
export const dynamic = "force-dynamic";
export async function GET() { try { await (await getDb()).execute(sql`select 1`); return NextResponse.json({ ok: true, engine: ENGINE_VERSION, database: process.env.DATABASE_URL ? "postgres" : "pglite" }); } catch (e) { log.error("health", e); return NextResponse.json({ ok: false, database: "unreachable" }, { status: 503 }); } }
