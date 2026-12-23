import "server-only";
import { readImageForm } from "./admin-image-form";
export type EventFormData = { fields: Record<string, unknown>; banner: File | null; removeBanner: boolean };
/** Reads the multipart event form that both create and edit send. Checkboxes arrive as the text "true" or "false". */
export async function readEventForm(request: Request): Promise<{ ok: true; data: EventFormData } | { ok: false; response: Response }> {
  const read = await readImageForm(request, { fileField: "banner", removeField: "removeBanner", numberFields: ["capacity"], noun: "event", fileNoun: "banner" });
  if (!read.ok) return read;
  const { fields, file, remove } = read.data;
  for (const box of ["collectCnic", "isCollaborative"]) if (box in fields) fields[box] = fields[box] === "true";
  return { ok: true, data: { fields, banner: file, removeBanner: remove } };
}
