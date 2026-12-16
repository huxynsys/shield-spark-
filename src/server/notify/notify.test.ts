import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notify } from "./notify";
const note = { kind: "contact", data: { name: "Asha", email: "asha@mail.com", message: "Secret question text" } } as const;
describe("notify", () => {
  beforeEach(() => {
    vi.stubEnv("EMAIL_API_KEY", "re_test_key_123456");
    vi.stubEnv("NOTIFY_TO_EMAIL", "official@example.com");
    vi.stubEnv("NOTIFY_FROM_EMAIL", "");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  it("posts the email to Resend with the key in the Authorization header only", async () => {
    const send = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubEnv("NOTIFY_FROM_EMAIL", "ShieldSpark <hi@example.com>");
    await notify(note);
    const [url, init] = send.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer re_test_key_123456");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ from: "ShieldSpark <hi@example.com>", to: ["official@example.com"], subject: "ShieldSpark: new contact message" });
    expect(JSON.stringify(body)).not.toContain("re_test_key");
  });
  it("uses Resend's test sender when no sender is set", async () => {
    const send = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubEnv("NOTIFY_FROM_EMAIL", undefined as unknown as string);
    await notify(note);
    expect(JSON.parse(String(send.mock.calls[0][1]?.body)).from).toBe("ShieldSpark <onboarding@resend.dev>");
  });
  it("does not throw or log visitor data when the service refuses, fails or is not configured", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("asha@mail.com", { status: 403 }));
    await expect(notify(note)).resolves.toBeUndefined();
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("asha@mail.com offline"));
    await expect(notify(note)).resolves.toBeUndefined();
    vi.stubEnv("EMAIL_API_KEY", "");
    await expect(notify(note)).resolves.toBeUndefined();
    expect(vi.mocked(console.error)).toHaveBeenCalledTimes(3);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(/asha|Secret question|re_test_key/);
  });
});
