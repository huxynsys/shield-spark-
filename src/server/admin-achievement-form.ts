import "server-only";
import { readImageForm } from "./admin-image-form";
export type AchievementFormData = { fields: Record<string, unknown>; image: File | null; removeImage: boolean };
/** Reads the multipart achievement form: text fields plus an optional picture, or an instruction to remove it. */
export async function readAchievementForm(request: Request): Promise<{ ok: true; data: AchievementFormData } | { ok: false; response: Response }> {
  const read = await readImageForm(request, { fileField: "image", removeField: "removeImage", numberFields: ["sortOrder"], noun: "achievement", fileNoun: "picture" });
  if (!read.ok) return read;
  const { fields, file, remove } = read.data;
  return { ok: true, data: { fields, image: file, removeImage: remove } };
}
