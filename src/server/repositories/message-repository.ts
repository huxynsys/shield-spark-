import "server-only";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import { z } from "zod";
import { MESSAGE_KINDS, type InboxMessage, type MessageData, type MessageKind } from "@/types/message";
import { parseRows, timestamp } from "./row-parsing";

/** Saves one message. Uses the server key because the browser roles have no access to this table. */
export async function insertMessage(kind: MessageKind, data: MessageData): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("messages")
    .insert({ kind, name: data.name, email: data.email, organisation: data.organisation ?? null, body: data.message });
  if (error) throw new Error("Could not save the message.", { cause: error });
}
const INBOX_COLUMNS = "id,kind,name,email,organisation,body,created_at,read_at";
const messageRowSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(MESSAGE_KINDS),
  name: z.string(),
  email: z.string(),
  organisation: z.string().nullable(),
  body: z.string(),
  created_at: timestamp,
  read_at: timestamp.nullable(),
});
type MessageRow = z.infer<typeof messageRowSchema>;
const toInboxMessage = (row: MessageRow): InboxMessage => ({
  id: row.id,
  kind: row.kind,
  name: row.name,
  email: row.email,
  organisation: row.organisation,
  message: row.body,
  createdAt: new Date(row.created_at).toISOString(),
  readAt: row.read_at ? new Date(row.read_at).toISOString() : null,
});
/** One page of messages, newest first, with the total for the filter. The caller checks the admin first. */
export async function findMessages(limit: number, offset: number, unreadOnly: boolean): Promise<{ messages: InboxMessage[]; total: number }> {
  let query = getSupabaseAdmin().from("messages").select(INBOX_COLUMNS, { count: "exact" });
  if (unreadOnly) query = query.is("read_at", null);
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error || !data) throw new Error("Could not load messages.", { cause: error });
  return { messages: parseRows(messageRowSchema, data, "messages").map(toInboxMessage), total: count ?? data.length };
}
export async function countUnreadMessages(): Promise<number> {
  const { count, error } = await getSupabaseAdmin().from("messages").select("id", { count: "exact", head: true }).is("read_at", null);
  if (error || count === null) throw new Error("Could not count messages.", { cause: error });
  return count;
}
/** Marks a message read or unread. Returns false when no message has that ID. */
export async function setMessageRead(id: string, read: boolean): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("messages")
    .update({ read_at: read ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) throw new Error("Could not update the message.", { cause: error });
  return (data?.length ?? 0) > 0;
}
