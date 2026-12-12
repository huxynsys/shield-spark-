import { z } from "zod";
import { httpsUrl, httpsUrlOnDomains, optional, singleLineText } from "./shared";

/** Domains each social link may point to. Stops typos and links to look-alike sites. */
export const LINKEDIN_DOMAINS = ["linkedin.com"] as const;
export const INSTAGRAM_DOMAINS = ["instagram.com"] as const;
export const WHATSAPP_DOMAINS = ["whatsapp.com", "wa.me"] as const;

const sortOrder = z.coerce.number("Order must be a number.").int("Order must be a whole number.").min(0).max(1000).default(0);

/** Input for adding or editing a team member. Blank optional fields count as not given. */
export const teamMemberSchema = z.strictObject({
  name: singleLineText("Name", 2, 80),
  role: singleLineText("Role", 2, 80),
  skills: optional(singleLineText("Skills", 2, 300)),
  linkedinUrl: optional(httpsUrlOnDomains("LinkedIn link", LINKEDIN_DOMAINS)),
  photoUrl: optional(httpsUrl("Photo link")),
  sortOrder,
  published: z.boolean().default(true),
});

export const achievementSchema = z.strictObject({
  label: singleLineText("Label", 2, 80),
  value: singleLineText("Value", 1, 40),
  sortOrder,
});

/** Public contact details. A blank field means "remove this setting". */
export const siteSettingsSchema = z.strictObject({
  contactEmail: optional(
    z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "Email is too long.")
      .pipe(z.email("Enter an email like name@mail.com.")),
  ),
  linkedinUrl: optional(httpsUrlOnDomains("LinkedIn link", LINKEDIN_DOMAINS)),
  instagramUrl: optional(httpsUrlOnDomains("Instagram link", INSTAGRAM_DOMAINS)),
  whatsappUrl: optional(httpsUrlOnDomains("WhatsApp link", WHATSAPP_DOMAINS)),
});

export type TeamMemberInput = z.infer<typeof teamMemberSchema>;
export type AchievementInput = z.infer<typeof achievementSchema>;
export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
