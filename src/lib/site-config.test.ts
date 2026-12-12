import { afterEach, describe, expect, it, vi } from "vitest";
import { getSiteTimeZone } from "./site-config";

describe("getSiteTimeZone", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the configured zone", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_TIME_ZONE", " Asia/Kolkata ");
    expect(getSiteTimeZone()).toBe("Asia/Kolkata");
  });

  it("falls back to UTC when missing, blank or unknown", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_TIME_ZONE", "");
    expect(getSiteTimeZone()).toBe("UTC");
    vi.stubEnv("NEXT_PUBLIC_SITE_TIME_ZONE", "Mars/Olympus");
    expect(getSiteTimeZone()).toBe("UTC");
  });
});
