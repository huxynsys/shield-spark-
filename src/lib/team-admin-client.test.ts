import { describe, expect, it, vi } from "vitest";
import { createTeamMemberRequest, deleteTeamMemberRequest, updateTeamMemberRequest } from "./team-admin-client";
const reply = (status: number, body: unknown) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
describe("team admin client", () => {
  it("posts a new member and reports saved", async () => {
    const send = reply(201, { status: "created" });
    expect(await createTeamMemberRequest(new FormData(), send)).toEqual({ kind: "saved" });
    expect(send).toHaveBeenCalledWith("/api/admin/team", expect.objectContaining({ method: "POST" }));
  });
  it("patches an existing member and returns field errors", async () => {
    const send = reply(400, { error: "invalid", fieldErrors: { name: "Too short." } });
    expect(await updateTeamMemberRequest("t 1", new FormData(), send)).toEqual({ kind: "invalid", fieldErrors: { name: "Too short." } });
    expect(send.mock.calls[0][0]).toBe("/api/admin/team/t%201");
  });
  it("deletes: null on success, a message on failure, a network message offline", async () => {
    expect(await deleteTeamMemberRequest("t1", reply(200, {}))).toBeNull();
    expect(await deleteTeamMemberRequest("t1", reply(401, { message: "Please sign in." }))).toBe("Please sign in.");
    expect(await deleteTeamMemberRequest("t1", vi.fn().mockRejectedValue(new Error("x")))).toMatch(/could not reach/);
  });
});
