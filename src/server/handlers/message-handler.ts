import "server-only";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { guardPublicForm } from "@/server/public-form";
import { notify } from "@/server/notify/notify";
import { parseMessage, saveMessage } from "@/server/services/message-service";
import type { MessageKind } from "@/types/message";

/**
 * Takes a Contact or Collaboration form submission: security checks first, then the message is saved.
 * The route files are one line each, so both forms share exactly the same rules.
 */
export async function submitMessage(request: Request, kind: MessageKind): Promise<Response> {
  const guarded = await guardPublicForm(request, {
    policy: kind,
    parse: (fields) => parseMessage(kind, fields),
    unavailable: "Sending is temporarily unavailable. Please try again in a moment.",
  });
  if (!guarded.ok) return guarded.response;

  try {
    await saveMessage(kind, guarded.data);
    await notify({ kind, data: guarded.data });
    return json({ status: "sent" }, 201);
  } catch {
    // Nothing from the message or the database goes into the log.
    console.error(`${kind}: could not save a message.`);
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
