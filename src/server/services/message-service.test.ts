import { beforeEach, describe, expect, it, vi } from "vitest";

const { insertMessage } = vi.hoisted(() => ({ insertMessage: vi.fn() }));
vi.mock("@/server/repositories/message-repository", () => ({ insertMessage }));

import { parseMessage, saveMessage } from "./message-service";

describe("parseMessage", () => {
  it("returns cleaned data for a valid contact message", () => {
    expect(parseMessage("contact", { name: " Asha ", email: "ASHA@mail.com", message: "A question about events." })).toEqual({
      ok: true,
      data: { name: "Asha", email: "asha@mail.com", message: "A question about events." },
    });
  });

  it("needs an organisation for a collaboration, and refuses one on the contact form", () => {
    const input = { name: "Ben Roy", email: "ben@club.org", message: "Let us co-host a CTF." };
    expect(parseMessage("collaboration", input)).toEqual({ ok: false, fieldErrors: { organisation: expect.any(String) } });
    expect(parseMessage("collaboration", { ...input, organisation: "Campus Club" }).ok).toBe(true);
    expect(parseMessage("contact", { ...input, organisation: "Campus Club" })).toEqual({
      ok: false,
      fieldErrors: { form: expect.any(String) },
    });
  });

  it("returns a message per field", () => {
    expect(parseMessage("contact", { name: "A", email: "nope", message: "short" })).toEqual({
      ok: false,
      fieldErrors: {
        name: "Name must be at least 2 characters.",
        email: "Enter an email like name@mail.com.",
        message: "Message must be at least 10 characters.",
      },
    });
  });

  it.each([undefined, null, "text", 42, []])("treats a body that is not an object (%j) as a form error", (body) => {
    const result = parseMessage("contact", body);
    expect(result.ok).toBe(false);
  });
});

describe("saveMessage", () => {
  beforeEach(() => vi.resetAllMocks());

  it("passes the kind and the data to the repository", async () => {
    const data = { name: "Asha", email: "asha@mail.com", message: "A question about events." };
    await saveMessage("contact", data);
    expect(insertMessage).toHaveBeenCalledWith("contact", data);
  });

  it("lets a database failure through", async () => {
    insertMessage.mockRejectedValue(new Error("Could not save the message."));
    await expect(saveMessage("contact", { name: "A", email: "a@b.co", message: "x" })).rejects.toThrow("Could not save the message.");
  });
});
