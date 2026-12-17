export type TeamMember = {
  id: string;
  name: string;
  role: string;
  skills: string | null;
  linkedinUrl: string | null;
  photoUrl: string | null;
  sortOrder: number;
};

export type Achievement = {
  id: string;
  label: string;
  value: string;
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
