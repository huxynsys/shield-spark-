import "server-only";
import { readImageForm } from "./admin-image-form";
export type TeamFormData = { fields: Record<string, unknown>; photo: File | null; removePhoto: boolean };
/** Reads the multipart team member form. "published" arrives as the text "true" or "false". */
export async function readTeamForm(request: Request): Promise<{ ok: true; data: TeamFormData } | { ok: false; response: Response }> {
  const read = await readImageForm(request, { fileField: "photo", removeField: "removePhoto", numberFields: ["sortOrder"], noun: "team member", fileNoun: "photo" });
  if (!read.ok) return read;
  const { fields, file, remove } = read.data;
  if ("published" in fields) fields.published = fields.published === "true";
  return { ok: true, data: { fields, photo: file, removePhoto: remove } };
}
