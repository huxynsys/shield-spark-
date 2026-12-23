import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ findEventById: vi.fn(), findRegistrations: vi.fn() }));
vi.mock("@/server/repositories/event-repository", () => ({ findEventById: m.findEventById }));
vi.mock("@/server/repositories/registration-repository", () => ({ findRegistrations: m.findRegistrations }));
import { exportRegistrationsCsv, listRegistrations } from "./registration-admin-service";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const reg = (name: string, email = "a@mail.com", more = {}) => ({
  name,
  email,
  linkedinUrl: null,
  participantType: null,
  organisation: null,
  cnic: null,
  createdAt: "2024-01-01T10:00:00.000Z",
  ...more,
});
describe("listRegistrations", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.findEventById.mockResolvedValue({ id: ID, title: "Intro" });
    m.findRegistrations.mockResolvedValue({ registrations: [reg("Asha")], total: 60 });
  });
  it("reads 25 per page and reports the page count", async () => {
    const result = await listRegistrations(ID, "2");
    expect(m.findRegistrations).toHaveBeenCalledWith(ID, 25, 25);
    expect(result).toMatchObject({ page: 2, pageCount: 3, total: 60 });
  });
  it.each([undefined, "0", "-2", "x", "99999999"])("treats %j as page 1", async (input) => {
    expect((await listRegistrations(ID, input))?.page).toBe(1);
  });
  it("returns null for a malformed or unknown event without reading registrations", async () => {
    expect(await listRegistrations("nope", "1")).toBeNull();
    m.findEventById.mockResolvedValue(null);
    expect(await listRegistrations(ID, "1")).toBeNull();
    expect(m.findRegistrations).not.toHaveBeenCalled();
  });
});
describe("exportRegistrationsCsv", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.findEventById.mockResolvedValue({ id: ID, title: "Intro" });
  });
  it("writes a header and one safe row per registration", async () => {
    const full = { linkedinUrl: "https://linkedin.com/in/asha", participantType: "student", organisation: "FAST", cnic: "35202-1234567-1" };
    m.findRegistrations.mockResolvedValue({ registrations: [reg("Asha, K.", "a@mail.com", full), reg("=cmd()", "e@mail.com")], total: 2 });
    const file = await exportRegistrationsCsv(ID);
    expect(file?.filename).toBe(`registrations-${ID}.csv`);
    expect(file?.csv).toBe(
      "\uFEFFName,Email,LinkedIn,Student or professional,University or organization,CNIC,Registered at (UTC)\r\n" +
        '"Asha, K.",a@mail.com,https://linkedin.com/in/asha,Student,FAST,35202-1234567-1,2024-01-01T10:00:00.000Z\r\n' +
        "'=cmd(),e@mail.com,,,,,2024-01-01T10:00:00.000Z\r\n",
    );
  });
  it("reads every chunk until the total is reached", async () => {
    m.findRegistrations
      .mockResolvedValueOnce({ registrations: Array.from({ length: 1000 }, (_, i) => reg(`n${i}`)), total: 1500 })
      .mockResolvedValueOnce({ registrations: Array.from({ length: 500 }, (_, i) => reg(`m${i}`)), total: 1500 });
    const file = await exportRegistrationsCsv(ID);
    expect(m.findRegistrations).toHaveBeenCalledTimes(2);
    expect(m.findRegistrations).toHaveBeenLastCalledWith(ID, 1000, 1000);
    expect(file?.csv.split("\r\n")).toHaveLength(1502);
  });
  it("stops on an empty chunk, and returns null for an unknown event", async () => {
    m.findRegistrations.mockResolvedValue({ registrations: [], total: 0 });
    expect((await exportRegistrationsCsv(ID))?.csv).toBe("\uFEFFName,Email,LinkedIn,Student or professional,University or organization,CNIC,Registered at (UTC)\r\n");
    m.findEventById.mockResolvedValue(null);
    expect(await exportRegistrationsCsv(ID)).toBeNull();
  });
});
