export const PARTICIPANT_TYPES = ["student", "professional"] as const;
export type ParticipantType = (typeof PARTICIPANT_TYPES)[number];
export const PARTICIPANT_TYPE_LABELS: Record<ParticipantType, string> = { student: "Student", professional: "Professional" };
export const REGISTRATION_STATUSES = ["registered", "duplicate", "full", "closed", "past", "not_found", "cnic_required", "external"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

/** What the database decided, plus how many spots remain. */
export type RegistrationResult = { status: RegistrationStatus; spotsLeft: number };

/** The answer to a registration request: a database decision, or field errors to show beside the form. */
export type RegisterOutcome = RegistrationResult | { status: "invalid"; fieldErrors: Record<string, string> };
