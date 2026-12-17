import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ insert: vi.fn(), select: vi.fn(), single: vi.fn(), update: vi.fn(), remove: vi.fn(), list: vi.fn(), order: vi.fn(), limit: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ from: () => ({ insert: m.insert, select: m.list, update: m.update, delete: m.remove }) }) }));
import { deleteTeamMemberRow, findAllTeamMembers, findTeamMemberById, insertTeamMember, updateTeamMemberRow } from "./team-admin-repository";
const input = { name: "Asha Khan", role: "Founder", sortOrder: 2, published: false };
const row = { id: "t1", name: "Asha Khan", role: "Founder", skills: null, linkedin_url: null, photo_url: null, sort_order: 2, published: false };
beforeEach(() => {
  vi.resetAllMocks();
  const chain = { order: m.order, limit: m.limit, eq: m.eq, select: m.select, maybeSingle: m.maybeSingle };
  m.list.mockReturnValue(chain);
  m.order.mockReturnValue(chain);
  m.eq.mockReturnValue(chain);
  m.insert.mockReturnValue({ select: () => ({ single: m.single }) });
  m.update.mockReturnValue(chain);
  m.select.mockReturnValue(chain);
  m.remove.mockReturnValue(chain);
});
describe("team admin repository", () => {
  it("lists everyone, including unpublished, in display order", async () => {
    m.limit.mockResolvedValue({ data: [row], error: null });
    expect(await findAllTeamMembers()).toEqual([expect.objectContaining({ id: "t1", published: false, sortOrder: 2 })]);
    expect(m.order).toHaveBeenCalledWith("sort_order", { ascending: true });
  });
  it("finds one by ID or returns null", async () => {
    m.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await findTeamMemberById("x")).toBeNull();
  });
  it("maps fields to columns on insert and update", async () => {
    m.single.mockResolvedValue({ data: row, error: null });
    await insertTeamMember(input, "https://p");
    expect(m.insert).toHaveBeenCalledWith({ name: "Asha Khan", role: "Founder", skills: null, linkedin_url: null, photo_url: "https://p", sort_order: 2, published: false });
    m.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await updateTeamMemberRow("x", input, null)).toBeNull();
  });
  it("reports whether a delete removed a row", async () => {
    m.select.mockResolvedValueOnce({ data: [{ id: "t1" }], error: null });
    expect(await deleteTeamMemberRow("t1")).toBe(true);
    m.select.mockResolvedValueOnce({ data: [], error: null });
    expect(await deleteTeamMemberRow("t1")).toBe(false);
  });
  it("throws generic errors without database details", async () => {
    m.limit.mockResolvedValue({ data: null, error: { message: "secret" } });
    await expect(findAllTeamMembers()).rejects.toThrow("Could not load the team.");
    m.single.mockResolvedValue({ data: null, error: { message: "secret" } });
    await expect(insertTeamMember(input, null)).rejects.toThrow("Could not add the team member.");
  });
});
