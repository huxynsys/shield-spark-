import { describe, expect, it, vi } from "vitest";
import { createEventRequest } from "./event-admin-client";
const reply = (body: unknown, status: number) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
describe("createEventRequest", () => {
  it("posts the FormData as is, with no JSON header so the browser sets the multipart boundary", async () => {
    const form = new FormData();
    form.set("title", "T");
    const send = reply({ status: "created" }, 201);
    expect(await createEventRequest(form, send)).toEqual({ kind: "created" });
    const [url, init] = send.mock.calls[0];
    expect(url).toBe("/api/admin/events");
    expect(init?.body).toBe(form);
    expect(init?.headers).toBeUndefined();
  });
  it("returns field errors and failures", async () => {
    expect(await createEventRequest(new FormData(), reply({ error: "invalid", fieldErrors: { banner: "Too big." } }, 400))).toEqual({ kind: "invalid", fieldErrors: { banner: "Too big." } });
    expect(await createEventRequest(new FormData(), reply({ error: "unauthorized", message: "Please sign in." }, 401))).toEqual({ kind: "failed", message: "Please sign in." });
  });
});
