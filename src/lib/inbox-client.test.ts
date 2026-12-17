import { describe, expect, it, vi } from "vitest";
import { setReadRequest } from "./inbox-client";
const reply = (body: unknown, status: number) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
describe("setReadRequest", () => {
  it("PATCHes the read state as JSON and returns null on success", async () => {
    const send = reply({ status: "updated" }, 200);
    expect(await setReadRequest("m/1", true, send)).toBeNull();
    expect(send.mock.calls[0][0]).toBe("/api/admin/messages/m%2F1");
    expect(send.mock.calls[0][1]).toMatchObject({ method: "PATCH", body: JSON.stringify({ read: true }) });
  });
  it("returns the server message, a generic one, or a network one", async () => {
    expect(await setReadRequest("m1", true, reply({ message: "Please sign in." }, 401))).toBe("Please sign in.");
    expect(await setReadRequest("m1", true, reply("x", 500))).toMatch(/went wrong/);
    expect(await setReadRequest("m1", true, vi.fn<typeof fetch>(async () => Promise.reject(new Error("off"))))).toMatch(/could not reach/);
  });
});
