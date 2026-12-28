import { expect, test, type Page } from "@playwright/test";
const PAGES: [string, RegExp][] = [["/dashboard", /Ananya Rao/], ["/profiles", /Birth profiles/], ["/generate", /Generate a Kundli/], ["/vedic", /Vedic astrology/], ["/kp", /KP astrology/], ["/western", /Western astrology/], ["/compare", /Compare systems/], ["/divisional", /Divisional charts/], ["/dasha", /Dasha analysis/], ["/transits", /Planetary transits/], ["/panchang", /Panchang and Hindu calendar/], ["/matching", /Kundli matching/], ["/numerology", /Numerology/], ["/reports", /Astrology reports/], ["/saved", /Saved charts/], ["/settings", /^Settings$/], ["/learn", /Learning centre/]];
const guest = async (page: Page) => { await page.goto("/login"); await page.getByRole("button", { name: /as a guest/ }).click(); await page.waitForURL("**/dashboard"); };
test("every page opens, without errors or sideways scrolling", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/"); await expect(page.getByRole("heading", { level: 1 })).toContainText("birth chart"); await guest(page);
  for (const [url, title] of PAGES) { await page.goto(url); await expect(page.getByRole("heading", { level: 1 }), url).toHaveText(title); expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${url} overflows`).toBeLessThanOrEqual(0); }
  expect(errors).toEqual([]);
});
test("the menu reaches the pages", async ({ page, isMobile }) => { await guest(page); for (const n of ["Dasha analysis", "KP astrology", "Learning centre"]) { if (isMobile) await page.getByRole("button", { name: "Open menu" }).click(); await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: n }).click(); await expect(page.getByRole("heading", { level: 1 })).toHaveText(n); } });
test("private pages ask for sign-in and return afterwards", async ({ page }) => { await page.goto("/kp"); await expect(page).toHaveURL(/\/login\?next=%2Fkp/); await page.getByRole("button", { name: /as a guest/ }).click(); await expect(page).toHaveURL(/\/kp$/); });
