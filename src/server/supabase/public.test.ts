import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClient } = vi.hoisted(() => ({ createClient: vi.fn(() => ({ kind: "supabase" })) }));
vi.mock("@supabase/supabase-js", () => ({ createClient }));

const VALID_ENV = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-public",
};

describe("getSupabasePublic", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("uses the anon key, never the service-role key, and reuses one client", async () => {
    for (const [key, value] of Object.entries(VALID_ENV)) vi.stubEnv(key, value);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role-key-must-not-be-used-here");
    const { getSupabasePublic } = await import("./public");

    expect(getSupabasePublic()).toBe(getSupabasePublic());
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith("https://demo.supabase.co", "anon-key-public", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  });

  it("fails with variable names when the public config is incomplete", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    const { getSupabasePublic } = await import("./public");
    expect(() => getSupabasePublic()).toThrow(/NEXT_PUBLIC_SUPABASE_ANON_KEY/);
    expect(createClient).not.toHaveBeenCalled();
  });
});
