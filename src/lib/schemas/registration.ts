import { z } from "zod";
import { SINGLE_LINE } from "./event";

export const REGISTRATION_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
} as const;

/** Input for registering for an event. The email is trimmed and lowercased so duplicates match. */
export const registrationSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(REGISTRATION_LIMITS.name.min, `Name must be at least ${REGISTRATION_LIMITS.name.min} characters.`)
    .max(REGISTRATION_LIMITS.name.max, `Name must be at most ${REGISTRATION_LIMITS.name.max} characters.`)
    .regex(SINGLE_LINE, "Name contains characters that are not allowed."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(REGISTRATION_LIMITS.email.max, "Email is too long.")
    .pipe(z.email("Enter an email like name@mail.com.")),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
