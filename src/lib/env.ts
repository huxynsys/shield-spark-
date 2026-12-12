import { z } from "zod";

/** Public values. They are bundled into the browser, so they must never hold secrets. */
const clientSchema = z.object({
  NEXT_PUBLIC_FIREBASE_API_KEY: z.string().min(1),
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().min(1),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: z.string().min(1),
  NEXT_PUBLIC_FIREBASE_APP_ID: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: z.url(),
});

/** Secrets. Only read these from server-only modules. */
const serverSchema = z.object({
  FIREBASE_ADMIN_PROJECT_ID: z.string().min(1),
  FIREBASE_ADMIN_CLIENT_EMAIL: z.email(),
  FIREBASE_ADMIN_PRIVATE_KEY: z
    .string()
    .min(1)
    // .env files store line breaks as the two characters \n
    .transform((key) => key.replace(/\\n/g, "\n"))
    .refine((key) => key.includes("BEGIN PRIVATE KEY"), "must be a PEM private key"),
  ADMIN_SESSION_DAYS: z.coerce.number().int().min(1).max(14).default(5),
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
