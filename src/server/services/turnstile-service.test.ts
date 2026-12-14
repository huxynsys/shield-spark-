import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "./turnstile-service";

const SECRET = "turnstile-secret-value-0123";
const TOKEN = "token-from-the-widget";
const URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const answer = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
const fetchMock = vi.fn();

describe("verifyTurnstile", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("TURNSTILE_SECRET_KEY", SECRET);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockImplementation(() => answer({ success: true }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("passes when Cloudflare says success, sending the secret, token and visitor IP", async () => {
    expect(await verifyTurnstile(TOKEN, "203.0.113.7")).toBe("passed");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(URL);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ secret: SECRET, response: TOKEN, remoteip: "203.0.113.7" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("leaves out remoteip when the visitor's address is unknown", async () => {
    await verifyTurnstile(TOKEN, "unknown");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ secret: SECRET, response: TOKEN });
  });

  it("fails when Cloudflare says the token is bad, expired or reused", async () => {
    fetchMock.mockImplementation(() => answer({ success: false, "error-codes": ["timeout-or-duplicate"] }));
    expect(await verifyTurnstile(TOKEN, "203.0.113.7")).toBe("failed");
  });

  it.each([undefined, null, "", 42, {}, "x".repeat(2049)])("fails a bad token (%j) without calling Cloudflare", async (token) => {
    expect(await verifyTurnstile(token, "203.0.113.7")).toBe("failed");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("accepts a token of exactly 2048 characters", async () => {
    expect(await verifyTurnstile("x".repeat(2048), "203.0.113.7")).toBe("passed");
  });

  it("fails (not unavailable) when Cloudflare answers 400 with a token problem", async () => {
    fetchMock.mockImplementation(() => answer({ success: false, "error-codes": ["invalid-input-response"] }, 400));
    expect(await verifyTurnstile(TOKEN, "203.0.113.7")).toBe("failed");
  });

  it.each(["invalid-input-secret", "missing-input-secret", "bad-request", "internal-error"])(
    "is unavailable, and logs the code, when Cloudflare reports a setup problem (%s)",
    async (code) => {
      fetchMock.mockImplementation(() => answer({ success: false, "error-codes": [code] }, 400));
      expect(await verifyTurnstile(TOKEN, "203.0.113.7")).toBe("unavailable");
      expect(JSON.stringify(vi.mocked(console.error).mock.calls)).toContain(code);
    },
  );

  it("is unavailable when a token problem comes with a setup problem, so a wrong secret is never blamed on the visitor", async () => {
    fetchMock.mockImplementation(() => answer({ success: false, "error-codes": ["invalid-input-response", "invalid-input-secret"] }, 400));
    expect(await verifyTurnstile(TOKEN, "203.0.113.7")).toBe("unavailable");
  });

  it("does not log error codes it does not know, so Cloudflare cannot write into our logs", async () => {
    fetchMock.mockImplementation(() => answer({ success: false, "error-codes": ["x\nINJECTED-LINE"] }, 400));
    expect(await verifyTurnstile(TOKEN, "203.0.113.7")).toBe("unavailable");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("INJECTED");
  });

  it.each([
    ["a server error", () => answer({}, 500)],
    ["a network error", () => Promise.reject(new TypeError("fetch failed"))],
    ["a timeout", () => Promise.reject(new DOMException("timed out", "TimeoutError"))],
    ["an answer that is not JSON", () => Promise.resolve(new Response("<html>", { status: 200 }))],
    ["an answer of the wrong shape", () => answer({ ok: true })],
    ["a success that is not a boolean", () => answer({ success: "true" })],
  ])("is unavailable, never passed, after %s", async (_name, respond) => {
    fetchMock.mockImplementation(respond);
    expect(await verifyTurnstile(TOKEN, "203.0.113.7")).toBe("unavailable");
  });

  it("is unavailable when the secret is not configured, and does not call Cloudflare", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect(await verifyTurnstile(TOKEN, "203.0.113.7")).toBe("unavailable");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never logs the token or the secret", async () => {
    fetchMock.mockImplementation(() => Promise.reject(new Error(`boom ${SECRET} ${TOKEN}`)));
    await verifyTurnstile(TOKEN, "203.0.113.7");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    await verifyTurnstile(TOKEN, "203.0.113.7");
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).not.toContain(SECRET);
    expect(logged).not.toContain(TOKEN);
  });
});
