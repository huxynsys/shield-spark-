import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ rpc }) }));

import { hitRateLimit } from "./rate-limit-repository";

describe("rate limit repository", () => {
  beforeEach(() => vi.resetAllMocks());

  it("calls the database function with prefixed parameters and returns its boolean", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    expect(await hitRateLimit("contact:abc", 10, 3600)).toBe(true);
    expect(rpc).toHaveBeenCalledWith("rate_limit_hit", { p_key: "contact:abc", p_limit: 10, p_window_seconds: 3600 });

    rpc.mockResolvedValue({ data: false, error: null });
    expect(await hitRateLimit("contact:abc", 10, 3600)).toBe(false);
  });

  it.each([
    ["a database error", { data: null, error: { message: "secret detail" } }],
    ["a non-boolean answer", { data: "yes", error: null }],
    ["no answer", { data: null, error: null }],
  ])("throws a generic error for %s so callers can refuse the request", async (_name, answer) => {
    rpc.mockResolvedValue(answer);
    const error = await hitRateLimit("k", 1, 1).catch((e: Error) => e);
    expect((error as Error).message).toBe("Could not check the rate limit.");
    expect((error as Error).message).not.toContain("secret");
  });
});
