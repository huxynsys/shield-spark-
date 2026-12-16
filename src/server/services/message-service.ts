import "server-only";
import { collaborationSchema, contactSchema } from "@/lib/schemas/message";
import { fieldErrors } from "@/server/field-errors";
import { insertMessage } from "@/server/repositories/message-repository";
import type { MessageData, MessageKind } from "@/types/message";

export type ParsedMessage = { ok: true; data: MessageData } | { ok: false; fieldErrors: Record<string, string> };

/** Checks the form fields only, so the route can do this before using up a one-time Turnstile token. */
export function parseMessage(kind: MessageKind, input: unknown): ParsedMessage {
  const parsed = (kind === "contact" ? contactSchema : collaborationSchema).safeParse(input);
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, fieldErrors: fieldErrors(parsed.error) };
}

/** Saves a message that has already been parsed. A database failure throws. */
export const saveMessage = (kind: MessageKind, data: MessageData): Promise<void> => insertMessage(kind, data);
