import "server-only";
import { parseNotifyEnv } from "@/lib/env";
import { buildEmail, type Notification } from "./email-content";
const RESEND_URL = "https://api.resend.com/emails";
const TIMEOUT_MS = 5000;
/**
 * Emails the official address about a saved form submission. Runs after the save and never throws:
 * a failed email only writes a log line (no visitor data, no keys), so the submission is never lost.
 */
export async function notify(notification: Notification): Promise<void> {
  try {
    const env = parseNotifyEnv(process.env);
    const { subject, text, html } = buildEmail(notification);
    const response = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.EMAIL_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.NOTIFY_FROM_EMAIL, to: [env.NOTIFY_TO_EMAIL], subject, text, html }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) console.error(`notify: the email service refused the ${notification.kind} email (status ${response.status}).`);
  } catch {
    console.error(`notify: could not send the ${notification.kind} email.`);
  }
}
