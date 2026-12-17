import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";
describe("csvCell", () => {
  it("leaves plain text alone", () => {
    expect(csvCell("Asha Khan")).toBe("Asha Khan");
    expect(csvCell("")).toBe("");
  });
  it.each(["=1+1", "+1", "-1", "@SUM(A1)", "\tcmd", "=HYPERLINK(1)"])("neutralises the formula %j", (value) => {
    expect(csvCell(value).startsWith("'")).toBe(true);
  });
  it("quotes commas, quotes and line breaks, doubling inner quotes", () => {
    expect(csvCell("Khan, Asha")).toBe('"Khan, Asha"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
  });
  it("neutralises and quotes together", () => {
    expect(csvCell('=A1,"x"')).toBe(`"'=A1,""x"""`);
  });
});
describe("toCsv", () => {
  it("starts with a byte order mark and uses CRLF line endings", () => {
    expect(toCsv([["a", "b"], ["1", "2"]])).toBe("\uFEFFa,b\r\n1,2\r\n");
  });
});
