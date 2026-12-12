import { describe, expect, it } from "vitest";
import { isOwnStorageImage } from "./event-banner";

const SUPABASE = "https://abcd.supabase.co";

describe("isOwnStorageImage", () => {
  it("accepts a public image in our storage", () => {
    expect(isOwnStorageImage(`${SUPABASE}/storage/v1/object/public/site-images/ctf.webp`, SUPABASE)).toBe(true);
  });

  it.each([
    ["another host", "https://cdn.example.com/storage/v1/object/public/a.webp"],
    ["a look-alike host", "https://abcd.supabase.co.evil.com/storage/v1/object/public/a.webp"],
    ["a non-storage path on our host", `${SUPABASE}/rest/v1/events`],
    ["http", "http://abcd.supabase.co/storage/v1/object/public/a.webp"],
    ["a javascript link", "javascript:alert(1)"],
    ["text", "not a url"],
  ])("rejects %s", (_name, url) => {
    expect(isOwnStorageImage(url, SUPABASE)).toBe(false);
  });

  it("rejects when there is no image or no Supabase URL configured", () => {
    expect(isOwnStorageImage(null, SUPABASE)).toBe(false);
    expect(isOwnStorageImage(`${SUPABASE}/storage/v1/object/public/a.webp`, undefined)).toBe(false);
    expect(isOwnStorageImage(`${SUPABASE}/storage/v1/object/public/a.webp`, "nope")).toBe(false);
  });
});
