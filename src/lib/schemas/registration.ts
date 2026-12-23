import { z } from "zod";
import { PARTICIPANT_TYPES } from "@/types/registration";
import { emailAddress, httpsUrlOnDomains, optional, singleLineText } from "./shared";
export const REGISTRATION_LIMITS = {
  name: { min: 2, max: 80 },
  organisation: { min: 2, max: 120 },
  linkedinUrl: { max: 200 },
} as const;
/** A Pakistani CNIC: 13 digits, typed with or without dashes. Stored as 12345-1234567-1. */
export const CNIC_PATTERN = /^(\d{5})-?(\d{7})-?(\d)$/;
export const cnicNumber = z
  .string()
  .trim()
  .regex(CNIC_PATTERN, "Enter your CNIC as 13 digits, like 12345-1234567-1.")
  .transform((value) => value.replace(CNIC_PATTERN, "$1-$2-$3"));
/**
 * Input for registering for an event. The email is trimmed and lowercased so duplicates match.
 * The CNIC is optional here: whether an event needs it is decided by the event (checked in the database).
 */
export const registrationSchema = z.strictObject({
  name: singleLineText("Name", REGISTRATION_LIMITS.name.min, REGISTRATION_LIMITS.name.max),
  email: emailAddress,
  linkedinUrl: httpsUrlOnDomains("LinkedIn profile", ["linkedin.com"], REGISTRATION_LIMITS.linkedinUrl.max),
  participantType: z.enum(PARTICIPANT_TYPES, "Choose student or professional."),
  organisation: singleLineText(
    "University or organization",
    REGISTRATION_LIMITS.organisation.min,
    REGISTRATION_LIMITS.organisation.max,
  ),
  cnic: optional(cnicNumber),
});
export type RegistrationInput = z.infer<typeof registrationSchema>;
