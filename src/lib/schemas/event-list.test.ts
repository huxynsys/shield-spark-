import { describe, expect, it } from "vitest";
import { EVENTS_MAX_PAGE_SIZE, EVENTS_PAGE_SIZE, eventCategorySchema, eventIdSchema, eventListQuerySchema } from "./event-list";

describe("eventListQuerySchema", () => {
  it("defaults to a small page", () => {
    expect(eventListQuerySchema.parse({})).toEqual({ limit: EVENTS_PAGE_SIZE });
  });

  it("reads limit from query-string text", () => {
    expect(eventListQuerySchema.parse({ limit: "10" }).limit).toBe(10);
  });

  it.each(["0", "-1", "1.5", "abc", String(EVENTS_MAX_PAGE_SIZE + 1)])("rejects limit %s", (limit) => {
    expect(eventListQuerySchema.safeParse({ limit }).success).toBe(false);
  });

  it("rejects an oversized cursor", () => {
    expect(eventListQuerySchema.safeParse({ cursor: "a".repeat(301) }).success).toBe(false);
  });
});

describe("eventIdSchema", () => {
  it("accepts a UUID", () => {
    expect(eventIdSchema.safeParse("3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34").success).toBe(true);
  });

  it.each(["", "a/b", "../x", "a b", "123", "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34\n", "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34/x"])("rejects %j", (id) => {
    expect(eventIdSchema.safeParse(id).success).toBe(false);
  });
});

describe("category in the list query", () => {
  it.each(["webinar", "ctf", "workshop"])("accepts %s", (category) => {
    expect(eventListQuerySchema.parse({ category }).category).toBe(category);
    expect(eventCategorySchema.safeParse(category).success).toBe(true);
  });

  it("treats a missing category as all categories", () => {
    expect(eventListQuerySchema.parse({}).category).toBeUndefined();
  });

  it.each(["", "CTF", "party", "ctf,workshop", "ctf&limit=50", "ctf)", " ctf", ["ctf"], 7, null])("rejects %j", (category) => {
    expect(eventListQuerySchema.safeParse({ category }).success).toBe(false);
  });
});
