import { z } from "zod";
import { ACHIEVEMENT_KINDS } from "@/types/content";
import { emailAddress, httpsUrl, httpsUrlOnDomains, multiLineText, optional, singleLineText } from "./shared";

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

export const ACHIEVEMENT_LIMITS = { label: 80, value: 40, details: 500, issuer: 120 } as const;
const DAY_MS = 24 * 60 * 60 * 1000;
/** A calendar date that is not in the future (a day of slack covers every time zone). */
const pastDate = z.iso
  .date("Enter a valid date.")
  .refine((value) => new Date(`${value}T00:00:00Z`).getTime() <= Date.now() + DAY_MS, "The date cannot be in the future.");
/**
 * Input for adding or editing an achievement. A milestone needs a value; a shield, award or certificate
 * needs details (its picture is checked by the service, because it is a file). Fields that do not apply are cleared.
 */
export const achievementSchema = z
  .strictObject({
    kind: z.enum(ACHIEVEMENT_KINDS, "Choose milestone, shield, award or certificate.").default("milestone"),
    label: singleLineText("Title", 2, ACHIEVEMENT_LIMITS.label),
    value: optional(singleLineText("Value", 1, ACHIEVEMENT_LIMITS.value)),
    details: optional(multiLineText("Details", 2, ACHIEVEMENT_LIMITS.details)),
    issuer: optional(singleLineText("Received from", 2, ACHIEVEMENT_LIMITS.issuer)),
    receivedOn: optional(pastDate),
    sortOrder,
  })
  .superRefine((input, ctx) => {
    if (input.kind === "milestone" && !input.value) ctx.addIssue({ code: "custom", path: ["value"], message: "Enter the number, for example 12." });
    if (input.kind !== "milestone" && !input.details) ctx.addIssue({ code: "custom", path: ["details"], message: "Enter a few words about what it was for." });
  })
  .transform(({ value, details, issuer, receivedOn, ...rest }) =>
    rest.kind === "milestone"
      ? { ...rest, value: value ?? null, details: null, issuer: null, receivedOn: null }
      : { ...rest, value: null, details: details ?? null, issuer: issuer ?? null, receivedOn: receivedOn ?? null },
  );

/** Public contact details. A blank field means "remove this setting". */
export const siteSettingsSchema = z.strictObject({
  contactEmail: optional(emailAddress),
  linkedinUrl: optional(httpsUrlOnDomains("LinkedIn link", LINKEDIN_DOMAINS)),
  instagramUrl: optional(httpsUrlOnDomains("Instagram link", INSTAGRAM_DOMAINS)),
  whatsappUrl: optional(httpsUrlOnDomains("WhatsApp link", WHATSAPP_DOMAINS)),
});

export type TeamMemberInput = z.infer<typeof teamMemberSchema>;
export type AchievementInput = z.infer<typeof achievementSchema>;
export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
