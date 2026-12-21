import "server-only";
import { z } from "zod";

/** A timestamp string Postgres sent that a Date can read. */
export const timestamp = z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Not a timestamp.");

/**
 * Checks rows read from the database before the app uses them. The database already enforces these rules,
 * so a mismatch means a row was changed outside the app. Such rows are skipped, and only their count is
 * logged, never their content (it can hold names and emails). A response that is not a list at all throws.
 */
export function parseRows<T>(schema: z.ZodType<T>, data: unknown, what: string): T[] {
  if (!Array.isArray(data)) throw new Error(`${what}: the database did not return a list.`);
  const rows: T[] = [];
  let skipped = 0;
  for (const item of data) {
    const parsed = schema.safeParse(item);
    if (parsed.success) rows.push(parsed.data);
    else skipped++;
  }
  if (skipped > 0) console.error(`${what}: skipped ${skipped} row(s) that did not match the expected shape.`);
  return rows;
}

/** One row. A mismatch throws, so the caller answers with a generic server error instead of using bad data. */
export function parseRow<T>(schema: z.ZodType<T>, data: unknown, what: string): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new Error(`${what}: a row did not match the expected shape.`);
  return parsed.data;
}
