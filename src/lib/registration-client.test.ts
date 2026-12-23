import { describe, expect, it, vi } from "vitest";
import { submitRegistration } from "./registration-client";

const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const payload = {
  name: "Asha Khan",
  email: "asha@mail.com",
  linkedinUrl: "https://linkedin.com/in/asha",
  participantType: "student",
  organisation: "FAST",
  turnstileToken: "token-1",
};
const reply = (body: unknown, status: number) =>
  vi.fn<typeof fetch>(async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status }));

describe("submitRegistration", () => {
  it("posts JSON to the event's registration route", async () => {
    const send = reply({ status: "registered", spotsLeft: 3 }, 201);
    await submitRegistration(ID, payload, send);
    expect(send).toHaveBeenCalledWith(`/api/events/${ID}/registrations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  });

  it("encodes the event id so it cannot change the path", async () => {
    const send = reply({}, 404);
    await submitRegistration("a/../b", payload, send);
    expect(send.mock.calls[0][0]).toBe("/api/events/a%2F..%2Fb/registrations");
  });

  it("returns registered with the spots left", async () => {
    expect(await submitRegistration(ID, payload, reply({ status: "registered", spotsLeft: 3 }, 201))).toEqual({
      kind: "registered",
      spotsLeft: 3,
    });
  });

  it("returns field errors for invalid input, keeping only text values", async () => {
    const body = { error: "invalid", message: "Please fix the highlighted fields.", fieldErrors: { name: "Name must be at least 2 characters.", email: 5 } };
    expect(await submitRegistration(ID, payload, reply(body, 400))).toEqual({
      kind: "invalid",
      fieldErrors: { name: "Name must be at least 2 characters." },
    });
  });

  it.each([
    ["duplicate", 409, { error: "duplicate", message: "You are already registered for this event." }],
    ["a rate limit", 429, { error: "rate_limited", message: "Too many attempts. Please wait a few minutes and try again." }],
    ["a failed security check", 400, { error: "captcha_failed", message: "We could not confirm you are human. Please try the check again." }],
  ])("returns the server's plain message for %s", async (_name, status, body) => {
    expect(await submitRegistration(ID, payload, reply(body, status))).toEqual({ kind: "failed", message: body.message });
  });

  it("cuts a very long message so a strange answer cannot flood the page", async () => {
    const result = await submitRegistration(ID, payload, reply({ error: "x", message: "a".repeat(500) }, 500));
    expect(result.kind === "failed" && result.message.length).toBe(200);
  });

  it.each([
    ["an answer that is not JSON", "<html>oops</html>", 502],
    ["an empty answer", "", 500],
    ["an invalid answer with no usable fields", { error: "invalid", fieldErrors: {} }, 400],
    ["201 without the registered marker", { ok: true }, 201],
  ])("shows a generic message for %s", async (_name, body, status) => {
    const result = await submitRegistration(ID, payload, reply(body, status));
    expect(result).toEqual({ kind: "failed", message: "Something went wrong. Please try again." });
  });

  it("says the server could not be reached when the network fails", async () => {
    const result = await submitRegistration(ID, payload, vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    expect(result).toEqual({ kind: "failed", message: "We could not reach the server. Check your connection and try again." });
  });
});
