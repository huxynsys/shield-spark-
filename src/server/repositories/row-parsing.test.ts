import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { parseRow, parseRows, timestamp } from "./row-parsing";

const schema = z.object({ id: z.string(), at: timestamp });

describe("row parsing", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("keeps good rows, skips bad ones, and logs only the count", () => {
    const rows = parseRows(schema, [{ id: "a", at: "2030-01-01T00:00:00Z" }, { id: "asha@mail.com", at: "not a date" }, null], "events");
    expect(rows).toEqual([{ id: "a", at: "2030-01-01T00:00:00Z" }]);
    expect(vi.mocked(console.error)).toHaveBeenCalledWith("events: skipped 2 row(s) that did not match the expected shape.");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("asha@mail.com");
  });

  it("throws when the answer is not a list, or a single row is wrong", () => {
    expect(() => parseRows(schema, { id: "a" }, "events")).toThrow("did not return a list");
    expect(() => parseRow(schema, { id: 1, at: "x" }, "event")).toThrow("did not match");
    expect(parseRow(schema, { id: "a", at: "2030-01-01" }, "event")).toEqual({ id: "a", at: "2030-01-01" });
  });
});
