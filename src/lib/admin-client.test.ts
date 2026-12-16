import { describe, expect, it, vi } from "vitest";
import { signIn, signOut } from "./admin-client";
const payload = { email: "a@mail.com", password: "pw", turnstileToken: "t" };
const reply = (body: unknown, status: number) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
describe("admin client", () => {
  it("signs in on a 200 answer, posting to the session route", async () => {
    const send = reply({ status: "signed_in" }, 200);
    expect(await signIn(payload, send)).toEqual({ kind: "signed_in" });
    expect(send.mock.calls[0][0]).toBe("/api/admin/session");
  });
  it("returns the server message for wrong credentials", async () => {
    expect(await signIn(payload, reply({ error: "invalid_credentials", message: "Email or password is incorrect." }, 401))).toEqual({
      kind: "failed",
      message: "Email or password is incorrect.",
    });
  });
  it("signOut is true when the server answers ok and false otherwise", async () => {
    expect(await signOut(reply({}, 200))).toBe(true);
    expect(await signOut(reply({}, 403))).toBe(false);
    expect(await signOut(vi.fn<typeof fetch>(async () => Promise.reject(new Error("offline"))))).toBe(false);
  });
});
