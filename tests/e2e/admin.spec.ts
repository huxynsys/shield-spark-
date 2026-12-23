import { expect, test } from "@playwright/test";
import { waitForTurnstile } from "./helpers";

const EMAIL = process.env.ADMIN_EMAIL;
const PASSWORD = process.env.ADMIN_PASSWORD;

test.describe("admin", () => {
  test("pages are closed to visitors and send them to sign in", async ({ page }) => {
    for (const path of ["/admin", "/admin/events", "/admin/inbox", "/admin/registrations"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login$/);
    }
    // A write to an admin API without a session is refused.
    const response = await page.request.post("/api/admin/team", { headers: { origin: "http://localhost:3100" }, multipart: { name: "x" } });
    expect([401, 403]).toContain(response.status());
  });

  test("admin pages are kept out of search results", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("a wrong password gives a generic error and no session", async ({ page }) => {
    test.skip(!EMAIL, "ADMIN_EMAIL is not set in .env.local.");
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(EMAIL ?? "");
    await page.getByLabel("Password").fill("definitely-not-the-password");
    await waitForTurnstile(page);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText(/incorrect/i);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("an admin signs in, sees the panel sections, and signs out", async ({ page }) => {
    test.skip(!EMAIL || !PASSWORD, "ADMIN_EMAIL and ADMIN_PASSWORD are not set in .env.local.");
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(EMAIL ?? "");
    await page.getByLabel("Password").fill(PASSWORD ?? "");
    await waitForTurnstile(page);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
    // Phones show the sections behind a Menu button; laptops show them in the sidebar.
    const openMenuOnPhone = async () => {
      const menu = page.getByRole("button", { name: "Menu" });
      if (await menu.isVisible()) await menu.click();
    };
    for (const [name, h1] of [["Events", "Events"], ["Team", "Team"], ["Inbox", "Inbox"]] as const) {
      await openMenuOnPhone();
      await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name }).click();
      await expect(page.getByRole("heading", { level: 1, name: h1 })).toBeVisible();
    }
    await openMenuOnPhone();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});
