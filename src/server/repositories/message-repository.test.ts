import { beforeEach, describe, expect, it, vi } from "vitest";

const { from, insert } = vi.hoisted(() => ({ from: vi.fn(), insert: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ from }) }));

import { countUnreadMessages, findMessages, insertMessage, setMessageRead } from "./message-repository";

describe("message repository", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    from.mockReturnValue({ insert });
    insert.mockResolvedValue({ error: null });
  });

  it("inserts into the messages table, mapping the message field to the body column", async () => {
    await insertMessage("contact", { name: "Asha Khan", email: "asha@mail.com", message: "Hello, I have a question." });
    expect(from).toHaveBeenCalledWith("messages");
    expect(insert).toHaveBeenCalledWith({
      kind: "contact",
      name: "Asha Khan",
      email: "asha@mail.com",
      organisation: null,
      body: "Hello, I have a question.",
    });
  });

  it("stores the organisation of a collaboration inquiry", async () => {
    await insertMessage("collaboration", { name: "Ben Roy", email: "ben@club.org", message: "Let us co-host a CTF.", organisation: "Campus Club" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ kind: "collaboration", organisation: "Campus Club" }));
  });

  it("throws a generic error without database details or personal data", async () => {
    insert.mockResolvedValue({ error: { message: "secret detail for asha@mail.com" } });
    const error = await insertMessage("contact", { name: "Asha Khan", email: "asha@mail.com", message: "Hello, I have a question." }).catch((e: Error) => e);
    expect((error as Error).message).toBe("Could not save the message.");
    expect((error as Error).message).not.toMatch(/secret|asha@mail\.com/);
  });
});
describe("inbox queries", () => {
  const row = { id: "m1", kind: "contact", name: "Asha", email: "a@mail.com", organisation: null, body: "Hello there friends", created_at: "2024-01-01T10:00:00+00:00", read_at: null };
  const chain = { select: vi.fn(), is: vi.fn(), order: vi.fn(), range: vi.fn(), update: vi.fn(), eq: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    from.mockReturnValue(chain);
    chain.select.mockReturnValue(chain);
    chain.is.mockReturnValue(chain);
    chain.order.mockReturnValue(chain);
    chain.update.mockReturnValue(chain);
  });
  it("reads a page newest first and maps body to message", async () => {
    chain.range.mockResolvedValue({ data: [row], count: 21, error: null });
    const result = await findMessages(20, 20, false);
    expect(chain.range).toHaveBeenCalledWith(20, 39);
    expect(chain.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(chain.is).not.toHaveBeenCalled();
    expect(result.total).toBe(21);
    expect(result.messages[0]).toMatchObject({ id: "m1", message: "Hello there friends", readAt: null, createdAt: "2024-01-01T10:00:00.000Z" });
  });
  it("filters to unread messages", async () => {
    chain.range.mockResolvedValue({ data: [], count: 0, error: null });
    await findMessages(20, 0, true);
    expect(chain.is).toHaveBeenCalledWith("read_at", null);
  });
  it("throws a generic error when loading fails", async () => {
    chain.range.mockResolvedValue({ data: null, count: null, error: { message: "secret" } });
    await expect(findMessages(20, 0, false)).rejects.toThrow("Could not load messages.");
  });
  it("counts unread messages", async () => {
    chain.is.mockResolvedValue({ count: 4, error: null });
    expect(await countUnreadMessages()).toBe(4);
    expect(chain.select).toHaveBeenCalledWith("id", { count: "exact", head: true });
    chain.is.mockResolvedValue({ count: null, error: { message: "x" } });
    await expect(countUnreadMessages()).rejects.toThrow("Could not count messages.");
  });
  it("marks read with a timestamp and unread with null, and says whether a row matched", async () => {
    const select = vi.fn().mockResolvedValue({ data: [{ id: "m1" }], error: null });
    chain.eq.mockReturnValue({ select });
    expect(await setMessageRead("m1", true)).toBe(true);
    expect(chain.update.mock.calls[0][0].read_at).toEqual(expect.stringMatching(/^\d{4}-/));
    await setMessageRead("m1", false);
    expect(chain.update.mock.calls[1][0]).toEqual({ read_at: null });
    select.mockResolvedValue({ data: [], error: null });
    expect(await setMessageRead("m1", true)).toBe(false);
    select.mockResolvedValue({ data: null, error: { message: "secret" } });
    await expect(setMessageRead("m1", true)).rejects.toThrow("Could not update the message.");
  });
});
