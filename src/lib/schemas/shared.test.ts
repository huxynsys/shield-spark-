import { describe, expect, it } from "vitest";
import { httpsUrl, isSafeHttpsUrl, multiLineText, optional, singleLineText } from "./shared";

describe("isSafeHttpsUrl", () => {
  it.each(["https://shieldspark.org", "https://www.linkedin.com/company/shieldspark", "https://a.co/x?y=1#z"])(
    "accepts %s",
    (url) => expect(isSafeHttpsUrl(url)).toBe(true),
  );

  it.each([
    "http://shieldspark.org",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "https://user:pass@shieldspark.org",
    "https://localhost",
    "//shieldspark.org",
    "shieldspark.org",
    "",
    "https://",
  ])("rejects %j", (url) => expect(isSafeHttpsUrl(url)).toBe(false));
});

describe("httpsUrl", () => {
  it("trims, then validates, and names the field in the message", () => {
    expect(httpsUrl("Banner link").parse("  https://a.co/b.png  ")).toBe("https://a.co/b.png");
    const result = httpsUrl("Banner link").safeParse("http://a.co/b.png");
    expect(result.success ? "" : result.error.issues[0].message).toBe("Banner link must be a link that starts with https://.");
  });

  it("rejects links over the length limit", () => {
    expect(httpsUrl("Link", 30).safeParse(`https://a.co/${"x".repeat(40)}`).success).toBe(false);
  });
});

describe("optional", () => {
  const schema = optional(singleLineText("Speaker", 2, 20));

  it("turns blank text and missing values into undefined", () => {
    expect(schema.parse("")).toBeUndefined();
    expect(schema.parse("   ")).toBeUndefined();
    expect(schema.parse(undefined)).toBeUndefined();
  });

  it("still validates text that is given", () => {
    expect(schema.parse(" Dr. Rao ")).toBe("Dr. Rao");
    expect(schema.safeParse("A").success).toBe(false);
    expect(schema.safeParse("x".repeat(21)).success).toBe(false);
  });
});

describe("text helpers", () => {
  it("single-line text rejects line breaks, multi-line text allows them", () => {
    expect(singleLineText("Title", 1, 50).safeParse("a\nb").success).toBe(false);
    expect(multiLineText("Body", 1, 50).safeParse("a\nb").success).toBe(true);
  });

  it("both reject other control characters", () => {
    expect(multiLineText("Body", 1, 50).safeParse("a\u0000b").success).toBe(false);
    expect(singleLineText("Title", 1, 50).safeParse("a\u0007b").success).toBe(false);
  });
});
