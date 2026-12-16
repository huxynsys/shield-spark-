import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ checkRateLimit: vi.fn(), verifyTurnstile: vi.fn() }));
vi.mock("@/server/services/rate-limit-service", () => ({ checkRateLimit: m.checkRateLimit }));
vi.mock("@/server/services/turnstile-service", () => ({ verifyTurnstile: m.verifyTurnstile }));

import { guardPublicForm } from "./public-form";

const parse = vi.fn();
const options = { policy: "contact", parse, unavailable: "Sending is temporarily unavailable." } as const;

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://shieldspark.org/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", host: "shieldspark.org", "x-real-ip": "203.0.113.7", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const refusal = async (promise: Promise<Awaited<ReturnType<typeof guardPublicForm>>>) => {
  const result = await promise;
  if (result.ok) throw new Error("expected a refusal");
  return { status: result.response.status, body: await result.response.json() };
};

describe("guardPublicForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    parse.mockReturnValue({ ok: true, data: { clean: true } });
    m.checkRateLimit.mockResolvedValue({ allowed: true });
    m.verifyTurnstile.mockResolvedValue("passed");
  });

  it("returns the cleaned data when every check passes, and checks the visitor's IP", async () => {
    const result = await guardPublicForm(post({ name: "x", turnstileToken: "token-1" }), options);
    expect(result).toEqual({ ok: true, data: { clean: true } });
    expect(m.checkRateLimit).toHaveBeenCalledWith("contact", "203.0.113.7");
    expect(m.verifyTurnstile).toHaveBeenCalledWith("token-1", "203.0.113.7");
  });

  it("passes only the form fields to the parser, never the Turnstile token", async () => {
    await guardPublicForm(post({ name: "x", turnstileToken: "token-1" }), options);
    expect(parse).toHaveBeenCalledWith({ name: "x" });
  });

  it("refuses another site with 403 before reading the body", async () => {
    const { status } = await refusal(guardPublicForm(post({}, { origin: "https://evil.example.com" }), options));
    expect(status).toBe(403);
    expect(parse).not.toHaveBeenCalled();
  });

  it.each([
    ["form data", "a=1", { "content-type": "application/x-www-form-urlencoded" }, 415],
    ["invalid JSON", "{nope", {}, 400],
    ["a body over 4 KB", JSON.stringify({ message: "x".repeat(5000) }), {}, 413],
  ])("refuses %s with %i before any other check", async (_name, body, headers, status) => {
    expect((await refusal(guardPublicForm(post(body, headers), options))).status).toBe(status);
    expect(m.checkRateLimit).not.toHaveBeenCalled();
    expect(m.verifyTurnstile).not.toHaveBeenCalled();
  });

  it("returns field errors with 400, and uses up neither a rate limit hit nor a Turnstile token", async () => {
    parse.mockReturnValue({ ok: false, fieldErrors: { email: "Enter an email like name@mail.com." } });
    const { status, body } = await refusal(guardPublicForm(post({ turnstileToken: "t" }), options));
    expect(status).toBe(400);
    expect(body).toMatchObject({ error: "invalid", fieldErrors: { email: "Enter an email like name@mail.com." } });
    expect(m.checkRateLimit).not.toHaveBeenCalled();
    expect(m.verifyTurnstile).not.toHaveBeenCalled();
  });

  it.each([null, "text", 42, [1]])("hands a body that is not an object (%j) to the parser unchanged", async (body) => {
    await guardPublicForm(post(JSON.stringify(body)), options);
    expect(parse).toHaveBeenCalledWith(body);
  });

  it("answers 429 over the limit, before Turnstile", async () => {
    m.checkRateLimit.mockResolvedValue({ allowed: false });
    const { status, body } = await refusal(guardPublicForm(post({}), options));
    expect(status).toBe(429);
    expect(body.error).toBe("rate_limited");
    expect(m.verifyTurnstile).not.toHaveBeenCalled();
  });

  it("fails closed with the form's own message when the rate limit cannot be checked", async () => {
    m.checkRateLimit.mockRejectedValue(new Error("db down"));
    const { status, body } = await refusal(guardPublicForm(post({}), options));
    expect(status).toBe(503);
    expect(body.message).toBe("Sending is temporarily unavailable.");
    expect(m.verifyTurnstile).not.toHaveBeenCalled();
  });

  it("answers 400 when the security check fails, and 503 when it is unavailable", async () => {
    m.verifyTurnstile.mockResolvedValue("failed");
    expect((await refusal(guardPublicForm(post({}), options))).body.error).toBe("captcha_failed");
    m.verifyTurnstile.mockResolvedValue("unavailable");
    const { status, body } = await refusal(guardPublicForm(post({}), options));
    expect([status, body.error]).toEqual([503, "captcha_unavailable"]);
  });

  it("uses the form's policy for the limit and the log, and never logs personal data", async () => {
    m.checkRateLimit.mockRejectedValue(new Error("secret db detail for asha@mail.com"));
    await refusal(guardPublicForm(post({ email: "asha@mail.com" }), { ...options, policy: "collaboration" }));
    expect(m.checkRateLimit).toHaveBeenCalledWith("collaboration", "203.0.113.7");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).toBe('[["collaboration: could not check the rate limit."]]');
  });
});
