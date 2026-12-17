import { z } from "zod";
import { MULTI_LINE } from "./shared";

export const CHAT_LIMITS = { message: 500, historyTurns: 6 } as const;

const text = z.string().trim().min(1).max(CHAT_LIMITS.message).regex(MULTI_LINE);

/** What the widget sends: the new question and a few earlier turns for context. Unknown fields are rejected. */
export const chatRequestSchema = z.strictObject({
  message: text,
  history: z
    .array(z.strictObject({ role: z.enum(["user", "model"]), text }))
    .max(CHAT_LIMITS.historyTurns)
    .default([]),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
