import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ findMessages: vi.fn(), countUnreadMessages: vi.fn(), setMessageRead: vi.fn() }));
vi.mock("@/server/repositories/message-repository", () => m);
import { listInbox, markMessage, readStateSchema } from "./inbox-service";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
describe("listInbox", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.findMessages.mockResolvedValue({ messages: [], total: 45 });
    m.countUnreadMessages.mockResolvedValue(7);
  });
  it("reads 20 per page, reports the page count and the unread total", async () => {
    expect(await listInbox("2", undefined)).toEqual({ messages: [], page: 2, pageCount: 3, unread: 7, unreadOnly: false });
    expect(m.findMessages).toHaveBeenCalledWith(20, 20, false);
  });
  it("filters only for the exact value 'unread'", async () => {
    await listInbox(undefined, "unread");
    expect(m.findMessages).toHaveBeenLastCalledWith(20, 0, true);
    await listInbox(undefined, "UNREAD; drop table");
    expect(m.findMessages).toHaveBeenLastCalledWith(20, 0, false);
  });
  it.each([undefined, "", "0", "-1", "1.5", "abc", "99999999"])("treats %j as page 1", async (input) => {
    expect((await listInbox(input, undefined)).page).toBe(1);
  });
});
describe("markMessage", () => {
  beforeEach(() => vi.resetAllMocks());
  it("updates a known message", async () => {
    m.setMessageRead.mockResolvedValue(true);
    expect(await markMessage(ID, true)).toBe("updated");
    expect(m.setMessageRead).toHaveBeenCalledWith(ID, true);
  });
  it("returns not_found for a malformed ID without a database call, and for an unknown one", async () => {
    expect(await markMessage("nope", true)).toBe("not_found");
    expect(m.setMessageRead).not.toHaveBeenCalled();
    m.setMessageRead.mockResolvedValue(false);
    expect(await markMessage(ID, false)).toBe("not_found");
  });
  it("accepts only a boolean read field", () => {
    expect(readStateSchema.safeParse({ read: true }).success).toBe(true);
    for (const bad of [{}, { read: "true" }, { read: true, extra: 1 }, null]) expect(readStateSchema.safeParse(bad).success).toBe(false);
  });
});
