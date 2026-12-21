import { CHAT_LIMITS } from "./schemas/chat";
import { isRecord, postForm } from "./form-client";

/** The assistant's turns carry the server's signature, which must be sent back unchanged with the history. */
export type ChatTurn = { role: "user"; text: string } | { role: "model"; text: string; signature: string };
export type ChatReply = { kind: "reply"; text: string; signature: string } | { kind: "failed"; message: string };

/** Asks the chatbot. Only the last few turns go along as context; the server checks them again. */
export async function askChat(message: string, history: ChatTurn[], send: typeof fetch = fetch): Promise<ChatReply> {
  const result = await postForm("/api/chat", { message, history: history.slice(-CHAT_LIMITS.historyTurns) }, send);
  if (result.kind === "ok" && isRecord(result.body)) {
    const { reply, signature } = result.body;
    if (typeof reply === "string" && reply && typeof signature === "string" && signature) return { kind: "reply", text: reply, signature };
  }
  if (result.kind === "failed") return result;
  return { kind: "failed", message: "Please type a question of up to 500 characters." };
}
