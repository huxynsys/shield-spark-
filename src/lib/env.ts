import { z } from "zod";

/** Public values. They are bundled into the browser, so they must never hold secrets. */
const clientSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

/** Secrets and the values the server needs to reach Supabase. Only read in server-only modules. */
const serverSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  ADMIN_SESSION_DAYS: z.coerce.number().int().min(1).max(14).default(5),
});

/** Secret that proves a request comes from our scheduled job. */
const cronSchema = z.object({ CRON_SECRET: z.string().min(16) });

/** Secret for Cloudflare Turnstile server-side verification. */
const turnstileSchema = z.object({ TURNSTILE_SECRET_KEY: z.string().min(10) });

/** Gemini (chatbot). The model is configurable because Google retires models over time. */
const geminiSchema = z.object({
  GEMINI_API_KEY: z.string().min(10),
  GEMINI_MODEL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().regex(/^[a-z0-9.-]{3,60}$/).default("gemini-3.5-flash-lite"),
  ),
});
/** Resend (email notifications). The default sender works before a domain is verified. */
const notifySchema = z.object({
  EMAIL_API_KEY: z.string().min(10),
  NOTIFY_TO_EMAIL: z.email(),
  NOTIFY_FROM_EMAIL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().min(3).max(200).default("ShieldSpark <onboarding@resend.dev>"),
  ),
});
export type ClientEnv = z.infer<typeof clientSchema>;
export type ServerEnv = z.infer<typeof serverSchema>;
type Source = Record<string, string | undefined>;

/** Lists the names of bad variables only. Values are never included, so secrets cannot leak into logs. */
function parse<T>(schema: z.ZodType<T>, source: Source, scope: string): T {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
  throw new Error(`Invalid or missing ${scope} environment variables: ${names.join(", ")}. See .env.example.`);
}

export const parseClientEnv = (source: Source): ClientEnv => parse(clientSchema, source, "public");
export const parseServerEnv = (source: Source): ServerEnv => parse(serverSchema, source, "server");
export const parseCronEnv = (source: Source) => parse(cronSchema, source, "cron");
export const parseTurnstileEnv = (source: Source) => parse(turnstileSchema, source, "turnstile");
export const parseNotifyEnv = (source: Source) => parse(notifySchema, source, "email");
export const parseGeminiEnv = (source: Source) => parse(geminiSchema, source, "gemini");
