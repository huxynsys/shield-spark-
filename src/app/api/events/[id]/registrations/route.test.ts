import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  verifyTurnstile: vi.fn(),
  registerForEvent: vi.fn(),
  revalidatePath: vi.fn(),
  notify: vi.fn(),
  getEvent: vi.fn(),
}));
vi.mock("@/server/notify/notify", () => ({ notify: m.notify }));
vi.mock("@/server/services/event-service", () => ({ getEvent: m.getEvent }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/server/services/rate-limit-service", () => ({ checkRateLimit: m.checkRateLimit }));
vi.mock("@/server/services/turnstile-service", () => ({ verifyTurnstile: m.verifyTurnstile }));
vi.mock("@/server/services/registration-service", async () => {
  const actual = await vi.importActual<typeof import("@/server/services/registration-service")>("@/server/services/registration-service");
  return { ...actual, registerForEvent: m.registerForEvent };
});
vi.mock("@/server/repositories/registration-repository", () => ({ registerForEvent: vi.fn() }));

import { POST } from "./route";

const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const details = { linkedinUrl: "https://linkedin.com/in/asha", participantType: "student", organisation: "FAST" };
const fields = { name: "Asha Khan", email: "asha@mail.com", ...details };
const valid = { ...fields, turnstileToken: "token-123" };

function call(body: unknown, headers: Record<string, string> = {}, id = ID) {
  const init = {
    method: "POST",
    headers: { "content-type": "application/json", host: "shieldspark.org", "x-real-ip": "203.0.113.7", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  };
  return POST(new Request(`https://shieldspark.org/api/events/${id}/registrations`, init), { params: Promise.resolve({ id }) });
}

describe("POST /api/events/[id]/registrations", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.checkRateLimit.mockResolvedValue({ allowed: true });
    m.verifyTurnstile.mockResolvedValue("passed");
    m.registerForEvent.mockResolvedValue({ status: "registered", spotsLeft: 5 });
    m.getEvent.mockResolvedValue({ title: "Intro to CTF" });
    m.notify.mockResolvedValue(undefined);
  });

  it("emails a notification with the event title after a registration is saved", async () => {
    await call(valid);
    expect(m.notify).toHaveBeenCalledWith({ kind: "registration", eventTitle: "Intro to CTF", name: "Asha Khan", email: "asha@mail.com" });
  });

  it("still registers when the event title cannot be read", async () => {
    m.getEvent.mockRejectedValue(new Error("db down"));
    const response = await call(valid);
    expect(response.status).toBe(201);
    expect(m.notify.mock.calls[0][0].eventTitle).toBe("(unknown event)");
  });

  it("keeps LinkedIn, organisation and CNIC out of the notification email", async () => {
    await call({ ...valid, cnic: "35202-1234567-1" });
    expect(JSON.stringify(m.notify.mock.calls[0][0])).not.toMatch(/linkedin|FAST|35202/);
  });
  it("sends no notification when the registration is refused", async () => {
    m.registerForEvent.mockResolvedValue({ status: "full", spotsLeft: 0 });
    await call(valid);
    expect(m.notify).not.toHaveBeenCalled();
  });

  it("registers, answers 201 with the spots left, and refreshes the pages that show them", async () => {
    const response = await call(valid);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ status: "registered", spotsLeft: 5 });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(m.registerForEvent).toHaveBeenCalledWith(ID, fields);
    expect(m.revalidatePath.mock.calls.map(([path]) => path)).toEqual([`/events/${ID}`, "/events", "/"]);
  });

  it("checks the visitor's IP for the rate limit and for Turnstile, and sends the token on", async () => {
    await call(valid);
    expect(m.checkRateLimit).toHaveBeenCalledWith("registration", "203.0.113.7");
    expect(m.verifyTurnstile).toHaveBeenCalledWith("token-123", "203.0.113.7");
  });

  it("does not pass the Turnstile token into the form data", async () => {
    await call(valid);
    expect(m.registerForEvent.mock.calls[0][1]).not.toHaveProperty("turnstileToken");
  });

  it("answers 404 for a malformed event ID before doing anything else", async () => {
    const response = await call(valid, {}, "not-a-uuid");
    expect(response.status).toBe(404);
    expect(m.checkRateLimit).not.toHaveBeenCalled();
    expect(m.registerForEvent).not.toHaveBeenCalled();
  });

  it("refuses a request from another site with 403", async () => {
    const response = await call(valid, { origin: "https://evil.example.com" });
    expect(response.status).toBe(403);
    expect(m.checkRateLimit).not.toHaveBeenCalled();
  });

  it.each([
    ["form data", "name=a", { "content-type": "application/x-www-form-urlencoded" }, 415],
    ["invalid JSON", "{nope", {}, 400],
    ["an oversized body", JSON.stringify({ name: "x".repeat(5000) }), {}, 413],
  ])("refuses %s before touching the database", async (_name, body, headers, status) => {
    const response = await call(body, headers);
    expect(response.status).toBe(status);
    expect(m.checkRateLimit).not.toHaveBeenCalled();
    expect(m.verifyTurnstile).not.toHaveBeenCalled();
  });

  it("returns 400 with a message per field, and does not use up a Turnstile token or a rate limit hit", async () => {
    const response = await call({ ...valid, name: "A", email: "nope" });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("invalid");
    expect(body.fieldErrors).toEqual({ name: "Name must be at least 2 characters.", email: "Enter an email like name@mail.com." });
    expect(m.verifyTurnstile).not.toHaveBeenCalled();
    expect(m.checkRateLimit).not.toHaveBeenCalled();
  });

  it.each([null, "text", 42, [valid]])("rejects a body that is not an object (%j) with 400", async (body) => {
    const response = await call(JSON.stringify(body));
    expect(response.status).toBe(400);
    expect(m.registerForEvent).not.toHaveBeenCalled();
  });

  it("rejects unknown fields, so a client cannot add values", async () => {
    const response = await call({ ...valid, role: "admin" });
    expect(response.status).toBe(400);
    expect(m.registerForEvent).not.toHaveBeenCalled();
  });

  it("answers 429 when the visitor is over the limit, before checking Turnstile", async () => {
    m.checkRateLimit.mockResolvedValue({ allowed: false });
    const response = await call(valid);
    expect(response.status).toBe(429);
    expect((await response.json()).error).toBe("rate_limited");
    expect(m.verifyTurnstile).not.toHaveBeenCalled();
  });

  it("fails closed with 503 when the rate limit cannot be checked", async () => {
    m.checkRateLimit.mockRejectedValue(new Error("db down"));
    const response = await call(valid);
    expect(response.status).toBe(503);
    expect(m.registerForEvent).not.toHaveBeenCalled();
  });

  it.each([undefined, "", 42])("answers 400 captcha_failed for a missing or bad token (%j)", async (token) => {
    m.verifyTurnstile.mockResolvedValue("failed");
    const response = await call({ ...fields, turnstileToken: token });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("captcha_failed");
    expect(m.registerForEvent).not.toHaveBeenCalled();
  });

  it("answers 503 and does not register when Turnstile is unavailable", async () => {
    m.verifyTurnstile.mockResolvedValue("unavailable");
    const response = await call(valid);
    expect(response.status).toBe(503);
    expect(m.registerForEvent).not.toHaveBeenCalled();
  });

  it.each([
    ["duplicate", 409, "You are already registered for this event."],
    ["full", 409, "Sorry, this event is full."],
    ["closed", 409, "Registration for this event has closed."],
    ["past", 409, "This event has already taken place."],
    ["not_found", 404, "We could not find that event."],
    ["external", 409, "This event takes registrations on the partner's site, not here."],
    ["cnic_required", 409, "This event now asks for your CNIC. Please reload the page and try again."],
  ])("maps the %s decision to %i with a plain message and refreshes nothing", async (status, code, message) => {
    m.registerForEvent.mockResolvedValue({ status, spotsLeft: 0 });
    const response = await call(valid);
    expect(response.status).toBe(code);
    expect(await response.json()).toMatchObject({ error: status, message });
    expect(m.revalidatePath).not.toHaveBeenCalled();
  });

  it("answers 500 with no details, and logs no personal data, when saving fails", async () => {
    m.registerForEvent.mockRejectedValue(new Error("secret db detail for asha@mail.com"));
    const response = await call(valid);
    expect(response.status).toBe(500);
    const text = JSON.stringify(await response.json());
    expect(text).not.toContain("secret");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(/secret|asha@mail\.com|token-123/);
  });
});
