import { postForm, type FormFailure } from "./form-client";
import type { MessageKind } from "@/types/message";
export type MessagePayload = { name: string; email: string; message: string; organisation?: string; turnstileToken: string };
export type MessageResult = { kind: "sent" } | FormFailure;
const ENDPOINTS: Record<MessageKind, string> = { contact: "/api/contact", collaboration: "/api/collaborations" };
/** Sends a Contact or Collaboration message to our API. */
export async function sendMessage(kind: MessageKind, payload: MessagePayload, send: typeof fetch = fetch): Promise<MessageResult> {
  const result = await postForm(ENDPOINTS[kind], payload, send);
  return result.kind === "ok" ? { kind: "sent" } : result;
}
