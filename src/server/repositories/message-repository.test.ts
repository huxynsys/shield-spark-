import { beforeEach, describe, expect, it, vi } from "vitest";

const { from, insert } = vi.hoisted(() => ({ from: vi.fn(), insert: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ from }) }));

import { insertMessage } from "./message-repository";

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
