import { describe, expect, it } from "vitest";
import { buildCsp, createNonce, securityHeaders } from "./security-headers";

const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("buildCsp", () => {
  const csp = buildCsp("abc123", false);
  it("allows scripts only with the request's nonce, never inline or eval in production", () => {
    const scripts = directive(csp, "script-src");
    expect(scripts).toContain("'nonce-abc123'");
    expect(scripts).toContain("'strict-dynamic'");
    expect(scripts).not.toContain("unsafe-inline");
    expect(scripts).not.toContain("unsafe-eval");
  });
  it("allows Cloudflare only for scripts and frames, and nothing else third-party", () => {
    expect(directive(csp, "frame-src")).toBe("frame-src https://challenges.cloudflare.com");
    expect(csp.match(/https?:\/\/[^\s;]+/g)).toEqual(["https://challenges.cloudflare.com", "https://challenges.cloudflare.com"]);
  });
  it("blocks plugins, framing, foreign forms and foreign connections", () => {
    for (const d of ["object-src 'none'", "frame-ancestors 'none'", "form-action 'self'", "base-uri 'self'", "connect-src 'self'", "default-src 'self'"]) {
      expect(csp.split("; ")).toContain(d);
    }
  });
  it("allows eval only in development, and upgrades to https only in production", () => {
    expect(csp).toContain("upgrade-insecure-requests");
    expect(buildCsp("n", true)).toContain("'unsafe-eval'");
    expect(buildCsp("n", true)).not.toContain("upgrade-insecure-requests");
  });
});

describe("createNonce", () => {
  it("is new each time and carries 128 bits", () => {
    const a = createNonce();
    expect(a).not.toBe(createNonce());
    expect(atob(a)).toHaveLength(16);
  });
});

describe("securityHeaders", () => {
  it("sets the fixed hardening headers, with HSTS in production only; the CSP comes from the proxy", () => {
    const keys = (dev: boolean) => securityHeaders(dev).map((h) => h.key);
    expect(keys(false)).toEqual(expect.arrayContaining(["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy", "Strict-Transport-Security"]));
    expect(keys(false)).not.toContain("Content-Security-Policy");
    expect(keys(true)).not.toContain("Strict-Transport-Security");
  });
});
