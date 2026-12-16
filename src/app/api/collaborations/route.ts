import { submitMessage } from "@/server/handlers/message-handler";

export const dynamic = "force-dynamic";

/** Collaboration inquiry form. See the handler for the checks it goes through. */
export const POST = (request: Request) => submitMessage(request, "collaboration");
