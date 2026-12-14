import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./origin";

const req = (headers: Record<string, string>) => new Request("https://shieldspark.org/api/x", { method: "POST", headers });

describe("isSameOrigin", () => {
  it("allows a request whose Origin host matches the host it was sent to", () => {
    expect(isSameOrigin(req({ origin: "https://shieldspark.org", host: "shieldspark.org" }))).toBe(true);
    expect(isSameOrigin(req({ origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(true);
  });

  it("uses the forwarded host when a proxy sets it", () => {
    expect(isSameOrigin(req({ origin: "https://shieldspark.org", "x-forwarded-host": "shieldspark.org", host: "internal:3000" }))).toBe(true);
  });

  it("allows requests with no Origin header (not a browser)", () => {
    expect(isSameOrigin(req({ host: "shieldspark.org" }))).toBe(true);
  });

  it.each([
    ["another site", { origin: "https://evil.example.com", host: "shieldspark.org" }],
    ["a look-alike host", { origin: "https://shieldspark.org.evil.com", host: "shieldspark.org" }],
    ["a different port", { origin: "http://localhost:4000", host: "localhost:3000" }],
    ["the string null", { origin: "null", host: "shieldspark.org" }],
    ["a malformed value", { origin: "not a url", host: "shieldspark.org" }],
    ["an Origin but no host to compare", { origin: "https://shieldspark.org" }],
  ])("refuses %s", (_name, headers) => {
    expect(isSameOrigin(req(headers))).toBe(false);
  });
});
