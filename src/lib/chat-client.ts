import { CHAT_LIMITS } from "./schemas/chat";
import { isRecord, postForm } from "./form-client";

export type ChatTurn = { role: "user" | "model"; text: string };
export type ChatReply = { kind: "reply"; text: string } | { kind: "failed"; message: string };

/** Asks the chatbot. Only the last few turns go along as context; the server checks them again. */
export async function askChat(message: string, history: ChatTurn[], send: typeof fetch = fetch): Promise<ChatReply> {
  const result = await postForm("/api/chat", { message, history: history.slice(-CHAT_LIMITS.historyTurns) }, send);
  if (result.kind === "ok" && isRecord(result.body) && typeof result.body.reply === "string" && result.body.reply) {
    return { kind: "reply", text: result.body.reply };
  }
  if (result.kind === "failed") return result;
  return { kind: "failed", message: "Please type a question of up to 500 characters." };
}
