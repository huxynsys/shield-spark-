import { describe, expect, it, vi } from "vitest";
import { sendMessage } from "./message-client";
const payload = { name: "Asha Khan", email: "asha@mail.com", message: "Hello there, friends", turnstileToken: "t" };
const reply = (body: unknown, status: number) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
describe("sendMessage", () => {
  it("posts to the route for each kind", async () => {
    const send = reply({ status: "sent" }, 201);
    await sendMessage("contact", payload, send);
    await sendMessage("collaboration", payload, send);
    expect(send.mock.calls.map((c) => c[0])).toEqual(["/api/contact", "/api/collaborations"]);
  });
  it("returns sent on 201", async () => {
    expect(await sendMessage("contact", payload, reply({ status: "sent" }, 201))).toEqual({ kind: "sent" });
  });
  it("returns field errors on invalid", async () => {
    const send = reply({ error: "invalid", fieldErrors: { email: "Enter a valid email." } }, 400);
    expect(await sendMessage("contact", payload, send)).toEqual({ kind: "invalid", fieldErrors: { email: "Enter a valid email." } });
  });
  it("returns the server message, or a network message, on failure", async () => {
    expect(await sendMessage("contact", payload, reply({ error: "rate_limited", message: "Slow down." }, 429))).toEqual({ kind: "failed", message: "Slow down." });
    const down = vi.fn<typeof fetch>(async () => {
      throw new Error("offline");
    });
    expect((await sendMessage("contact", payload, down)).kind).toBe("failed");
  });
});
