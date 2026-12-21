import { z } from "zod";
import { MULTI_LINE } from "./shared";

/** reply matches the server's reply cap, so an earlier answer can always be sent back as history. */
export const CHAT_LIMITS = { message: 500, reply: 1500, historyTurns: 6 } as const;
/** Worst case: 6 turns of 1500 characters at 4 bytes each, plus JSON. */
export const CHAT_MAX_BODY_BYTES = 40 * 1024;

const text = (max: number) => z.string().trim().min(1).max(max).regex(MULTI_LINE);

/** What the widget sends: the new question and a few earlier turns for context. Unknown fields are rejected. */
export const chatRequestSchema = z.strictObject({
  message: text(CHAT_LIMITS.message),
  history: z
    .array(
      z.discriminatedUnion("role", [
        z.strictObject({ role: z.literal("user"), text: text(CHAT_LIMITS.message) }),
        z.strictObject({ role: z.literal("model"), text: text(CHAT_LIMITS.reply), signature: z.string().min(1).max(100) }),
      ]),
    )
    .max(CHAT_LIMITS.historyTurns)
    .default([]),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
