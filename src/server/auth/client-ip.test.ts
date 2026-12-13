import { describe, expect, it } from "vitest";
import { clientIp } from "./client-ip";

const h = (headers: Record<string, string>) => new Headers(headers);

describe("clientIp", () => {
  it("prefers x-real-ip", () => {
    expect(clientIp(h({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" }))).toBe("203.0.113.7");
  });

  it("falls back to the first x-forwarded-for address", () => {
    expect(clientIp(h({ "x-forwarded-for": "203.0.113.7, 10.0.0.1, 10.0.0.2" }))).toBe("203.0.113.7");
    expect(clientIp(h({ "x-forwarded-for": "  203.0.113.7  " }))).toBe("203.0.113.7");
  });

  it("accepts IPv6", () => {
    expect(clientIp(h({ "x-real-ip": "2001:db8::1" }))).toBe("2001:db8::1");
  });

  it.each([
    ["no headers", {}],
    ["text that is not an address", { "x-real-ip": "not-an-ip" }],
    ["an address with a port", { "x-real-ip": "203.0.113.7:8080" }],
    ["a long junk value", { "x-forwarded-for": "a".repeat(5000) }],
    ["an empty value", { "x-real-ip": "" }],
  ])("returns unknown for %s", (_name, headers) => {
    expect(clientIp(h(headers))).toBe("unknown");
  });
});
