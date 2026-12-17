import { deleteRequest, postForm, sendForm, type FormFailure } from "./form-client";
export type SaveTeamResult = { kind: "saved" } | FormFailure;
/** Sends the add-member form (text fields plus an optional photo) to the admin API. */
export async function createTeamMemberRequest(form: FormData, send: typeof fetch = fetch): Promise<SaveTeamResult> {
  const result = await postForm("/api/admin/team", form, send);
  return result.kind === "ok" ? { kind: "saved" } : result;
}
/** Sends the edit-member form to the admin API. */
export async function updateTeamMemberRequest(id: string, form: FormData, send: typeof fetch = fetch): Promise<SaveTeamResult> {
  const result = await sendForm("PATCH", `/api/admin/team/${encodeURIComponent(id)}`, form, send);
  return result.kind === "ok" ? { kind: "saved" } : result;
}
/** Deletes a team member. Returns an error message for the admin, or null when it worked. */
export const deleteTeamMemberRequest = (id: string, send: typeof fetch = fetch): Promise<string | null> =>
  deleteRequest(`/api/admin/team/${encodeURIComponent(id)}`, send);
