import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

describe("proxy", () => {
  it("sends a CSP with a fresh nonce on every page response", () => {
    const csp = () => proxy(new NextRequest("https://shieldspark.org/about")).headers.get("content-security-policy") ?? "";
    const first = csp().match(/'nonce-([^']+)'/)?.[1];
    expect(first).toBeTruthy();
    expect(csp()).not.toContain(`'nonce-${first}'`);
    expect(csp()).not.toContain("unsafe-inline' https");
  });
});
