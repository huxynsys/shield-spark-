import { describe, expect, it } from "vitest";
import { parseClientEnv, parseCronEnv, parseGeminiEnv, parseNotifyEnv, parseServerEnv, parseTurnstileEnv } from "./env";

const client = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
};

const server = {
  NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key-TOP-SECRET-0123456789",
};

describe("parseClientEnv", () => {
  it("accepts a complete public config", () => {
    expect(parseClientEnv(client).NEXT_PUBLIC_SUPABASE_URL).toBe("https://demo.supabase.co");
  });

  it("names the missing variable", () => {
    expect(() => parseClientEnv({ ...client, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined })).toThrow(
      /NEXT_PUBLIC_SUPABASE_ANON_KEY/,
    );
  });

  it("rejects a site URL that is not a URL", () => {
    expect(() => parseClientEnv({ ...client, NEXT_PUBLIC_SITE_URL: "localhost" })).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
});

describe("parseServerEnv", () => {
  it("accepts a complete server config", () => {
    expect(parseServerEnv(server).SUPABASE_SERVICE_ROLE_KEY).toContain("TOP-SECRET");
  });

  it("defaults the session length to 5 days and rejects values over 14", () => {
    expect(parseServerEnv(server).ADMIN_SESSION_DAYS).toBe(5);
    expect(parseServerEnv({ ...server, ADMIN_SESSION_DAYS: "7" }).ADMIN_SESSION_DAYS).toBe(7);
    expect(() => parseServerEnv({ ...server, ADMIN_SESSION_DAYS: "30" })).toThrow(/ADMIN_SESSION_DAYS/);
  });

  it("rejects a service-role key that is missing or too short to be real", () => {
    expect(() => parseServerEnv({ ...server, SUPABASE_SERVICE_ROLE_KEY: undefined })).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
    expect(() => parseServerEnv({ ...server, SUPABASE_SERVICE_ROLE_KEY: "short" })).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });

  it("never puts secret values in the error message", () => {
    let message = "";
    try {
      parseServerEnv({ ...server, NEXT_PUBLIC_SUPABASE_URL: "not-a-url" });
    } catch (error) {
      message = String(error);
    }
    expect(message).toMatch(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(message).not.toContain("TOP-SECRET");
    expect(message).not.toContain("not-a-url");
  });
});

describe("parseCronEnv", () => {
  it("accepts a secret of at least 16 characters", () => {
    expect(parseCronEnv({ CRON_SECRET: "a-long-random-secret" }).CRON_SECRET).toBe("a-long-random-secret");
  });

  it("rejects a missing or short secret and never prints it", () => {
    expect(() => parseCronEnv({})).toThrow(/CRON_SECRET/);
    let message = "";
    try {
      parseCronEnv({ CRON_SECRET: "short-secret" });
    } catch (error) {
      message = String(error);
    }
    expect(message).toMatch(/CRON_SECRET/);
    expect(message).not.toContain("short-secret");
  });
});

describe("parseTurnstileEnv", () => {
  it("accepts a secret and rejects a missing or tiny one without printing it", () => {
    expect(parseTurnstileEnv({ TURNSTILE_SECRET_KEY: "0x4AAAAAAA-secret-value" }).TURNSTILE_SECRET_KEY).toBe("0x4AAAAAAA-secret-value");
    expect(() => parseTurnstileEnv({})).toThrow(/TURNSTILE_SECRET_KEY/);
    let message = "";
    try {
      parseTurnstileEnv({ TURNSTILE_SECRET_KEY: "tiny" });
    } catch (error) {
      message = String(error);
    }
    expect(message).toMatch(/TURNSTILE_SECRET_KEY/);
    expect(message).not.toContain("tiny");
  });
});
describe("parseNotifyEnv", () => {
  const ok = { EMAIL_API_KEY: "re_1234567890", NOTIFY_TO_EMAIL: "official@example.com" };
  it("defaults the sender to Resend's test sender", () => {
    expect(parseNotifyEnv(ok).NOTIFY_FROM_EMAIL).toBe("ShieldSpark <onboarding@resend.dev>");
  });
  it("treats an empty sender (as in .env.example) as not set", () => {
    expect(parseNotifyEnv({ ...ok, NOTIFY_FROM_EMAIL: "" }).NOTIFY_FROM_EMAIL).toBe("ShieldSpark <onboarding@resend.dev>");
  });
  it("rejects a missing key or a bad address, naming only the variable", () => {
    expect(() => parseNotifyEnv({ ...ok, EMAIL_API_KEY: undefined })).toThrow(/EMAIL_API_KEY/);
    expect(() => parseNotifyEnv({ ...ok, NOTIFY_TO_EMAIL: "nope" })).toThrow(/NOTIFY_TO_EMAIL/);
  });
});

describe("parseGeminiEnv", () => {
  it("defaults the model, and treats an empty one as not set", () => {
    expect(parseGeminiEnv({ GEMINI_API_KEY: "key-1234567890" }).GEMINI_MODEL).toBe("gemini-2.5-flash-lite");
    expect(parseGeminiEnv({ GEMINI_API_KEY: "key-1234567890", GEMINI_MODEL: "" }).GEMINI_MODEL).toBe("gemini-2.5-flash-lite");
  });
  it("rejects a missing key or a model name that could change the URL path", () => {
    expect(() => parseGeminiEnv({})).toThrow(/GEMINI_API_KEY/);
    expect(() => parseGeminiEnv({ GEMINI_API_KEY: "key-1234567890", GEMINI_MODEL: "../x?y" })).toThrow(/GEMINI_MODEL/);
  });
});
