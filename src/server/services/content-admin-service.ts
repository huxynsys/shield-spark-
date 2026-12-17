import "server-only";
import { achievementSchema, siteSettingsSchema } from "@/lib/schemas/content";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { fieldErrors } from "@/server/field-errors";
import { deleteAchievementRow, insertAchievement, saveSettingRows, updateAchievementRow } from "@/server/repositories/content-admin-repository";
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
/** Adds (no `id`) or edits (with `id`) an achievement. */
export async function saveAchievement(id: string | null, fields: unknown): Promise<{ status: "saved"; achievement: Achievement } | Invalid | { status: "not_found" }> {
  if (id !== null && !eventIdSchema.safeParse(id).success) return { status: "not_found" };
  const parsed = achievementSchema.safeParse(fields);
  if (!parsed.success) return { status: "invalid", fieldErrors: fieldErrors(parsed.error) };
  const achievement = id === null ? await insertAchievement(parsed.data) : await updateAchievementRow(id, parsed.data);
  return achievement ? { status: "saved", achievement } : { status: "not_found" };
}
export async function deleteAchievement(id: string): Promise<"deleted" | "not_found"> {
  if (!eventIdSchema.safeParse(id).success) return "not_found";
  return (await deleteAchievementRow(id)) ? "deleted" : "not_found";
}
