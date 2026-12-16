import { z } from "zod";
import { emailAddress, singleLineText } from "./shared";

export const REGISTRATION_LIMITS = {
  name: { min: 2, max: 80 },
} as const;

/** Input for registering for an event. The email is trimmed and lowercased so duplicates match. */
export const registrationSchema = z.strictObject({
  name: singleLineText("Name", REGISTRATION_LIMITS.name.min, REGISTRATION_LIMITS.name.max),
  email: emailAddress,
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
