import "server-only";
import type { ZodError } from "zod";

/** The first message for each field. Problems with the form as a whole (such as unknown fields) go under "form". */
export function fieldErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = typeof issue.path[0] === "string" ? issue.path[0] : "form";
    errors[field] ??= field === "form" ? "Something is wrong with the form. Please reload the page and try again." : issue.message;
  }
  return errors;
}
