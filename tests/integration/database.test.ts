import { beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k)! } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string | { name: string }) => void jar.delete(typeof k === "string" ? k : k.name) }), headers: async () => new Headers() }));
vi.mock("react", async (o) => ({ ...(await o<typeof import("react")>()), cache: <T,>(f: T) => f }));
process.env.PGLITE_DIR = "memory"; delete process.env.DATABASE_URL; delete process.env.ANTHROPIC_API_KEY;

const { getDb } = await import("@/lib/server/db");
const S = await import("@/lib/server/schema");
const auth = await import("@/lib/server/auth");
const data = await import("@/lib/server/data");
const { rateLimit } = await import("@/lib/server/api");
const { NextRequest } = await import("next/server");
const { SAMPLE_PROFILES } = await import("@/lib/shared/samples");
const req = (url: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) => new NextRequest(`http://localhost${url}`, { method, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body), headers: { host: "localhost", origin: "http://localhost", ...headers } });
const ctx = (p: Record<string, string> = {}) => ({ params: Promise.resolve(p) });
let a: string, b: string;
beforeAll(async () => { const db = await getDb(); [a, b] = (await db.insert(S.users).values([{ name: "A" }, { name: "B" }]).returning()).map((u) => u.id); });

describe("accounts", () => {
  it("hashes passwords with a salt and verifies them", async () => { const h = await auth.hashPassword("a long password"); expect(h).not.toContain("a long password"); expect(await auth.hashPassword("a long password")).not.toBe(h); expect(await auth.verifyPassword("a long password", h)).toBe(true); expect(await auth.verifyPassword("another", h)).toBe(false); expect(await auth.verifyPassword("anything", null)).toBe(false); });
  it("stores only a hash of the session token and honours expiry", async () => {
    await auth.createSession(a); const t = jar.get(auth.SESSION_COOKIE)!; const db = await getDb(), rows = await db.select().from(S.sessions); expect(rows.some((r) => r.id === t)).toBe(false); expect((await auth.getUser())!.id).toBe(a);
    await db.update(S.sessions).set({ expiresAt: new Date(0) }).where(eq(S.sessions.userId, a)); expect(await auth.getUser()).toBeNull(); });
  it("registers, refuses duplicates and weak passwords, and upgrades a guest in place", async () => {
    jar.clear(); const { POST } = await import("@/app/api/auth/register/route"), body = { name: "R", email: "R@Example.com", password: "long enough pass" };
    expect((await POST(req("/api/auth/register", "POST", { ...body, password: "short" }), ctx())).status).toBe(422);
    const [g] = await (await getDb()).insert(S.users).values({ name: "Guest", isGuest: true }).returning(); await auth.createSession(g.id); const r = await POST(req("/api/auth/register", "POST", body), ctx()); expect(r.status).toBe(200); expect((await r.json()).id).toBe(g.id);
    jar.clear(); expect((await POST(req("/api/auth/register", "POST", { ...body, email: "r@example.com" }), ctx())).status).toBe(409); });
});
describe("birth profiles", () => {
  it("keeps exactly one default and isolates accounts", async () => {
    const p1 = await data.createProfile(a, { ...SAMPLE_PROFILES[0], isDefault: false }), p2 = await data.createProfile(a, { ...SAMPLE_PROFILES[1], isDefault: true }); const list = await data.listProfiles(a); expect(list.filter((p) => p.isDefault).map((p) => p.id)).toEqual([p2.id]);
    await expect(data.ownProfile(b, p1.id)).rejects.toMatchObject({ status: 404 }); await expect(data.updateProfile(b, p1.id, SAMPLE_PROFILES[0])).rejects.toMatchObject({ status: 404 }); expect(await data.listProfiles(b)).toHaveLength(0); });
  it("rejects another account through the API, on every kind of record", async () => {
    const [p] = await data.listProfiles(a); await auth.createSession(b); const one = await import("@/app/api/profiles/[id]/route"); for (const [m, f] of [["GET", one.GET], ["DELETE", one.DELETE]] as const) expect((await f(req(`/api/profiles/${p.id}`, m), ctx({ id: p.id }))).status).toBe(404);
    const reports = await import("@/app/api/reports/route"); expect((await reports.POST(req("/api/reports", "POST", { profileId: p.id, title: "x", config: { sections: ["birth"] } }), ctx())).status).toBe(404); const calc = await import("@/app/api/calc/[system]/route"); expect((await calc.GET(req(`/api/calc/vedic?profileId=${p.id}`), ctx({ system: "vedic" }))).status).toBe(404); const ex = await import("@/app/api/explain/route"); expect((await ex.POST(req("/api/explain", "POST", { profileId: p.id, system: "kp" }), ctx())).status).toBe(404); });
  it("validates input with a message for each field", async () => { await auth.createSession(a); const { POST } = await import("@/app/api/profiles/route"); const r = await POST(req("/api/profiles", "POST", { ...SAMPLE_PROFILES[0], date: "1990-02-30", timezone: "Mars/Base", lat: 95 }), ctx()); expect(r.status).toBe(422); expect(Object.keys((await r.json()).fields)).toEqual(expect.arrayContaining(["date", "timezone", "lat"])); expect((await POST(req("/api/profiles", "POST", "{nope"), ctx())).status).toBe(400); });
});
describe("protection", () => {
  it("blocks cross-site writes and anonymous access", async () => { const { POST, GET } = await import("@/app/api/profiles/route"); await auth.createSession(a); expect((await POST(req("/api/profiles", "POST", SAMPLE_PROFILES[0], { origin: "https://evil.example" }), ctx())).status).toBe(403); jar.clear(); expect((await GET(req("/api/profiles"), ctx())).status).toBe(401); });
  it("limits request rates per key", async () => { for (let i = 0; i < 3; i++) await rateLimit("t:1", 3, 60); await expect(rateLimit("t:1", 3, 60)).rejects.toMatchObject({ status: 429 }); await expect(rateLimit("t:2", 3, 60)).resolves.toBeUndefined(); });
});
describe("services", () => {
  it("returns all three systems with the settings used", async () => { await auth.createSession(a); const [p] = await data.listProfiles(a), { GET } = await import("@/app/api/calc/[system]/route"); for (const system of ["vedic", "kp", "western"]) { const j = await (await GET(req(`/api/calc/${system}?profileId=${p.id}`), ctx({ system }))).json(); expect(j.system).toBe(system); expect(j.settings).toBeTruthy(); expect(j.result.interpretations).toHaveLength(10); } });
  it("explains with rules when no AI key exists, and says so", async () => { const [p] = await data.listProfiles(a), { POST } = await import("@/app/api/explain/route"), j = await (await POST(req("/api/explain", "POST", { profileId: p.id, system: "vedic", question: "Should I change my job?" }), ctx())).json(); expect(j.source).toBe("rules"); expect(j.topic).toBe("career"); expect(j.paragraphs.length).toBeGreaterThan(3); });
  it("falls back to rules when the AI service fails, and never sends identity", async () => { process.env.ANTHROPIC_API_KEY = "test"; const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("no", { status: 500 })); const [p] = await data.listProfiles(a), { POST } = await import("@/app/api/explain/route"), j = await (await POST(req("/api/explain", "POST", { profileId: p.id, system: "western", topic: "career" }), ctx())).json(); expect(j.source).toBe("rules"); expect(j.note).toMatch(/did not answer/); const sent = String((f.mock.calls[0][1] as RequestInit).body); for (const x of [p.name, p.date, p.place, String(p.lat)]) expect(sent).not.toContain(x); f.mockRestore(); delete process.env.ANTHROPIC_API_KEY; });
  it("finds cities offline with their time zone, and reports a failed map search honestly", async () => { const { GET } = await import("@/app/api/geocode/route"); const j = await (await GET(req("/api/geocode?q=varanasi"), ctx())).json(); expect(j.results[0]).toMatchObject({ timezone: "Asia/Kolkata" }); const f = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline")); expect((await GET(req("/api/geocode?q=nowhere&online=1"), ctx())).status).toBe(502); f.mockRestore(); });
  it("serves Panchang without an account and casts a horary chart with one", async () => { const { POST } = await import("@/app/api/kp/horary/route"); const j = await (await POST(req("/api/kp/horary", "POST", { number: 42, event: "marriage", lat: 28.6, lon: 77.2, timezone: "Asia/Kolkata" }), ctx())).json(); expect(j.chart.horaryNumber).toBe(42); jar.clear(); const { GET } = await import("@/app/api/panchang/route"); expect((await (await GET(req("/api/panchang?date=2026-11-08&lat=28.6&lon=77.2&timezone=Asia/Kolkata"), ctx())).json()).panchang.festivals.map((x: { name: string }) => x.name).join()).toContain("Diwali"); });
  it("deletes everything with the account", async () => { await auth.createSession(a); const { DELETE } = await import("@/app/api/account/route"); expect((await DELETE(req("/api/account", "DELETE"), ctx())).status).toBe(200); expect(await (await getDb()).select().from(S.profiles).where(eq(S.profiles.userId, a))).toHaveLength(0); });
});
