import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpc, from } = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ rpc, from }) }));

import { countAllRegistrations, findLatestRegistrations, findRegistrations, registerForEvent } from "./registration-repository";

const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const fields = { name: "Asha Khan", email: "asha@mail.com", linkedinUrl: "https://linkedin.com/in/asha", participantType: "student", organisation: "FAST" } as const;
const params = { eventId: ID, ...fields };
const rpcArgs = { p_event_id: ID, p_name: "Asha Khan", p_email: "asha@mail.com", p_linkedin_url: "https://linkedin.com/in/asha", p_participant_type: "student", p_organisation: "FAST" };

describe("registration repository", () => {
  beforeEach(() => vi.resetAllMocks());

  it("calls the database function with prefixed parameter names and maps the answer", async () => {
    rpc.mockResolvedValue({ data: { status: "registered", spots_left: 6 }, error: null });
    expect(await registerForEvent(params)).toEqual({ status: "registered", spotsLeft: 6 });
    expect(rpc).toHaveBeenCalledWith("register_for_event", { ...rpcArgs, p_cnic: null });
  });
  it("sends the CNIC when one is given", async () => {
    rpc.mockResolvedValue({ data: { status: "registered", spots_left: 6 }, error: null });
    await registerForEvent({ ...params, cnic: "35202-1234567-1" });
    expect(rpc).toHaveBeenCalledWith("register_for_event", { ...rpcArgs, p_cnic: "35202-1234567-1" });
  });

  it.each(["registered", "duplicate", "full", "closed", "past", "not_found", "cnic_required"])("passes the %s decision through", async (status) => {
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
describe("findRegistrations", () => {
  const chain = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), range: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    from.mockReturnValue(chain);
    chain.select.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain);
    chain.order.mockReturnValue(chain);
  });
  const row = { name: "Asha", email: "a@mail.com", linkedin_url: null, participant_type: null, organisation: null, cnic: null, created_at: "2024-01-01T10:00:00+00:00" };
  it("reads one event's page, oldest first, without ids, and returns the total", async () => {
    chain.range.mockResolvedValue({ data: [row], count: 31, error: null });
    const result = await findRegistrations(ID, 25, 25);
    expect(from).toHaveBeenCalledWith("registrations");
    expect(chain.select).toHaveBeenCalledWith("name,email,linkedin_url,participant_type,organisation,cnic,created_at", { count: "exact" });
    expect(chain.eq).toHaveBeenCalledWith("event_id", ID);
    expect(chain.order).toHaveBeenCalledWith("created_at", { ascending: true });
    expect(chain.range).toHaveBeenCalledWith(25, 49);
    expect(result).toEqual({
      registrations: [{ name: "Asha", email: "a@mail.com", linkedinUrl: null, participantType: null, organisation: null, cnic: null, createdAt: "2024-01-01T10:00:00.000Z" }],
      total: 31,
    });
  });
  it("maps the newer registration details", async () => {
    const full = { ...row, linkedin_url: "https://linkedin.com/in/asha", participant_type: "professional", organisation: "Acme", cnic: "35202-1234567-1" };
    chain.range.mockResolvedValue({ data: [full], count: 1, error: null });
    const [record] = (await findRegistrations(ID, 25, 0)).registrations;
    expect(record).toMatchObject({ linkedinUrl: "https://linkedin.com/in/asha", participantType: "professional", organisation: "Acme", cnic: "35202-1234567-1" });
  });
  it("throws a generic error when loading fails", async () => {
    chain.range.mockResolvedValue({ data: null, count: null, error: { message: "secret detail" } });
    await expect(findRegistrations(ID, 25, 0)).rejects.toThrow("Could not load registrations.");
  });
});
describe("countAllRegistrations and findLatestRegistrations", () => {
  const chain = { select: vi.fn(), order: vi.fn(), limit: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    from.mockReturnValue(chain);
    chain.order.mockReturnValue(chain);
  });
  it("counts every registration without reading rows", async () => {
    chain.select.mockResolvedValue({ count: 12, error: null });
    expect(await countAllRegistrations()).toBe(12);
    expect(chain.select).toHaveBeenCalledWith("id", { count: "exact", head: true });
  });
  it("reads the newest registrations with their event title and no contact details", async () => {
    chain.select.mockReturnValue(chain);
    chain.limit.mockResolvedValue({ data: [{ name: "Asha", created_at: "2024-01-01T10:00:00+00:00", event: { id: "e1", title: "Intro" } }], error: null });
    expect(await findLatestRegistrations(5)).toEqual([{ name: "Asha", eventId: "e1", eventTitle: "Intro", createdAt: "2024-01-01T10:00:00.000Z" }]);
    expect(chain.select).toHaveBeenCalledWith("name,created_at,event:events(id,title)");
    expect(chain.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(chain.limit).toHaveBeenCalledWith(5);
  });
  it("throws generic errors when the database fails", async () => {
    chain.select.mockResolvedValue({ count: null, error: { message: "secret" } });
    await expect(countAllRegistrations()).rejects.toThrow("Could not count registrations.");
    chain.select.mockReturnValue(chain);
    chain.limit.mockResolvedValue({ data: null, error: { message: "secret" } });
    await expect(findLatestRegistrations(5)).rejects.toThrow("Could not load registrations.");
  });
});
