import "server-only";
import { CHAT_MAX_BODY_BYTES, chatRequestSchema } from "@/lib/schemas/chat";
import { clientIp } from "@/server/auth/client-ip";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, readJsonBody } from "@/server/http";
import { answerChat } from "@/server/services/chat-service";
import { checkRateLimit } from "@/server/services/rate-limit-service";

/** POST /api/chat: same site, small JSON body, validated fields, rate limit, then Gemini. Fails closed. */
export async function handleChat(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const read = await readJsonBody(request, CHAT_MAX_BODY_BYTES);
  if (!read.ok) return read.response;
  const parsed = chatRequestSchema.safeParse(read.body);
  if (!parsed.success) return errorJson(400, "invalid", "Please type a question of up to 500 characters.");
  try {
    if (!(await checkRateLimit("chat", clientIp(request.headers))).allowed) {
      return errorJson(429, "rate_limited", "You are asking quickly. Please wait a minute and try again.");
    }
    if (!(await checkRateLimit("chatGlobal", "all-visitors")).allowed) {
      return errorJson(503, "busy", "The assistant is busy. Please try again in a minute.");
    }
  } catch {
    console.error("chat: could not check the rate limit.");
    return errorJson(503, "unavailable", "The assistant is unavailable right now. Please try again in a moment.");
  }
  const result = await answerChat(parsed.data);
  if (result.status === "ok") return json({ reply: result.reply, signature: result.signature });
  if (result.status === "forged") return errorJson(400, "invalid_history", "This conversation could not be continued. Please close the chat and start again.");
  return result.status === "busy"
    ? errorJson(503, "busy", "The assistant is busy. Please try again in a minute.")
    : errorJson(503, "unavailable", "The assistant is unavailable right now. Please try again in a moment.");
}
