import { expect, test, type Page } from "@playwright/test";
import { waitForTurnstile } from "./helpers";

// The browser's call to our API is answered here, so no message is saved and no email is sent.
// The server side of every form is covered by unit tests. Turnstile runs for real with Cloudflare's test key.
const stub = (page: Page, path: string, status: number, body: unknown) =>
  page.route(`**${path}`, (route) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) }));

async function fillCommon(page: Page) {
  await page.getByLabel("Your name").fill("Asha Khan");
  await page.getByLabel("Email").fill("asha@mail.com");
  await page.getByRole("textbox", { name: "Message" }).fill("Hello, we would like to talk.");
  await waitForTurnstile(page);
}

test.describe("forms", () => {
  test("contact form sends and shows the thank-you message", async ({ page }) => {
    let sent: Record<string, unknown> = {};
    await page.route("**/api/contact", (route) => {
      sent = route.request().postDataJSON();
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ status: "sent" }) });
    });
    await page.goto("/contact");
    await fillCommon(page);
    await expect(page.getByRole("button", { name: "Send message" })).toBeEnabled();
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("status")).toContainText("Message sent");
    expect(sent).toMatchObject({ name: "Asha Khan", email: "asha@mail.com" });
    expect(String(sent.turnstileToken).length).toBeGreaterThan(0);
  });

  test("contact form shows server field errors beside the field and keeps the typed text", async ({ page }) => {
    await stub(page, "/api/contact", 400, { error: "invalid", message: "Please fix the highlighted fields.", fieldErrors: { email: "Enter an email like name@mail.com." } });
    await page.goto("/contact");
    await fillCommon(page);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Enter an email like name@mail.com.").first()).toBeVisible();
    await expect(page.getByLabel("Your name")).toHaveValue("Asha Khan");
  });

  test("collaboration form needs an organisation and sends it", async ({ page }) => {
    let sent: Record<string, unknown> = {};
    await page.route("**/api/collaborations", (route) => {
      sent = route.request().postDataJSON();
      return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ status: "sent" }) });
    });
    await page.goto("/collaborations");
    await fillCommon(page);
    await page.getByLabel("Organisation").fill("Cyber Club");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("status")).toContainText("Message sent");
    expect(sent).toMatchObject({ organisation: "Cyber Club" });
  });

  test("an event page shows the registration form, or says registration is closed", async ({ page }) => {
    await page.goto("/events");
    const hrefs = await page.locator("#upcoming").locator('a[href^="/events/"]').evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    test.skip(hrefs.length === 0, "No upcoming event in the database.");
    let open = false;
    for (const href of hrefs) {
      await page.goto(href ?? "");
      const register = page.getByRole("region", { name: "Register" });
      await expect(register).toBeVisible();
      if (await register.getByLabel("Full name").count()) {
        await expect(register.getByLabel("Email")).toBeVisible();
        open = true;
        break;
      }
      await expect(register).toContainText(/Registration closed|full/i);
    }
    test.info().annotations.push({ type: "note", description: open ? "Found an event open for registration." : "Every upcoming event is closed or full." });
  });
});
