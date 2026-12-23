export type TeamMember = {
  id: string;
  name: string;
  role: string;
  skills: string | null;
  linkedinUrl: string | null;
  photoUrl: string | null;
  sortOrder: number;
};

export const ACHIEVEMENT_KINDS = ["milestone", "shield", "award", "certificate"] as const;
export type AchievementKind = (typeof ACHIEVEMENT_KINDS)[number];
export const ACHIEVEMENT_KIND_LABELS: Record<AchievementKind, string> = {
  milestone: "Milestone",
  shield: "Shield",
  award: "Award",
  certificate: "Certificate",
};
/**
 * A milestone is a number and a label ("12", "Events held"). A shield, award or certificate has a title (label),
 * details and a picture, and may say who gave it and when. Fields that do not apply are null.
 */
export type Achievement = {
  id: string;
  kind: AchievementKind;
  label: string;
  value: string | null;
  details: string | null;
  issuer: string | null;
  /** Date only, YYYY-MM-DD. */
  receivedOn: string | null;
  imageUrl: string | null;
  sortOrder: number;
};

/** Public contact details and social links. A null value means "not set": hide it, never invent one. */
export type SiteSettings = {
  contactEmail: string | null;
  linkedinUrl: string | null;
  instagramUrl: string | null;
  whatsappUrl: string | null;
};

export const EMPTY_SETTINGS: SiteSettings = {
  contactEmail: null,
  linkedinUrl: null,
  instagramUrl: null,
  whatsappUrl: null,
};

/** Database key for each setting. */
export const SETTING_KEYS = {
  contact_email: "contactEmail",
  linkedin_url: "linkedinUrl",
  instagram_url: "instagramUrl",
  whatsapp_url: "whatsappUrl",
} as const satisfies Record<string, keyof SiteSettings>;

/** A team member as admins see it, including people who are not published yet. */
export type AdminTeamMember = TeamMember & { published: boolean };
