/**
 * How often one visitor (identified by IP) may use each public action. Windows are in seconds.
 * Limits are generous on purpose: students on one campus network share an IP address.
 */
export const RATE_LIMITS = {
  registration: { limit: 30, windowSeconds: 15 * 60 },
  contact: { limit: 10, windowSeconds: 60 * 60 },
  collaboration: { limit: 10, windowSeconds: 60 * 60 },
  login: { limit: 10, windowSeconds: 15 * 60 },
  chat: { limit: 20, windowSeconds: 60 },
  /** All visitors together, so a few people cannot use up the shared Gemini free-tier quota. */
  chatGlobal: { limit: 12, windowSeconds: 60 },
} as const;

export type RateLimitPolicy = keyof typeof RATE_LIMITS;
