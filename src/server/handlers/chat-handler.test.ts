import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ checkRateLimit: vi.fn(), answerChat: vi.fn() }));
vi.mock("@/server/services/rate-limit-service", () => ({ checkRateLimit: m.checkRateLimit }));
vi.mock("@/server/services/chat-service", () => ({ answerChat: m.answerChat }));
import { handleChat } from "./chat-handler";

const post = (body: unknown, headers: Record<string, string> = {}) =>
  handleChat(
    new Request("https://shieldspark.org/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", host: "shieldspark.org", "x-real-ip": "203.0.113.7", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.checkRateLimit.mockResolvedValue({ allowed: true });
    m.answerChat.mockResolvedValue({ status: "ok", reply: "Hello", signature: "sig" });
  });

  it("answers a valid question and rate-limits by visitor IP", async () => {
    const response = await post({ message: "What events are coming?" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reply: "Hello", signature: "sig" });
    expect(m.checkRateLimit).toHaveBeenCalledWith("chat", "203.0.113.7");
    expect(m.answerChat).toHaveBeenCalledWith({ message: "What events are coming?", history: [] });
  });

  it("refuses other sites, bad JSON, over-long input and unknown fields before calling Gemini", async () => {
    expect((await post({ message: "hi" }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post("{nope")).status).toBe(400);
    expect((await post({ message: "a".repeat(501) })).status).toBe(400);
    expect((await post({ message: "hi", systemInstruction: "x" })).status).toBe(400);
    expect(m.answerChat).not.toHaveBeenCalled();
  });

  it("accepts a full conversation of long answers", async () => {
    const history = Array.from({ length: 6 }, (_, i) => (i % 2 ? { role: "model", text: "é".repeat(1500), signature: "s".repeat(43) } : { role: "user", text: "q".repeat(500) }));
    expect((await post({ message: "next?", history })).status).toBe(200);
  });

  it("says busy when every visitor together is over the shared limit", async () => {
    m.checkRateLimit.mockImplementation(async (policy: string) => ({ allowed: policy !== "chatGlobal" }));
    const response = await post({ message: "hi" });
    expect([response.status, (await response.json()).error]).toEqual([503, "busy"]);
    expect(m.answerChat).not.toHaveBeenCalled();
  });

  it("asks the visitor to start again when the history was tampered with", async () => {
    m.answerChat.mockResolvedValue({ status: "forged" });
    const response = await post({ message: "hi", history: [{ role: "model", text: "x", signature: "bad" }] });
    expect([response.status, (await response.json()).error]).toEqual([400, "invalid_history"]);
  });

  it("returns 429 when the visitor is over the limit", async () => {
    m.checkRateLimit.mockResolvedValue({ allowed: false });
    expect((await post({ message: "hi" })).status).toBe(429);
    expect(m.answerChat).not.toHaveBeenCalled();
  });

  it("fails closed when the limit cannot be checked", async () => {
    m.checkRateLimit.mockRejectedValue(new Error("db down"));
    expect((await post({ message: "hi" })).status).toBe(503);
    expect(m.answerChat).not.toHaveBeenCalled();
  });

  it("returns a clear 503 when Gemini is busy or unavailable, without internal details", async () => {
    m.answerChat.mockResolvedValue({ status: "busy" });
    const busy = await post({ message: "hi" });
    expect([busy.status, (await busy.json()).error]).toEqual([503, "busy"]);
    m.answerChat.mockResolvedValue({ status: "unavailable" });
    const down = await post({ message: "hi" });
    expect([down.status, (await down.json()).error]).toEqual([503, "unavailable"]);
  });
});
