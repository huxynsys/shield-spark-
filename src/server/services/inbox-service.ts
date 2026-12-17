import "server-only";
import { z } from "zod";
import { eventIdSchema as idSchema } from "@/lib/schemas/event-list";
import { countUnreadMessages, findMessages, setMessageRead } from "@/server/repositories/message-repository";
import type { InboxMessage } from "@/types/message";
export const INBOX_PAGE_SIZE = 20;
/** The only body the read/unread route accepts. */
export const readStateSchema = z.strictObject({ read: z.boolean() });
export type InboxPage = { messages: InboxMessage[]; page: number; pageCount: number; unread: number; unreadOnly: boolean };
/** One page of messages. A page number that is not a positive whole number counts as 1; only "unread" is a filter. */
export async function listInbox(pageInput: unknown, filterInput: unknown): Promise<InboxPage> {
  const parsed = Number(pageInput);
  const page = Number.isInteger(parsed) && parsed >= 1 && parsed <= 10_000 ? parsed : 1;
  const unreadOnly = filterInput === "unread";
  const [{ messages, total }, unread] = await Promise.all([findMessages(INBOX_PAGE_SIZE, (page - 1) * INBOX_PAGE_SIZE, unreadOnly), countUnreadMessages()]);
  return { messages, page, pageCount: Math.max(1, Math.ceil(total / INBOX_PAGE_SIZE)), unread, unreadOnly };
}
/** Marks one message read or unread. "not_found" for a malformed or unknown ID. */
export async function markMessage(id: string, read: boolean): Promise<"updated" | "not_found"> {
  if (!idSchema.safeParse(id).success) return "not_found";
  return (await setMessageRead(id, read)) ? "updated" : "not_found";
}
