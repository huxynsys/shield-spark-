import "server-only";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import type { MessageData, MessageKind } from "@/types/message";

/** Saves one message. Uses the server key because the browser roles have no access to this table. */
export async function insertMessage(kind: MessageKind, data: MessageData): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("messages")
    .insert({ kind, name: data.name, email: data.email, organisation: data.organisation ?? null, body: data.message });
  if (error) throw new Error("Could not save the message.", { cause: error });
}
