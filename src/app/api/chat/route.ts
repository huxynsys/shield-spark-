import { handleChat } from "@/server/handlers/chat-handler";

export const dynamic = "force-dynamic";
/** Longer than the 15 s Gemini timeout, so a slow answer ends in our JSON error, not a platform timeout. */
export const maxDuration = 20;

/** Chatbot. See the handler for the checks it goes through. */
export const POST = handleChat;
