import { z } from "zod";

/** No control characters (they can break logs and layouts). Invisible letters used in some scripts stay allowed. */
export const SINGLE_LINE = /^[^\p{Cc}]*$/u;
/** Multi-line text: control characters are rejected except line breaks and tabs. */
export const MULTI_LINE = /^(?:[^\p{Cc}]|[\n\r\t])*$/u;

/** Trimmed one-line text with length limits and plain-language messages. */
export const singleLineText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)
    .regex(SINGLE_LINE, `${label} contains characters that are not allowed.`);

/** Trimmed multi-line text (messages, descriptions). */
export const multiLineText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)
    .regex(MULTI_LINE, `${label} contains characters that are not allowed.`);

/** True for an https URL with a real host and no embedded credentials. Blocks javascript:, data: and http:. */
export function isSafeHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.username === "" && url.password === "" && url.hostname.includes(".");
  } catch {
    return false;
  }
}

export const httpsUrl = (label: string, max = 500) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long.`)
    .refine(isSafeHttpsUrl, `${label} must be a link that starts with https://.`);

/** True when the link's host is the domain itself or one of its subdomains ("evil-linkedin.com" does not match). */
export function isOnDomain(value: string, domains: readonly string[]): boolean {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

/** An https link that must also belong to one of the given domains, such as linkedin.com. */
export const httpsUrlOnDomains = (label: string, domains: readonly string[], max = 500) =>
  httpsUrl(label, max).refine(
    (value) => !isSafeHttpsUrl(value) || isOnDomain(value, domains),
    `${label} must be a link on ${domains.join(" or ")}.`,
  );

/** An email address: trimmed and lowercased, so the same address always compares equal. */
export const emailAddress = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email is too long.")
  .pipe(z.email("Enter an email like name@mail.com."));

/** Form fields arrive as "" when left empty. Treat blank text as "not given". */
export const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema.optional());
