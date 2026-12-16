import type { MessageData } from "@/types/message";
export type Notification =
  | { kind: "contact" | "collaboration"; data: MessageData }
  | { kind: "registration"; eventTitle: string; name: string; email: string };
export type EmailContent = { subject: string; text: string; html: string };
const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (c) => ENTITIES[c]);
const SUBJECTS = {
  contact: "ShieldSpark: new contact message",
  collaboration: "ShieldSpark: new collaboration inquiry",
  registration: "ShieldSpark: new event registration",
} as const;
function rows(notification: Notification): [string, string][] {
  if (notification.kind === "registration") {
    return [
      ["Event", notification.eventTitle],
      ["Name", notification.name],
      ["Email", notification.email],
    ];
  }
  const { name, email, organisation, message } = notification.data;
  const rest: [string, string][] = organisation ? [["Organisation", organisation]] : [];
  return [["Name", name], ["Email", email], ...rest, ["Message", message]];
}
/** Fixed subject (no visitor text in headers). Visitor text is only in the body, escaped in the HTML version. */
export function buildEmail(notification: Notification): EmailContent {
  const lines = rows(notification);
  return {
    subject: SUBJECTS[notification.kind],
    text: lines.map(([label, value]) => `${label}: ${value}`).join("\n"),
    html: lines
      .map(([label, value]) => `<p><strong>${label}:</strong><br>${escapeHtml(value).replace(/\r?\n/g, "<br>")}</p>`)
      .join(""),
  };
}
