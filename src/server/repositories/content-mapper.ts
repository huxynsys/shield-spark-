import { INSTAGRAM_DOMAINS, LINKEDIN_DOMAINS, WHATSAPP_DOMAINS } from "@/lib/schemas/content";
import { isOnDomain, isSafeHttpsUrl } from "@/lib/schemas/shared";
import { EMPTY_SETTINGS, SETTING_KEYS, type AdminTeamMember, type Achievement, type SiteSettings, type TeamMember } from "@/types/content";

export const TEAM_COLUMNS = "id,name,role,skills,linkedin_url,photo_url,sort_order";
export const ACHIEVEMENT_COLUMNS = "id,label,value,sort_order";

export type TeamRow = {
  id: string;
  name: string;
  role: string;
  skills: string | null;
  linkedin_url: string | null;
  photo_url: string | null;
  sort_order: number;
};

export type AchievementRow = { id: string; label: string; value: string; sort_order: number };
export type SettingRow = { key: string; value: string };

/**
 * Keeps a stored link only if it is still a safe https link (and on the expected site, when given).
 * The database already checks this, so a failure means the row was changed outside the app.
 */
function safeLink(value: string | null, domains?: readonly string[]): string | null {
  if (!value || !isSafeHttpsUrl(value)) return null;
  return domains && !isOnDomain(value, domains) ? null : value;
}

export const toTeamMember = (row: TeamRow): TeamMember => ({
  id: row.id,
  name: row.name,
  role: row.role,
  skills: row.skills,
  linkedinUrl: safeLink(row.linkedin_url, LINKEDIN_DOMAINS),
  photoUrl: safeLink(row.photo_url),
  sortOrder: row.sort_order,
});

export const toAchievement = (row: AchievementRow): Achievement => ({
  id: row.id,
  label: row.label,
  value: row.value,
  sortOrder: row.sort_order,
});

const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

const SETTING_RULES: Record<keyof SiteSettings, (value: string) => string | null> = {
  contactEmail: (value) => (value.length <= 254 && EMAIL.test(value) ? value : null),
  linkedinUrl: (value) => safeLink(value, LINKEDIN_DOMAINS),
  instagramUrl: (value) => safeLink(value, INSTAGRAM_DOMAINS),
  whatsappUrl: (value) => safeLink(value, WHATSAPP_DOMAINS),
};

/** Turns key/value rows into settings. Unknown keys and unsafe values are ignored. */
export function toSiteSettings(rows: SettingRow[]): SiteSettings {
  const settings: SiteSettings = { ...EMPTY_SETTINGS };
  for (const { key, value } of rows) {
    if (!Object.hasOwn(SETTING_KEYS, key)) continue;
    const field = SETTING_KEYS[key as keyof typeof SETTING_KEYS];
    settings[field] = SETTING_RULES[field](value);
  }
  return settings;
}
export const ADMIN_TEAM_COLUMNS = `${TEAM_COLUMNS},published`;
export type AdminTeamRow = TeamRow & { published: boolean };
export const toAdminTeamMember = (row: AdminTeamRow): AdminTeamMember => ({ ...toTeamMember(row), published: row.published });
