// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KundliChart } from "@/components/charts/kundli";
import { WheelChart } from "@/components/charts/wheel";
import { DashaExplorer } from "@/components/features/dasha";
import { ProfileForm } from "@/components/forms/profile-form";
import { Tabs } from "@/components/ui/client";
import { computeVedicChart } from "@/lib/engines/vedic/chart";
import { computeWesternChart } from "@/lib/engines/western";
import { vedicDashas } from "@/lib/engines/vedic/interpret";
import { EAST, kundliScene, NORTH, SOUTH } from "@/lib/charts/scene";
import { jdFromIso } from "@/lib/core/time";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
afterEach(cleanup);
const B = { jd: jdFromIso("1990-08-15T05:00:00Z"), lat: 28.6139, lon: 77.209 }, c = computeVedicChart(B);
const area = (p: [number, number][]) => Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2), inside = ([x, y]: [number, number], p: [number, number][]) => p.reduce((r, [xi, yi], i) => { const [xj, yj] = p[(i + p.length - 1) % p.length]; return yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi ? !r : r; }, false);

describe("chart geometry", () => {
  it("cells tile the square and hold their own labels", () => { expect(NORTH.reduce((s, k) => s + area(k.pts), 0)).toBeCloseTo(160000, 3); expect(SOUTH.reduce((s, k) => s + area(k.pts), 0)).toBeCloseTo(120000, 3); expect(EAST.reduce((s, k) => s + area(k.pts), 0)).toBeCloseTo(160000 * (8 / 9), 2); for (const k of [...NORTH, ...SOUTH, ...EAST]) { expect(inside(k.c, k.pts)).toBe(true); expect(inside(k.label, k.pts)).toBe(true); } });
  it.each(["north", "south", "east"] as const)("%s style draws every planet inside the cell of its sign", (style) => { const cells = { north: NORTH, south: SOUTH, east: EAST }[style], s = kundliScene({ style, lagna: c.asc.sign, title: "", degrees: false, signs: true, bodies: Object.values(c.planets).map((p) => ({ id: p.id, sign: p.sign, degree: null })) }); for (const p of Object.values(c.planets)) { const t = s.shapes.find((x) => x.t === "text" && x.key === `planet:${p.id}`)!; if (t.t === "text") expect(inside([t.x, t.y - 4], cells[style === "north" ? p.house - 1 : p.sign].pts), p.id).toBe(true); } });
});
describe("components", () => {
  it("Kundli shows planet details, and house facts by keyboard", () => { render(<KundliChart chart={c} initialStyle="north" name="T" />); fireEvent.click(screen.getByRole("button", { name: /^Jupiter in Karka, house 11/ })); expect(screen.getByText("exalted")).toBeTruthy(); fireEvent.keyDown(screen.getByRole("button", { name: /^House 1, Kanya/ }), { key: "Enter" }); expect(screen.getByText(/Tanu bhava/)).toBeTruthy(); });
  it("wheel exposes ten planets, the node and twelve houses", () => { render(<WheelChart chart={computeWesternChart(B)} name="T" />); expect(screen.getAllByRole("button", { name: /^House \d+, cusp/ })).toHaveLength(12); expect(screen.getAllByRole("button", { name: / in \w+, house \d+$/ })).toHaveLength(11); });
  it("dasha explorer drills to Prana level", () => { const now = jdFromIso("2026-12-25T00:00:00Z"); render(<DashaExplorer periods={vedicDashas(c)} now={now} birth={c.jd} zone="Asia/Kolkata" />); for (const l of ["Jupiter", "Venus", "Venus", "Rahu"]) fireEvent.click(within(screen.getByRole("table")).getByRole("button", { name: l })); expect(screen.getByRole("columnheader", { name: "Prana dasha" })).toBeTruthy(); });
  it("form explains what is missing and does not send", () => { const f = vi.spyOn(globalThis, "fetch"); render(<ProfileForm />); fireEvent.click(screen.getByRole("button", { name: "Generate Kundli" })); expect(screen.getByRole("alert").textContent).toMatch(/missing/); expect(screen.getByText("Enter a name.")).toBeTruthy(); expect(f).not.toHaveBeenCalled(); });
  it("tabs move with the arrow keys", () => { render(<Tabs tabs={[{ label: "One", content: "first" }, { label: "Two", content: "second" }]} />); fireEvent.keyDown(screen.getByRole("tab", { name: "One" }), { key: "ArrowRight" }); expect(screen.getByRole("tab", { name: "Two" }).getAttribute("aria-selected")).toBe("true"); expect(screen.getByText("second")).toBeTruthy(); });
});
