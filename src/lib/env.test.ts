import { describe, expect, it } from "vitest";
import { parseClientEnv, parseServerEnv } from "./env";

const client = {
  NEXT_PUBLIC_FIREBASE_API_KEY: "web-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "demo.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:1:web:1",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
};

const server = {
  FIREBASE_ADMIN_PROJECT_ID: "demo",
  FIREBASE_ADMIN_CLIENT_EMAIL: "svc@demo.iam.gserviceaccount.com",
  FIREBASE_ADMIN_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nTOP-SECRET\\n-----END PRIVATE KEY-----\\n",
};

describe("parseClientEnv", () => {
  it("accepts a complete public config", () => {
    expect(parseClientEnv(client).NEXT_PUBLIC_FIREBASE_PROJECT_ID).toBe("demo");
  });

  it("names the missing variable", () => {
    expect(() => parseClientEnv({ ...client, NEXT_PUBLIC_FIREBASE_API_KEY: undefined })).toThrow(
      /NEXT_PUBLIC_FIREBASE_API_KEY/,
    );
  });

  it("rejects a site URL that is not a URL", () => {
    expect(() => parseClientEnv({ ...client, NEXT_PUBLIC_SITE_URL: "localhost" })).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
});

describe("parseServerEnv", () => {
  it("turns escaped \\n in the private key into real line breaks", () => {
    const env = parseServerEnv(server);
    expect(env.FIREBASE_ADMIN_PRIVATE_KEY).toContain("\n");
    expect(env.FIREBASE_ADMIN_PRIVATE_KEY).not.toContain("\\n");
  });

  it("defaults the session length to 5 days and rejects values over 14", () => {
    expect(parseServerEnv(server).ADMIN_SESSION_DAYS).toBe(5);
    expect(parseServerEnv({ ...server, ADMIN_SESSION_DAYS: "7" }).ADMIN_SESSION_DAYS).toBe(7);
    expect(() => parseServerEnv({ ...server, ADMIN_SESSION_DAYS: "30" })).toThrow(/ADMIN_SESSION_DAYS/);
  });

  it("rejects a private key that is not a PEM key", () => {
    expect(() => parseServerEnv({ ...server, FIREBASE_ADMIN_PRIVATE_KEY: "not-a-key" })).toThrow(
      /FIREBASE_ADMIN_PRIVATE_KEY/,
    );
  });

  it("never puts secret values in the error message", () => {
    let message = "";
    try {
      parseServerEnv({ ...server, FIREBASE_ADMIN_CLIENT_EMAIL: "bad", FIREBASE_ADMIN_PRIVATE_KEY: "TOP-SECRET-oops" });
    } catch (error) {
      message = String(error);
    }
    expect(message).toMatch(/FIREBASE_ADMIN_CLIENT_EMAIL/);
    expect(message).not.toContain("TOP-SECRET");
    expect(message).not.toContain("bad,");
  });
});
