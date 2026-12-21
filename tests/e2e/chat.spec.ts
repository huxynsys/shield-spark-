import { expect, test } from "@playwright/test";

// The browser's call to /api/chat is answered here, so Gemini is never called and no quota is used.
// The server side (limits, prompt handling) is covered by unit tests.
test.describe("chatbot", () => {
  test("opens, answers a question as plain text, and closes with Escape", async ({ page }) => {
    let body: { message?: string } = {};
    await page.route("**/api/chat", (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ reply: "<b>CTF Night</b> is next.", signature: "sig" }) });
    });
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Ask a question" });
    await toggle.click();
    await expect(page.getByLabel("Your question")).toBeFocused();
    await page.getByLabel("Your question").fill("What is next?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("<b>CTF Night</b> is next.")).toBeVisible();
    expect(body.message).toBe("What is next?");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("region", { name: "ShieldSpark assistant" })).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("shows a clear error when the assistant is unavailable", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "busy", message: "The assistant is busy. Please try again in a minute." }) }),
    );
    await page.goto("/about");
    await page.getByRole("button", { name: "Ask a question" }).click();
    await page.getByLabel("Your question").fill("Hello");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText("The assistant is busy");
  });

  test("is not shown in the admin area", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByRole("button", { name: "Ask a question" })).toHaveCount(0);
  });
});
