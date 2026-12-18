import { beforeEach, describe, expect, it, vi } from "vitest";

const { hitRateLimit } = vi.hoisted(() => ({ hitRateLimit: vi.fn() }));
vi.mock("@/server/repositories/rate-limit-repository", () => ({ hitRateLimit }));

import { RATE_LIMITS } from "@/lib/rate-limits";
import { checkRateLimit } from "./rate-limit-service";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    hitRateLimit.mockResolvedValue(true);
  });

  it("uses the policy's limit and window", async () => {
    await checkRateLimit("contact", "203.0.113.7");
    expect(hitRateLimit).toHaveBeenCalledWith(expect.stringMatching(/^contact:[0-9a-f]{32}$/), RATE_LIMITS.contact.limit, RATE_LIMITS.contact.windowSeconds);
  });

  it("maps the database answer to allowed", async () => {
    expect(await checkRateLimit("chat", "203.0.113.7")).toEqual({ allowed: true });
    hitRateLimit.mockResolvedValue(false);
    expect(await checkRateLimit("chat", "203.0.113.7")).toEqual({ allowed: false });
  });

  it("never stores the raw IP in the key", async () => {
    await checkRateLimit("login", "203.0.113.7");
    expect(String(hitRateLimit.mock.calls[0][0])).not.toContain("203.0.113.7");
  });

  it("gives each visitor and each action its own key", async () => {
    await checkRateLimit("contact", "203.0.113.7");
    await checkRateLimit("contact", "203.0.113.8");
    await checkRateLimit("collaboration", "203.0.113.7");
    await checkRateLimit("contact", "203.0.113.7");
    const keys = hitRateLimit.mock.calls.map(([key]) => key);
    expect(new Set(keys.slice(0, 3)).size).toBe(3);
    expect(keys[3]).toBe(keys[0]);
  });

  it("fails closed: a database error is thrown, never turned into allowed", async () => {
    hitRateLimit.mockRejectedValue(new Error("Could not check the rate limit."));
    await expect(checkRateLimit("registration", "203.0.113.7")).rejects.toThrow("Could not check the rate limit.");
  });

  it("defines a limit and window for every public action", () => {
    for (const policy of Object.values(RATE_LIMITS)) {
      expect(policy.limit).toBeGreaterThan(0);
      expect(policy.windowSeconds).toBeGreaterThan(0);
    }
    expect(Object.keys(RATE_LIMITS).sort()).toEqual(["chat", "chatGlobal", "collaboration", "contact", "login", "registration"]);
  });
});
