import "server-only";
import type { AchievementInput, SiteSettingsInput } from "@/lib/schemas/content";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import { SETTING_KEYS, type Achievement } from "@/types/content";
import { ACHIEVEMENT_COLUMNS, achievementRowSchema, toAchievement } from "./content-mapper";
import { parseRow } from "./row-parsing";
const toRow = (input: AchievementInput, imageUrl: string | null) => ({
  kind: input.kind,
  label: input.label,
  value: input.value,
  details: input.details,
  issuer: input.issuer,
  received_on: input.receivedOn,
  image_url: imageUrl,
  sort_order: input.sortOrder,
});
const mapRow = (data: unknown) => toAchievement(parseRow(achievementRowSchema, data, "achievement"));
/** Saves each given setting and removes each blank one. Blank means "not set", so the public site hides it. */
export async function saveSettingRows(input: SiteSettingsInput): Promise<void> {
  const db = getSupabaseAdmin().from("site_settings");
  const entries = Object.entries(SETTING_KEYS).map(([key, field]) => ({ key, value: input[field] }));
  const given = entries.flatMap(({ key, value }) => (value ? [{ key, value, updated_at: new Date().toISOString() }] : []));
  const blank = entries.filter(({ value }) => !value).map(({ key }) => key);
  if (given.length > 0) {
    const { error } = await db.upsert(given, { onConflict: "key" });
    if (error) throw new Error("Could not save the settings.", { cause: error });
  }
  if (blank.length > 0) {
    const { error } = await getSupabaseAdmin().from("site_settings").delete().in("key", blank);
    if (error) throw new Error("Could not save the settings.", { cause: error });
  }
}
/** One achievement by ID, or null. The caller validates the ID first. */
export async function findAchievementById(id: string): Promise<Achievement | null> {
  const { data, error } = await getSupabaseAdmin().from("achievements").select(ACHIEVEMENT_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load the achievement.", { cause: error });
  return data ? mapRow(data) : null;
}
export async function insertAchievement(input: AchievementInput, imageUrl: string | null): Promise<Achievement> {
  const { data, error } = await getSupabaseAdmin().from("achievements").insert(toRow(input, imageUrl)).select(ACHIEVEMENT_COLUMNS).single();
  if (error || !data) throw new Error("Could not add the achievement.", { cause: error });
  return mapRow(data);
}
/** Returns null when no achievement has that ID. */
export async function updateAchievementRow(id: string, input: AchievementInput, imageUrl: string | null): Promise<Achievement | null> {
  const { data, error } = await getSupabaseAdmin().from("achievements").update(toRow(input, imageUrl)).eq("id", id).select(ACHIEVEMENT_COLUMNS).maybeSingle();
  if (error) throw new Error("Could not update the achievement.", { cause: error });
  return data ? mapRow(data) : null;
}
/** Returns false when no achievement has that ID. */
export async function deleteAchievementRow(id: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().from("achievements").delete().eq("id", id).select("id");
  if (error) throw new Error("Could not delete the achievement.", { cause: error });
  return (data?.length ?? 0) > 0;
}
