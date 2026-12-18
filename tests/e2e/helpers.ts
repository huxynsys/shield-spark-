import { expect, type Page } from "@playwright/test";

/** Waits until Cloudflare's test widget has issued its token, so a submit is not refused as "still checking". */
export async function waitForTurnstile(page: Page) {
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(/.+/, { timeout: 15_000 });
}
