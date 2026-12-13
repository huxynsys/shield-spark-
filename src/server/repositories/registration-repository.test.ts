import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ rpc }) }));

import { registerForEvent } from "./registration-repository";

const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const params = { eventId: ID, name: "Asha Khan", email: "asha@mail.com" };

describe("registration repository", () => {
  beforeEach(() => vi.resetAllMocks());

  it("calls the database function with prefixed parameter names and maps the answer", async () => {
    rpc.mockResolvedValue({ data: { status: "registered", spots_left: 6 }, error: null });
    expect(await registerForEvent(params)).toEqual({ status: "registered", spotsLeft: 6 });
    expect(rpc).toHaveBeenCalledWith("register_for_event", { p_event_id: ID, p_name: "Asha Khan", p_email: "asha@mail.com" });
  });

  it.each(["registered", "duplicate", "full", "closed", "past", "not_found"])("passes the %s decision through", async (status) => {
    rpc.mockResolvedValue({ data: { status, spots_left: 0 }, error: null });
    expect((await registerForEvent(params)).status).toBe(status);
  });

  it.each([
    ["a database error", { data: null, error: { message: "secret detail", code: "42501" } }],
    ["an unknown status", { data: { status: "maybe", spots_left: 1 }, error: null }],
    ["a negative spot count", { data: { status: "registered", spots_left: -1 }, error: null }],
    ["a missing answer", { data: null, error: null }],
    ["text instead of an object", { data: "registered", error: null }],
  ])("throws a generic error for %s, without database details", async (_name, answer) => {
    rpc.mockResolvedValue(answer);
    const error = await registerForEvent(params).catch((e: Error) => e);
    expect((error as Error).message).toBe("Could not register.");
    expect((error as Error).message).not.toContain("secret");
  });
});
