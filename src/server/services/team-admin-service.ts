import "server-only";
import { TEAM_PHOTO_BUCKET } from "@/lib/banner";
import { teamMemberSchema } from "@/lib/schemas/content";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { fieldErrors } from "@/server/field-errors";
import { deleteTeamMemberRow, findAllTeamMembers, findTeamMemberById, insertTeamMember, updateTeamMemberRow } from "@/server/repositories/team-admin-repository";
import type { AdminTeamMember } from "@/types/content";
import { checkBanner, discardBanner, ownBannerPath, storeBanner } from "./banner-service";
export type SaveTeamOutcome =
  | { status: "saved"; member: AdminTeamMember }
  | { status: "invalid"; fieldErrors: Record<string, string> }
  | { status: "not_found" };
type PhotoChange = { file: File | null; remove: boolean };
const isValidId = (id: string) => eventIdSchema.safeParse(id).success;
const ownPhotoPath = (url: string | null) => ownBannerPath(url, undefined, TEAM_PHOTO_BUCKET);
export const listTeamForAdmin = findAllTeamMembers;
export async function getTeamMemberForAdmin(id: string): Promise<AdminTeamMember | null> {
  return isValidId(id) ? findTeamMemberById(id) : null;
}
/**
 * Adds (no `id`) or edits (with `id`) a team member. Fields and photo are checked before anything is stored.
 * A new photo replaces the old one and "remove" clears it. The old file is deleted only after the save,
 * and a new file whose save failed is deleted again, so no orphan files pile up.
 */
export async function saveTeamMember(id: string | null, fields: unknown, photo: PhotoChange): Promise<SaveTeamOutcome> {
  let existing: AdminTeamMember | null = null;
  if (id !== null) {
    existing = isValidId(id) ? await findTeamMemberById(id) : null;
    if (!existing) return { status: "not_found" };
  }
  const parsed = teamMemberSchema.safeParse(fields);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  const checked = photo.file ? await checkBanner(photo.file, "photo") : null;
  if (checked && !checked.ok) errors.photo = checked.message;
  if (!parsed.success || Object.keys(errors).length > 0) return { status: "invalid", fieldErrors: errors };
  const stored = checked?.ok ? await storeBanner(checked, TEAM_PHOTO_BUCKET) : null;
  const keptUrl = photo.remove ? null : (existing?.photoUrl ?? null);
  try {
    const member = id === null ? await insertTeamMember(parsed.data, stored?.url ?? keptUrl) : await updateTeamMemberRow(id, parsed.data, stored?.url ?? keptUrl);
    if (!member) {
      if (stored) await discardBanner(stored.path, TEAM_PHOTO_BUCKET);
      return { status: "not_found" };
    }
    const oldPath = ownPhotoPath(existing?.photoUrl ?? null);
    if (oldPath && member.photoUrl !== existing?.photoUrl) await discardBanner(oldPath, TEAM_PHOTO_BUCKET);
    return { status: "saved", member };
  } catch (error) {
    if (stored) await discardBanner(stored.path, TEAM_PHOTO_BUCKET);
    throw error;
  }
}
/** Deletes a team member and their stored photo. */
export async function deleteTeamMember(id: string): Promise<"deleted" | "not_found"> {
  if (!isValidId(id)) return "not_found";
  const existing = await findTeamMemberById(id);
  if (!existing || !(await deleteTeamMemberRow(id))) return "not_found";
  const path = ownPhotoPath(existing.photoUrl);
  if (path) await discardBanner(path, TEAM_PHOTO_BUCKET);
  return "deleted";
}
