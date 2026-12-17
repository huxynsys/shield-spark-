import { describe, expect, it, vi } from "vitest";
import { createAchievementRequest, deleteAchievementRequest, saveSettingsRequest, updateAchievementRequest } from "./content-admin-client";
const reply = (status: number, body: unknown) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
describe("content admin client", () => {
  it("sends settings as JSON with PATCH", async () => {
    const send = reply(200, {});
    expect(await saveSettingsRequest({ contactEmail: "a@b.co" }, send)).toEqual({ kind: "saved" });
    expect(send).toHaveBeenCalledWith("/api/admin/settings", expect.objectContaining({ method: "PATCH", body: '{"contactEmail":"a@b.co"}' }));
  });
  it("creates and updates achievements and passes field errors on", async () => {
    expect(await createAchievementRequest({}, reply(201, {}))).toEqual({ kind: "saved" });
    const send = reply(400, { error: "invalid", fieldErrors: { label: "Short." } });
    expect(await updateAchievementRequest("a 1", {}, send)).toEqual({ kind: "invalid", fieldErrors: { label: "Short." } });
    expect(send.mock.calls[0][0]).toBe("/api/admin/achievements/a%201");
  });
  it("deletes: null on success, a message otherwise", async () => {
    expect(await deleteAchievementRequest("a1", reply(200, {}))).toBeNull();
    expect(await deleteAchievementRequest("a1", reply(404, { message: "Gone." }))).toBe("Gone.");
  });
});
