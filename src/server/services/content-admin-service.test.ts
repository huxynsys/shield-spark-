import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ saveRows: vi.fn(), insert: vi.fn(), update: vi.fn(), remove: vi.fn() }));
vi.mock("@/server/repositories/content-admin-repository", () => ({ saveSettingRows: m.saveRows, insertAchievement: m.insert, updateAchievementRow: m.update, deleteAchievementRow: m.remove }));
vi.mock("@/server/repositories/content-repository", () => ({ findAchievements: vi.fn(), findSiteSettings: vi.fn() }));
import { deleteAchievement, saveAchievement, saveSettings } from "./content-admin-service";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
beforeEach(() => vi.resetAllMocks());
describe("saveSettings", () => {
  it("saves valid values, treating blanks as not set", async () => {
    expect(await saveSettings({ contactEmail: " Hi@Club.org ", linkedinUrl: "", instagramUrl: "https://instagram.com/club", whatsappUrl: "" })).toEqual({ status: "saved" });
    expect(m.saveRows).toHaveBeenCalledWith({ contactEmail: "hi@club.org", linkedinUrl: undefined, instagramUrl: "https://instagram.com/club", whatsappUrl: undefined });
  });
  it.each([
    ["linkedinUrl", "javascript:alert(1)"],
    ["linkedinUrl", "https://evil.example/in/x"],
    ["whatsappUrl", "http://wa.me/1"],
    ["contactEmail", "not-an-email"],
    ["instagramUrl", "data:text/html,x"],
  ])("rejects a bad %s (%s) and saves nothing", async (field, value) => {
    const result = await saveSettings({ [field]: value });
    expect(result).toMatchObject({ status: "invalid", fieldErrors: { [field]: expect.any(String) } });
    expect(m.saveRows).not.toHaveBeenCalled();
  });
  it("rejects unknown fields", async () => {
    expect((await saveSettings({ admin: "x" })).status).toBe("invalid");
  });
});
describe("saveAchievement", () => {
  const fields = { label: "Events held", value: "12", sortOrder: "2" };
  it("adds one and coerces the order", async () => {
    m.insert.mockResolvedValue({ id: "a1" });
    expect(await saveAchievement(null, fields)).toEqual({ status: "saved", achievement: { id: "a1" } });
    expect(m.insert).toHaveBeenCalledWith({ label: "Events held", value: "12", sortOrder: 2 });
  });
  it("rejects invalid fields without saving", async () => {
    expect(await saveAchievement(null, { ...fields, label: "x", sortOrder: "5000" })).toMatchObject({ status: "invalid", fieldErrors: { label: expect.any(String), sortOrder: expect.any(String) } });
    expect(m.insert).not.toHaveBeenCalled();
  });
  it("edits, and answers not_found for a bad or unknown ID", async () => {
    m.update.mockResolvedValue({ id: ID });
    expect((await saveAchievement(ID, fields)).status).toBe("saved");
    expect(await saveAchievement("nope", fields)).toEqual({ status: "not_found" });
    m.update.mockResolvedValue(null);
    expect(await saveAchievement(ID, fields)).toEqual({ status: "not_found" });
  });
});
describe("deleteAchievement", () => {
  it("deletes or reports not_found", async () => {
    m.remove.mockResolvedValue(true);
    expect(await deleteAchievement(ID)).toBe("deleted");
    m.remove.mockResolvedValue(false);
    expect(await deleteAchievement(ID)).toBe("not_found");
    expect(await deleteAchievement("nope")).toBe("not_found");
  });
});
