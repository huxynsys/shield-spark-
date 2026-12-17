import { handleChat } from "@/server/handlers/chat-handler";

export const dynamic = "force-dynamic";

/** Chatbot. See the handler for the checks it goes through. */
export const POST = handleChat;
