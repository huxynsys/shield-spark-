import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots", () => {
  it("allows public pages, blocks admin and the API, and links the sitemap", () => {
    const result = robots();
    expect(result.rules).toEqual({ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] });
    expect(result.sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
