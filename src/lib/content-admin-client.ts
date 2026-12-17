import { deleteRequest, postForm, sendForm, type FormFailure } from "./form-client";
export type SaveResult = { kind: "saved" } | FormFailure;
const toSaved = (result: Awaited<ReturnType<typeof sendForm>>): SaveResult => (result.kind === "ok" ? { kind: "saved" } : result);
/** Saves contact email and social links. Blank values remove the setting. */
export const saveSettingsRequest = async (values: object, send: typeof fetch = fetch): Promise<SaveResult> =>
  toSaved(await sendForm("PATCH", "/api/admin/settings", values, send));
export const createAchievementRequest = async (values: object, send: typeof fetch = fetch): Promise<SaveResult> =>
  toSaved(await postForm("/api/admin/achievements", values, send));
export const updateAchievementRequest = async (id: string, values: object, send: typeof fetch = fetch): Promise<SaveResult> =>
  toSaved(await sendForm("PATCH", `/api/admin/achievements/${encodeURIComponent(id)}`, values, send));
/** Returns an error message for the admin, or null when it worked. */
export const deleteAchievementRequest = (id: string, send: typeof fetch = fetch): Promise<string | null> =>
  deleteRequest(`/api/admin/achievements/${encodeURIComponent(id)}`, send);
