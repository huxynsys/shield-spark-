export const REGISTRATION_STATUSES = ["registered", "duplicate", "full", "closed", "past", "not_found"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

/** What the database decided, plus how many spots remain. */
export type RegistrationResult = { status: RegistrationStatus; spotsLeft: number };

/** The answer to a registration request: a database decision, or field errors to show beside the form. */
export type RegisterOutcome = RegistrationResult | { status: "invalid"; fieldErrors: Record<string, string> };
