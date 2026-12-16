import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ guardPublicForm: vi.fn(), parseMessage: vi.fn(), saveMessage: vi.fn(), notify: vi.fn() }));
vi.mock("@/server/public-form", () => ({ guardPublicForm: m.guardPublicForm }));
vi.mock("@/server/services/message-service", () => ({ parseMessage: m.parseMessage, saveMessage: m.saveMessage }));

vi.mock("@/server/notify/notify", () => ({ notify: m.notify }));
import { submitMessage } from "./message-handler";

const request = new Request("https://shieldspark.org/api/contact", { method: "POST" });
const data = { name: "Asha", email: "asha@mail.com", message: "A question about events." };

describe.each(["contact", "collaboration"] as const)("submitMessage (%s)", (kind) => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.guardPublicForm.mockResolvedValue({ ok: true, data });
    m.saveMessage.mockResolvedValue(undefined);
    m.notify.mockResolvedValue(undefined);
  });

  it("saves the cleaned message and answers 201", async () => {
    const response = await submitMessage(request, kind);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ status: "sent" });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(m.saveMessage).toHaveBeenCalledWith(kind, data);
    expect(m.notify).toHaveBeenCalledWith({ kind, data });
  });

  it("uses this form's own rate limit policy and parser", async () => {
    await submitMessage(request, kind);
    const options = m.guardPublicForm.mock.calls[0][1];
    expect(options.policy).toBe(kind);
    options.parse({ a: 1 });
    expect(m.parseMessage).toHaveBeenCalledWith(kind, { a: 1 });
    expect(options.unavailable).toMatch(/temporarily unavailable/);
  });

  it("returns the refusal from the checks and saves nothing", async () => {
    const refusal = new Response("blocked", { status: 429 });
    m.guardPublicForm.mockResolvedValue({ ok: false, response: refusal });
    expect(await submitMessage(request, kind)).toBe(refusal);
    expect(m.saveMessage).not.toHaveBeenCalled();
    expect(m.notify).not.toHaveBeenCalled();
  });

  it("answers 500 with no details, and logs no personal data, when saving fails", async () => {
    m.saveMessage.mockRejectedValue(new Error("secret db detail for asha@mail.com"));
    const response = await submitMessage(request, kind);
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toMatch(/secret|asha/);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).toBe(`[["${kind}: could not save a message."]]`);
    expect(m.notify).not.toHaveBeenCalled();
  });
});
