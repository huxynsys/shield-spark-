import "server-only";
import { getSupabasePublic } from "@/server/supabase/public";
import type { Achievement, SiteSettings, TeamMember } from "@/types/content";
import {
  ACHIEVEMENT_COLUMNS,
  TEAM_COLUMNS,
  toAchievement,
  toSiteSettings,
  toTeamMember,
  achievementRowSchema,
  settingRowSchema,
  teamRowSchema,
} from "./content-mapper";
import { parseRows } from "./row-parsing";

// Every query has a limit so a table can never be read without bounds.
const TEAM_LIMIT = 100;
const ACHIEVEMENT_LIMIT = 50;
const SETTINGS_LIMIT = 20;

function failed(error: unknown): never {
  throw new Error("Could not load site content.", { cause: error });
}

/** Published team members in the order the admin chose. Row Level Security hides unpublished rows. */
export async function findPublishedTeamMembers(): Promise<TeamMember[]> {
  const { data, error } = await getSupabasePublic()
    .from("team_members")
    .select(TEAM_COLUMNS)
    .eq("published", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .limit(TEAM_LIMIT);
  if (error || !data) failed(error);
  return parseRows(teamRowSchema, data, "team").map(toTeamMember);
}

export async function findAchievements(): Promise<Achievement[]> {
  const { data, error } = await getSupabasePublic()
    .from("achievements")
    .select(ACHIEVEMENT_COLUMNS)
    .order("sort_order", { ascending: true })
    .order("label", { ascending: true })
    .limit(ACHIEVEMENT_LIMIT);
  if (error || !data) failed(error);
  return parseRows(achievementRowSchema, data, "achievements").map(toAchievement);
}

export async function findSiteSettings(): Promise<SiteSettings> {
  const { data, error } = await getSupabasePublic().from("site_settings").select("key,value").limit(SETTINGS_LIMIT);
  if (error || !data) failed(error);
  return toSiteSettings(parseRows(settingRowSchema, data, "settings"));
}
