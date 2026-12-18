import { expect, test } from "@playwright/test";

const PAGES = ["/", "/about", "/team", "/events", "/collaborations", "/contact", "/admin/login"];

// Runs at 1280px (laptop) and 375px (phone), the two widths in R7.
test.describe("responsive layout", () => {
  for (const path of PAGES) {
    test(`${path} fits the screen, has one h1 and labelled fields`, async ({ page }) => {
      await page.goto(path);
      const result = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        h1: document.querySelectorAll("h1").length,
        unlabeled: [...document.querySelectorAll("input:not([type=hidden]), textarea, select")].filter(
          (field) => !((field as HTMLInputElement).labels?.length || field.getAttribute("aria-label")),
        ).length,
      }));
      expect(result).toEqual({ overflow: 0, h1: 1, unlabeled: 0 });
    });
  }

  test("the floating chat button never covers the end of the page", async ({ page }) => {
    await page.goto("/events");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const button = await page.getByRole("button", { name: "Ask a question" }).boundingBox();
    const lastLine = await page.getByRole("contentinfo").locator("p").last().boundingBox();
    expect(button && lastLine && lastLine.y + lastLine.height <= button.y).toBe(true);
  });

  test("the open chat panel stays below the navbar", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ask a question" }).click();
    const panel = await page.getByRole("region", { name: "ShieldSpark assistant" }).boundingBox();
    const nav = await page.getByRole("banner").boundingBox();
    expect(panel && nav && panel.y >= nav.y + nav.height).toBe(true);
  });
});
