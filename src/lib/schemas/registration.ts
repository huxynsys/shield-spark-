import { z } from "zod";
import { singleLineText } from "./shared";

export const REGISTRATION_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
} as const;

/** Input for registering for an event. The email is trimmed and lowercased so duplicates match. */
export const registrationSchema = z.strictObject({
  name: singleLineText("Name", REGISTRATION_LIMITS.name.min, REGISTRATION_LIMITS.name.max),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(REGISTRATION_LIMITS.email.max, "Email is too long.")
    .pipe(z.email("Enter an email like name@mail.com.")),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
