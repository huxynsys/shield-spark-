import { describe, expect, it, vi } from "vitest";
import { askChat } from "./chat-client";

const send = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("askChat", () => {
  it("returns the reply and sends only the last 6 turns", async () => {
    const fetcher = send({ reply: "Hi", signature: "sig" });
    const history = Array.from({ length: 9 }, (_, i) => ({ role: "user" as const, text: `t${i}` }));
    expect(await askChat("q", history, fetcher)).toEqual({ kind: "reply", text: "Hi", signature: "sig" });
    const body = JSON.parse((vi.mocked(fetcher).mock.calls[0][1] as RequestInit).body as string);
    expect(body.history.map((t: { text: string }) => t.text)).toEqual(["t3", "t4", "t5", "t6", "t7", "t8"]);
  });
  it("passes the server's message on failure", async () => {
    expect(await askChat("q", [], send({ error: "busy", message: "The assistant is busy." }, 503))).toEqual({ kind: "failed", message: "The assistant is busy." });
  });
  it("fails clearly on a bad 200 body, a validation error and a network error", async () => {
    expect((await askChat("q", [], send({ nope: 1 }))).kind).toBe("failed");
    expect((await askChat("q", [], send({ reply: "unsigned" }))).kind).toBe("failed");
    expect((await askChat("q", [], send({ error: "invalid", message: "x" }, 400))).kind).toBe("failed");
    const down = vi.fn(async () => Promise.reject(new Error("x"))) as unknown as typeof fetch;
    expect(await askChat("q", [], down)).toMatchObject({ kind: "failed", message: expect.stringContaining("could not reach") });
  });
});
