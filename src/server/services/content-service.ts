import "server-only";
import { findAchievements, findPublishedTeamMembers, findSiteSettings } from "@/server/repositories/content-repository";
import { EMPTY_SETTINGS, type Achievement, type SiteSettings, type TeamMember } from "@/types/content";

/**
 * Site content is decoration around the main pages. If the database is down, show the page without it
 * and log a short note, instead of failing the whole page. The note has no error details.
 */
async function orFallback<T>(what: string, load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch {
    console.error(`content: could not load ${what}.`);
    return fallback;
  }
}

export const getTeamMembers = (): Promise<TeamMember[]> => orFallback("team members", findPublishedTeamMembers, []);

export const getAchievements = (): Promise<Achievement[]> => orFallback("achievements", findAchievements, []);

export const getSiteSettings = (): Promise<SiteSettings> => orFallback("site settings", findSiteSettings, EMPTY_SETTINGS);
