import { expect, test } from "@playwright/test";

const PAGES = [
  { link: "About Us", path: "/about", h1: "About ShieldSpark" },
  { link: "Our Team", path: "/team", h1: /Team/ },
  { link: "Events", path: "/events", h1: "Events" },
  { link: "Collaborations", path: "/collaborations", h1: "Collaborations" },
  { link: "Contact Us", path: "/contact", h1: "Contact Us" },
];

test.describe("visitor", () => {
  test("home page shows the hero and has no public link to the admin area", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.locator('a[href^="/admin"]').count()).toBe(0);
  });

  test("every main navigation link opens its page", async ({ page, isMobile }) => {
    for (const { link, path, h1 } of PAGES) {
      await page.goto("/");
      if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("banner").getByRole("link", { name: link, exact: true }).filter({ visible: true }).first().click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("heading", { level: 1 })).toContainText(h1);
    }
  });

  test("events page lists upcoming and past sections and filters by category", async ({ page }) => {
    await page.goto("/events");
    await expect(page.getByRole("heading", { level: 2, name: "Upcoming Events" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Past Events" })).toBeVisible();
    const filter = page.getByRole("navigation", { name: "Filter events by category" });
    await filter.getByRole("link", { name: "CTF", exact: true }).click();
    await expect(page).toHaveURL(/category=ctf/);
    await expect(filter.getByRole("link", { name: "CTF", exact: true })).toHaveAttribute("aria-current", "true");
  });

  test("an event page offers a calendar file, when an event exists", async ({ page, request }) => {
    await page.goto("/events");
    const first = page.locator('a[href^="/events/"]').first();
    test.skip((await first.count()) === 0, "No upcoming event in the database.");
    await first.click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const href = await page.getByRole("link", { name: /Add to calendar/ }).getAttribute("href");
    const response = await request.get(href ?? "");
    expect(response.headers()["content-type"]).toContain("text/calendar");
    expect(await response.text()).toContain("BEGIN:VEVENT");
  });

  test("an unknown page is a real 404", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
  });

  test("crawl files and security headers are served", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Sitemap:");
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
    const headers = (await request.get("/")).headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
  });
});
