import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { renderReport } from "@/lib/server/pdf/render";
import { SAMPLE_PROFILES } from "@/lib/shared/samples";
import { DEFAULT_SETTINGS } from "@/lib/shared/settings";
import { REPORT_SECTIONS } from "@/lib/shared/schemas";
import type { Profile } from "@/lib/server/astro";

const profile = (i: number) => ({ ...SAMPLE_PROFILES[i], id: "x", userId: "x", isSample: true, createdAt: new Date(), updatedAt: new Date() }) as Profile;
const pages = (b: Buffer) => (b.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length;
describe("PDF reports", () => {
  it.each(REPORT_SECTIONS.map((s) => s.id))("renders the %s section on its own", async (id) => { const b = await renderReport(profile(0), DEFAULT_SETTINGS, "Section", { sections: [id], chartStyle: "south", paper: "A4" }); expect(b.subarray(0, 5).toString()).toBe("%PDF-"); expect(pages(b)).toBeGreaterThanOrEqual(2); });
  it.each([0, 1, 2])("renders the complete report for sample %i", async (i) => { const b = await renderReport(profile(i), DEFAULT_SETTINGS, "Complete astrology report", { sections: REPORT_SECTIONS.map((s) => s.id), chartStyle: (["north", "south", "east"] as const)[i], paper: i === 1 ? "LETTER" : "A4" }); expect(pages(b)).toBeGreaterThan(14); if (process.env.PDF_OUT) fs.writeFileSync(`${process.env.PDF_OUT}/report-${i}.pdf`, b); }, 60_000);
});
