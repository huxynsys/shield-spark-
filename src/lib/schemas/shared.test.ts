import { describe, expect, it } from "vitest";
import { emailAddress, httpsUrl, httpsUrlOnDomains, isOnDomain, isSafeHttpsUrl, multiLineText, optional, singleLineText } from "./shared";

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

describe("isOnDomain", () => {
  const domains = ["linkedin.com"];

  it.each(["https://linkedin.com/in/asha", "https://www.linkedin.com/company/shieldspark", "https://LinkedIn.com/x"])(
    "accepts %s",
    (url) => expect(isOnDomain(url, domains)).toBe(true),
  );

  it.each([
    "https://evil-linkedin.com/in/asha",
    "https://notlinkedin.com",
    "https://linkedin.com.evil.com/in/asha",
    "https://evil.com/linkedin.com",
    "https://evil.com/?u=linkedin.com",
    "not a url",
  ])("rejects %s", (url) => expect(isOnDomain(url, domains)).toBe(false));
});

describe("httpsUrlOnDomains", () => {
  const schema = httpsUrlOnDomains("LinkedIn link", ["linkedin.com"]);

  it("accepts a link on the domain", () => {
    expect(schema.parse(" https://www.linkedin.com/in/asha ")).toBe("https://www.linkedin.com/in/asha");
  });

  it("gives one clear message per problem, not two", () => {
    const wrongSite = schema.safeParse("https://example.com/asha");
    expect(wrongSite.success ? [] : wrongSite.error.issues.map((i) => i.message)).toEqual([
      "LinkedIn link must be a link on linkedin.com.",
    ]);
    const notHttps = schema.safeParse("http://linkedin.com/in/asha");
    expect(notHttps.success ? [] : notHttps.error.issues.map((i) => i.message)).toEqual([
      "LinkedIn link must be a link that starts with https://.",
    ]);
  });
});

describe("emailAddress", () => {
  it("trims and lowercases, so the same address always compares equal", () => {
    expect(emailAddress.parse("  Asha.Khan@Mail.COM ")).toBe("asha.khan@mail.com");
  });

  it.each(["", "nope", "a@", "@b.co", "a b@c.co", `${"a".repeat(250)}@mail.com`])("rejects %j with a plain message", (value) => {
    const result = emailAddress.safeParse(value);
    expect(result.success).toBe(false);
    expect(result.success ? "" : result.error.issues[0].message).toMatch(/^(Enter an email like name@mail\.com\.|Email is too long\.)$/);
  });
});
