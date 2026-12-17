import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ find: vi.fn(), insert: vi.fn(), update: vi.fn(), remove: vi.fn(), findAll: vi.fn(), store: vi.fn(), removeObject: vi.fn() }));
vi.mock("@/server/repositories/team-admin-repository", () => ({
  findTeamMemberById: m.find, insertTeamMember: m.insert, updateTeamMemberRow: m.update, deleteTeamMemberRow: m.remove, findAllTeamMembers: m.findAll,
}));
vi.mock("@/server/repositories/banner-repository", () => ({ storeBannerObject: m.store, removeBannerObject: m.removeObject }));
import { deleteTeamMember, saveTeamMember } from "./team-admin-service";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const SUPA = "https://demo.supabase.co";
const OLD = "11111111-1111-4111-8111-111111111111.png";
const oldUrl = `${SUPA}/storage/v1/object/public/team-photos/${OLD}`;
const fields = { name: "Asha Khan", role: "Founder", sortOrder: 1, published: true };
const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])], "p.png", { type: "image/png" });
const none = { file: null, remove: false };
describe("team admin service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPA);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.insert.mockResolvedValue({ id: "t1", photoUrl: null });
    m.store.mockImplementation(async (path: string, _b: unknown, _t: unknown, bucket: string) => ({ url: `${SUPA}/storage/v1/object/public/${bucket}/${path}`, path }));
  });
  it("adds a member without a photo", async () => {
    expect(await saveTeamMember(null, fields, none)).toMatchObject({ status: "saved" });
    expect(m.insert).toHaveBeenCalledWith(expect.objectContaining({ name: "Asha Khan" }), null);
  });
  it("stores a photo in the team bucket under a random name", async () => {
    await saveTeamMember(null, fields, { file: png(), remove: false });
    expect(m.store.mock.calls[0][3]).toBe("team-photos");
    expect(m.insert.mock.calls[0][1]).toMatch(/team-photos\/[0-9a-f-]{36}\.png$/);
  });
  it("reports every problem together and stores nothing", async () => {
    const bad = new File([new Uint8Array([1, 2])], "a.png");
    const result = await saveTeamMember(null, { ...fields, name: "x" }, { file: bad, remove: false });
    expect(result).toMatchObject({ status: "invalid", fieldErrors: { name: expect.any(String), photo: expect.stringContaining("photo") } });
    expect(m.store).not.toHaveBeenCalled();
    expect(m.insert).not.toHaveBeenCalled();
  });
  it("rejects a non-LinkedIn link and unknown fields", async () => {
    expect((await saveTeamMember(null, { ...fields, linkedinUrl: "https://evil.example/x" }, none)).status).toBe("invalid");
    expect((await saveTeamMember(null, { ...fields, id: "x" }, none)).status).toBe("invalid");
  });
  it("removes the new photo when the save fails, and rethrows", async () => {
    m.insert.mockRejectedValue(new Error("db"));
    await expect(saveTeamMember(null, fields, { file: png(), remove: false })).rejects.toThrow("db");
    expect(m.removeObject).toHaveBeenCalledWith(expect.stringMatching(/\.png$/), "team-photos");
  });
  it("answers not_found for a bad or unknown ID", async () => {
    expect(await saveTeamMember("nope", fields, none)).toEqual({ status: "not_found" });
    m.find.mockResolvedValue(null);
    expect(await saveTeamMember(ID, fields, none)).toEqual({ status: "not_found" });
    expect(m.update).not.toHaveBeenCalled();
  });
  it("keeps the current photo on edit", async () => {
    m.find.mockResolvedValue({ id: ID, photoUrl: oldUrl });
    m.update.mockResolvedValue({ id: ID, photoUrl: oldUrl });
    await saveTeamMember(ID, fields, none);
    expect(m.update).toHaveBeenCalledWith(ID, expect.anything(), oldUrl);
    expect(m.removeObject).not.toHaveBeenCalled();
  });
  it("replaces a photo and deletes the old file only after saving", async () => {
    m.find.mockResolvedValue({ id: ID, photoUrl: oldUrl });
    m.update.mockResolvedValue({ id: ID, photoUrl: "https://new" });
    await saveTeamMember(ID, fields, { file: png(), remove: false });
    expect(m.removeObject).toHaveBeenCalledWith(OLD, "team-photos");
  });
  it("clears the photo on request", async () => {
    m.find.mockResolvedValue({ id: ID, photoUrl: oldUrl });
    m.update.mockResolvedValue({ id: ID, photoUrl: null });
    await saveTeamMember(ID, fields, { file: null, remove: true });
    expect(m.update).toHaveBeenCalledWith(ID, expect.anything(), null);
    expect(m.removeObject).toHaveBeenCalledWith(OLD, "team-photos");
  });
  it("never removes a photo from another site", async () => {
    m.find.mockResolvedValue({ id: ID, photoUrl: "https://other.example/a.png" });
    m.update.mockResolvedValue({ id: ID, photoUrl: null });
    await saveTeamMember(ID, fields, { file: null, remove: true });
    expect(m.removeObject).not.toHaveBeenCalled();
  });
  it("deletes a member and their photo", async () => {
    m.find.mockResolvedValue({ id: ID, photoUrl: oldUrl });
    m.remove.mockResolvedValue(true);
    expect(await deleteTeamMember(ID)).toBe("deleted");
    expect(m.removeObject).toHaveBeenCalledWith(OLD, "team-photos");
  });
  it("answers not_found when deleting a bad or unknown ID", async () => {
    expect(await deleteTeamMember("nope")).toBe("not_found");
    m.find.mockResolvedValue(null);
    expect(await deleteTeamMember(ID)).toBe("not_found");
  });
});
