import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  saveRows: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  find: vi.fn(),
  checkBanner: vi.fn(),
  storeBanner: vi.fn(),
  discardBanner: vi.fn(),
}));
vi.mock("@/server/repositories/content-admin-repository", () => ({
  saveSettingRows: m.saveRows,
  insertAchievement: m.insert,
  updateAchievementRow: m.update,
  deleteAchievementRow: m.remove,
  findAchievementById: m.find,
}));
vi.mock("./banner-service", async () => {
  const actual = await vi.importActual<typeof import("./banner-service")>("./banner-service");
  return { ownBannerPath: actual.ownBannerPath, checkBanner: m.checkBanner, storeBanner: m.storeBanner, discardBanner: m.discardBanner };
});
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
  const SUPABASE = "https://demo.supabase.co";
  const OLD = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34.png";
  const NEW = "8a61b8c1-9d4a-4e7b-8a61-5c0d2f9e7b34.webp";
  const own = (name: string) => `${SUPABASE}/storage/v1/object/public/achievement-images/${name}`;
  const fields = { label: "Events held", value: "12", sortOrder: "2" };
  const award = { kind: "award", label: "Best Community", details: "National cyber fest.", issuer: "NCSA", receivedOn: "2024-11-02" };
  const picture = () => new File([new Uint8Array([1])], "a.png", { type: "image/png" });
  const checked = { ok: true, bytes: new Uint8Array([1]), type: "image/webp" };
  const existingAward = { id: ID, kind: "award", imageUrl: own(OLD) };
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE);
    m.checkBanner.mockResolvedValue(checked);
    m.storeBanner.mockResolvedValue({ url: own(NEW), path: NEW });
  });
  afterEach(() => vi.unstubAllEnvs());
  it("adds a milestone without a picture and coerces the order", async () => {
    m.insert.mockResolvedValue({ id: "a1" });
    expect(await saveAchievement(null, fields)).toEqual({ status: "saved", achievement: { id: "a1" } });
    expect(m.insert).toHaveBeenCalledWith({ kind: "milestone", label: "Events held", value: "12", details: null, issuer: null, receivedOn: null, sortOrder: 2 }, null);
  });
  it("ignores a picture sent with a milestone", async () => {
    m.insert.mockResolvedValue({ id: "a1" });
    await saveAchievement(null, fields, { file: picture(), remove: false });
    expect(m.checkBanner).not.toHaveBeenCalled();
    expect(m.storeBanner).not.toHaveBeenCalled();
    expect(m.insert.mock.calls[0][1]).toBeNull();
  });
  it("stores the picture for an award under the achievement bucket, then saves its link", async () => {
    m.insert.mockResolvedValue({ id: "a1", imageUrl: own(NEW) });
    expect((await saveAchievement(null, award, { file: picture(), remove: false })).status).toBe("saved");
    expect(m.checkBanner).toHaveBeenCalledWith(expect.any(File), "picture");
    expect(m.storeBanner).toHaveBeenCalledWith(checked, "achievement-images");
    expect(m.insert.mock.calls[0][1]).toBe(own(NEW));
  });
  it.each(["shield", "award", "certificate"])("refuses a %s without a picture", async (kind) => {
    expect(await saveAchievement(null, { ...award, kind })).toEqual({ status: "invalid", fieldErrors: { image: "Add a picture of the shield, award or certificate." } });
    expect(m.insert).not.toHaveBeenCalled();
  });
  it("reports the missing picture together with other field errors", async () => {
    const outcome = await saveAchievement(null, { ...award, details: "" });
    expect(outcome).toMatchObject({ status: "invalid", fieldErrors: { details: expect.any(String), image: expect.any(String) } });
  });
  it("reports a bad picture file without storing anything", async () => {
    m.checkBanner.mockResolvedValue({ ok: false, message: "The picture must be a JPEG, PNG or WebP image." });
    expect(await saveAchievement(null, award, { file: picture(), remove: false })).toEqual({ status: "invalid", fieldErrors: { image: "The picture must be a JPEG, PNG or WebP image." } });
    expect(m.storeBanner).not.toHaveBeenCalled();
  });
  it("keeps an award's current picture when editing without a new file", async () => {
    m.find.mockResolvedValue(existingAward);
    m.update.mockResolvedValue({ id: ID, imageUrl: own(OLD) });
    expect((await saveAchievement(ID, award)).status).toBe("saved");
    expect(m.update.mock.calls[0][2]).toBe(own(OLD));
    expect(m.discardBanner).not.toHaveBeenCalled();
  });
  it("replaces the picture and deletes the old file after saving", async () => {
    m.find.mockResolvedValue(existingAward);
    m.update.mockResolvedValue({ id: ID, imageUrl: own(NEW) });
    await saveAchievement(ID, award, { file: picture(), remove: false });
    expect(m.discardBanner).toHaveBeenCalledWith(OLD, "achievement-images");
  });
  it("refuses removing an award's only picture", async () => {
    m.find.mockResolvedValue(existingAward);
    expect(await saveAchievement(ID, award, { file: null, remove: true })).toMatchObject({ status: "invalid", fieldErrors: { image: expect.any(String) } });
    expect(m.update).not.toHaveBeenCalled();
  });
  it("drops the picture when an award becomes a milestone", async () => {
    m.find.mockResolvedValue(existingAward);
    m.update.mockResolvedValue({ id: ID, imageUrl: null });
    await saveAchievement(ID, fields);
    expect(m.update.mock.calls[0][2]).toBeNull();
    expect(m.discardBanner).toHaveBeenCalledWith(OLD, "achievement-images");
  });
  it("removes a new file again when the save fails", async () => {
    m.insert.mockRejectedValue(new Error("db down"));
    await expect(saveAchievement(null, award, { file: picture(), remove: false })).rejects.toThrow("db down");
    expect(m.discardBanner).toHaveBeenCalledWith(NEW, "achievement-images");
  });
  it("rejects invalid fields without saving", async () => {
    expect(await saveAchievement(null, { ...fields, label: "x", sortOrder: "5000" })).toMatchObject({ status: "invalid", fieldErrors: { label: expect.any(String), sortOrder: expect.any(String) } });
    expect(m.insert).not.toHaveBeenCalled();
  });
  it("edits, and answers not_found for a bad or unknown ID", async () => {
    m.find.mockResolvedValue({ id: ID, kind: "milestone", imageUrl: null });
    m.update.mockResolvedValue({ id: ID });
    expect((await saveAchievement(ID, fields)).status).toBe("saved");
    expect(await saveAchievement("nope", fields)).toEqual({ status: "not_found" });
    m.update.mockResolvedValue(null);
    expect(await saveAchievement(ID, fields)).toEqual({ status: "not_found" });
    m.find.mockResolvedValue(null);
    expect(await saveAchievement(ID, fields)).toEqual({ status: "not_found" });
  });
});
describe("deleteAchievement", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("deletes the row and its picture, or reports not_found", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    m.find.mockResolvedValue({ id: ID, imageUrl: "https://demo.supabase.co/storage/v1/object/public/achievement-images/3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34.png" });
    m.remove.mockResolvedValue(true);
    expect(await deleteAchievement(ID)).toBe("deleted");
    expect(m.discardBanner).toHaveBeenCalledWith("3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34.png", "achievement-images");
    m.remove.mockResolvedValue(false);
    expect(await deleteAchievement(ID)).toBe("not_found");
    m.find.mockResolvedValue(null);
    expect(await deleteAchievement(ID)).toBe("not_found");
    expect(await deleteAchievement("nope")).toBe("not_found");
  });
});
