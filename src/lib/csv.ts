const FORMULA_START = /^[=+\-@\t\r]/;
/**
 * One CSV cell. Text that a spreadsheet would run as a formula (starting with = + - @) gets a leading apostrophe,
 * so a hostile name cannot execute anything when an admin opens the export. Cells with commas, quotes or line breaks are quoted.
 */
export function csvCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
/** Rows to CSV text with CRLF line endings and a UTF-8 byte order mark, so Excel reads accented names correctly. */
export function toCsv(rows: string[][]): string {
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
