import { describe, expect, it, vi } from "vitest";
import { createEventRequest, deleteEventRequest, updateEventRequest } from "./event-admin-client";
const reply = (body: unknown, status: number) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
describe("createEventRequest", () => {
  it("posts the FormData as is, with no JSON header so the browser sets the multipart boundary", async () => {
    const form = new FormData();
    form.set("title", "T");
    const send = reply({ status: "created" }, 201);
    expect(await createEventRequest(form, send)).toEqual({ kind: "saved" });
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
describe("updateEventRequest and deleteEventRequest", () => {
  it("PATCHes the form to the event's route", async () => {
    const form = new FormData();
    const send = reply({ status: "updated" }, 200);
    expect(await updateEventRequest("a/b", form, send)).toEqual({ kind: "saved" });
    expect(send.mock.calls[0][0]).toBe("/api/admin/events/a%2Fb");
    expect(send.mock.calls[0][1]).toMatchObject({ method: "PATCH", body: form });
  });
  it("DELETEs and returns null on success, or a message", async () => {
    const send = reply({ status: "deleted" }, 200);
    expect(await deleteEventRequest("e1", send)).toBeNull();
    expect(send.mock.calls[0]).toEqual(["/api/admin/events/e1", { method: "DELETE" }]);
    expect(await deleteEventRequest("e1", reply({ error: "not_found", message: "We could not find that event." }, 404))).toBe("We could not find that event.");
    expect(await deleteEventRequest("e1", reply("x", 500))).toMatch(/went wrong/);
    expect(await deleteEventRequest("e1", vi.fn<typeof fetch>(async () => Promise.reject(new Error("offline"))))).toMatch(/could not reach/);
  });
});
