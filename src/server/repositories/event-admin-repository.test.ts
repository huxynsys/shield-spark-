import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ insert: vi.fn(), select: vi.fn(), single: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ from: () => ({ insert: m.insert }) }) }));
import { insertEvent } from "./event-admin-repository";
const input = {
  title: "Intro to CTF",
  category: "ctf" as const,
  description: "Guided beginner challenges.",
  startsAt: "2099-01-01T10:00:00Z",
  platform: "Google Meet",
  registrationDeadline: "2098-12-30T10:00:00Z",
  capacity: 40,
};
const row = { id: "i", title: "Intro to CTF", category: "ctf", description: "d", starts_at: "2099-01-01T10:00:00Z", platform: "p", speaker: null, banner_url: null, registration_deadline: "2098-12-30T10:00:00Z", capacity: 40, registered_count: 0, created_at: "2024-01-01T00:00:00Z" };
describe("insertEvent", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.insert.mockReturnValue({ select: m.select });
    m.select.mockReturnValue({ single: m.single });
  });
  it("maps fields to columns, records the admin, and returns the public record", async () => {
    m.single.mockResolvedValue({ data: row, error: null });
    const event = await insertEvent(input, "https://b/x.png", "admin-1");
    expect(m.insert).toHaveBeenCalledWith(expect.objectContaining({ starts_at: input.startsAt, banner_url: "https://b/x.png", speaker: null, created_by: "admin-1" }));
    expect(event).toMatchObject({ id: "i", capacity: 40, registeredCount: 0 });
  });
  it("throws a generic error when the database refuses", async () => {
    m.single.mockResolvedValue({ data: null, error: { message: "secret detail" } });
    await expect(insertEvent(input, null, "a")).rejects.toThrow("Could not create the event.");
  });
});
