import { describe, expect, it } from "vitest";
import { errorJson, json, readJsonBody } from "./http";

const post = (body: string, headers: Record<string, string> = { "content-type": "application/json" }) =>
  new Request("https://shieldspark.org/api/x", { method: "POST", headers, body });

describe("json and errorJson", () => {
  it("send JSON that is never cached", async () => {
    const response = json({ ok: true }, 201);
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });
  });

  it("errorJson has a code, a message and any extra fields", async () => {
    const response = errorJson(409, "full", "Sorry, this event is full.", { spotsLeft: 0 });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "full", message: "Sorry, this event is full.", spotsLeft: 0 });
  });
});

describe("readJsonBody", () => {
  it("reads a JSON body, including a charset in the content type", async () => {
    const result = await readJsonBody(post('{"a":1}', { "content-type": "Application/JSON; charset=utf-8" }));
    expect(result).toEqual({ ok: true, body: { a: 1 } });
  });

  it.each([
    ["no content type", {}],
    ["form data", { "content-type": "application/x-www-form-urlencoded" }],
    ["plain text", { "content-type": "text/plain" }],
  ])("refuses %s with 415", async (_name, headers) => {
    const result = await readJsonBody(post('{"a":1}', headers));
    expect(result.ok).toBe(false);
    expect(!result.ok && result.response.status).toBe(415);
  });

  it("refuses a body over 4 KB with 413, by declared size and by real size", async () => {
    const big = JSON.stringify({ name: "x".repeat(5000) });
    const declared = await readJsonBody(post(big, { "content-type": "application/json", "content-length": String(big.length) }));
    expect(!declared.ok && declared.response.status).toBe(413);
    const undeclared = await readJsonBody(post(big, { "content-type": "application/json", "content-length": "10" }));
    expect(!undeclared.ok && undeclared.response.status).toBe(413);
  });

  it("accepts a larger body when the caller raises the cap", async () => {
    const big = JSON.stringify({ name: "x".repeat(5000) });
    expect((await readJsonBody(post(big, { "content-type": "application/json" }), 8192)).ok).toBe(true);
  });
  it("refuses invalid JSON with 400 and a plain message", async () => {
    const result = await readJsonBody(post("{not json"));
    expect(!result.ok && result.response.status).toBe(400);
    expect(!result.ok && (await result.response.json()).message).toMatch(/could not read/);
  });
});
