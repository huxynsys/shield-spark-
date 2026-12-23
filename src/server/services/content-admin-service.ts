import "server-only";
import { ACHIEVEMENT_IMAGE_BUCKET } from "@/lib/banner";
import { achievementSchema, siteSettingsSchema } from "@/lib/schemas/content";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { fieldErrors } from "@/server/field-errors";
import { deleteAchievementRow, findAchievementById, insertAchievement, saveSettingRows, updateAchievementRow } from "@/server/repositories/content-admin-repository";
import { checkBanner, discardBanner, ownBannerPath, storeBanner } from "./banner-service";
import { findAchievements, findSiteSettings } from "@/server/repositories/content-repository";
import type { Achievement, SiteSettings } from "@/types/content";
export type Invalid = { status: "invalid"; fieldErrors: Record<string, string> };
/** Unlike the public pages, the admin screens must not hide a load failure: saving over an empty form would erase content. */
export const loadSettingsForAdmin = (): Promise<SiteSettings> => findSiteSettings();
export const listAchievementsForAdmin = (): Promise<Achievement[]> => findAchievements();
/** Saves contact email and social links. A blank field removes that setting. */
export async function saveSettings(fields: unknown): Promise<{ status: "saved" } | Invalid> {
  const parsed = siteSettingsSchema.safeParse(fields);
  if (!parsed.success) return { status: "invalid", fieldErrors: fieldErrors(parsed.error) };
  await saveSettingRows(parsed.data);
  return { status: "saved" };
}
export type SaveAchievementOutcome = { status: "saved"; achievement: Achievement } | Invalid | { status: "not_found" };
type ImageChange = { file: File | null; remove: boolean };
const NO_IMAGE_CHANGE: ImageChange = { file: null, remove: false };
const PICTURE_REQUIRED = "Add a picture of the shield, award or certificate.";
const isValidId = (id: string) => eventIdSchema.safeParse(id).success;
const ownImagePath = (url: string | null) => ownBannerPath(url, undefined, ACHIEVEMENT_IMAGE_BUCKET);
/** The kind the admin chose, read before validation so a missing picture is reported in the same round as other errors. */
const wantsPicture = (fields: unknown) =>
  typeof fields === "object" && fields !== null && "kind" in fields && typeof fields.kind === "string" && fields.kind !== "milestone";

/**
 * Adds (no `id`) or edits (with `id`) an achievement. A shield, award or certificate needs a picture: a new file,
 * or the one it already has. A milestone keeps no picture. Fields and file are checked before anything is stored;
 * the old file is deleted only after the save, and a new file whose save failed is deleted again.
 */
export async function saveAchievement(id: string | null, fields: unknown, image: ImageChange = NO_IMAGE_CHANGE): Promise<SaveAchievementOutcome> {
  let existing: Achievement | null = null;
  if (id !== null) {
    existing = isValidId(id) ? await findAchievementById(id) : null;
    if (!existing) return { status: "not_found" };
  }
  const parsed = achievementSchema.safeParse(fields);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  const milestone = parsed.success ? parsed.data.kind === "milestone" : !wantsPicture(fields);
  const checked = image.file && !milestone ? await checkBanner(image.file, "picture") : null;
  if (checked && !checked.ok) errors.image = checked.message;
  const keptUrl = image.remove ? null : (existing?.imageUrl ?? null);
  if (!milestone && !checked && !keptUrl) errors.image = PICTURE_REQUIRED;
  if (!parsed.success || Object.keys(errors).length > 0) return { status: "invalid", fieldErrors: errors };
  const stored = checked?.ok ? await storeBanner(checked, ACHIEVEMENT_IMAGE_BUCKET) : null;
  const imageUrl = milestone ? null : (stored?.url ?? keptUrl);
  try {
    const achievement = id === null ? await insertAchievement(parsed.data, imageUrl) : await updateAchievementRow(id, parsed.data, imageUrl);
    if (!achievement) {
      if (stored) await discardBanner(stored.path, ACHIEVEMENT_IMAGE_BUCKET);
      return { status: "not_found" };
    }
    const oldPath = ownImagePath(existing?.imageUrl ?? null);
    if (oldPath && achievement.imageUrl !== existing?.imageUrl) await discardBanner(oldPath, ACHIEVEMENT_IMAGE_BUCKET);
    return { status: "saved", achievement };
  } catch (error) {
    if (stored) await discardBanner(stored.path, ACHIEVEMENT_IMAGE_BUCKET);
    throw error;
  }
}

/** Deletes an achievement and its stored picture. */
export async function deleteAchievement(id: string): Promise<"deleted" | "not_found"> {
  if (!isValidId(id)) return "not_found";
  const existing = await findAchievementById(id);
  if (!existing || !(await deleteAchievementRow(id))) return "not_found";
  const path = ownImagePath(existing.imageUrl);
  if (path) await discardBanner(path, ACHIEVEMENT_IMAGE_BUCKET);
  return "deleted";
}
