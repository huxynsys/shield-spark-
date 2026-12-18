import { describe, expect, it } from "vitest";
import { buildCsp, securityHeaders } from "./security-headers";

const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("buildCsp", () => {
  const csp = buildCsp(false);
  it("allows Cloudflare only for scripts and frames, and nothing else third-party", () => {
    expect(directive(csp, "script-src")).toContain("https://challenges.cloudflare.com");
    expect(directive(csp, "frame-src")).toBe("frame-src https://challenges.cloudflare.com");
    expect(csp.match(/https?:\/\/[^\s;]+/g)).toEqual(["https://challenges.cloudflare.com", "https://challenges.cloudflare.com"]);
  });
  it("blocks plugins, framing, foreign forms and foreign connections", () => {
    for (const d of ["object-src 'none'", "frame-ancestors 'none'", "form-action 'self'", "base-uri 'self'", "connect-src 'self'", "default-src 'self'"]) {
      expect(csp.split("; ")).toContain(d);
    }
  });
  it("allows eval only in development, and upgrades to https only in production", () => {
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(buildCsp(true)).toContain("'unsafe-eval'");
    expect(buildCsp(true)).not.toContain("upgrade-insecure-requests");
  });
});

describe("securityHeaders", () => {
  it("sets the standard hardening headers, with HSTS in production only", () => {
    const keys = (dev: boolean) => securityHeaders(dev).map((h) => h.key);
    expect(keys(false)).toEqual(expect.arrayContaining(["Content-Security-Policy", "X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy", "Strict-Transport-Security"]));
    expect(keys(true)).not.toContain("Strict-Transport-Security");
  });
});
