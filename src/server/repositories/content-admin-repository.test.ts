import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ upsert: vi.fn(), del: vi.fn(), inFn: vi.fn(), insert: vi.fn(), update: vi.fn(), select: vi.fn(), single: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ from: () => ({ upsert: m.upsert, delete: m.del, insert: m.insert, update: m.update }) }) }));
import { deleteAchievementRow, insertAchievement, saveSettingRows, updateAchievementRow } from "./content-admin-repository";
const row = { id: "a1", label: "Events held", value: "12", sort_order: 1 };
beforeEach(() => {
  vi.resetAllMocks();
  const chain = { select: m.select, eq: m.eq, maybeSingle: m.maybeSingle, in: m.inFn };
  m.upsert.mockResolvedValue({ error: null });
  m.del.mockReturnValue(chain);
  m.inFn.mockResolvedValue({ error: null });
  m.insert.mockReturnValue({ select: () => ({ single: m.single }) });
  m.update.mockReturnValue(chain);
  m.eq.mockReturnValue(chain);
  m.select.mockReturnValue(chain);
});
describe("saveSettingRows", () => {
  it("upserts given settings and deletes blank ones", async () => {
    await saveSettingRows({ contactEmail: "hi@club.org", linkedinUrl: undefined, instagramUrl: undefined, whatsappUrl: undefined });
    expect(m.upsert).toHaveBeenCalledWith([expect.objectContaining({ key: "contact_email", value: "hi@club.org" })], { onConflict: "key" });
    expect(m.inFn).toHaveBeenCalledWith("key", ["linkedin_url", "instagram_url", "whatsapp_url"]);
  });
  it("skips the upsert when everything is blank, and the delete when nothing is", async () => {
    await saveSettingRows({});
    expect(m.upsert).not.toHaveBeenCalled();
    await saveSettingRows({ contactEmail: "a@b.co", linkedinUrl: "https://linkedin.com/x", instagramUrl: "https://instagram.com/x", whatsappUrl: "https://wa.me/1" });
    expect(m.inFn).toHaveBeenCalledTimes(1);
  });
  it("throws a generic error", async () => {
    m.upsert.mockResolvedValue({ error: { message: "secret" } });
    await expect(saveSettingRows({ contactEmail: "a@b.co" })).rejects.toThrow("Could not save the settings.");
  });
});
describe("achievements", () => {
  it("inserts with column names", async () => {
    m.single.mockResolvedValue({ data: row, error: null });
    expect(await insertAchievement({ label: "Events held", value: "12", sortOrder: 1 })).toMatchObject({ id: "a1", sortOrder: 1 });
    expect(m.insert).toHaveBeenCalledWith({ label: "Events held", value: "12", sort_order: 1 });
  });
  it("returns null or false for an unknown ID", async () => {
    m.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await updateAchievementRow("x", { label: "ab", value: "1", sortOrder: 0 })).toBeNull();
    m.select.mockResolvedValueOnce({ data: [], error: null });
    expect(await deleteAchievementRow("x")).toBe(false);
    m.select.mockResolvedValueOnce({ data: [{ id: "x" }], error: null });
    expect(await deleteAchievementRow("x")).toBe(true);
  });
  it("throws a generic error", async () => {
    m.single.mockResolvedValue({ data: null, error: { message: "secret" } });
    await expect(insertAchievement({ label: "ab", value: "1", sortOrder: 0 })).rejects.toThrow("Could not add the achievement.");
  });
});
