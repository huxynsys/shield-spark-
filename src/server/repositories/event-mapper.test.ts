import { describe, expect, it } from "vitest";
import { EVENT_COLUMNS, toEventRecord, type EventRow } from "./event-mapper";

const row: EventRow = {
  id: "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34",
  title: "Intro to CTF",
  category: "ctf",
  description: "A beginner friendly CTF.",
  starts_at: "2099-01-01T15:30:00+05:30",
  platform: "Google Meet",
  speaker: "Dr. Asha Rao",
  banner_url: "https://cdn.example.com/ctf.webp",
  registration_deadline: "2098-12-30T10:00:00+00:00",
  capacity: 40,
  registered_count: 3,
  collect_cnic: false,
  is_collaborative: false,
  partner_name: null,
  registration_url: null,
  created_at: "2098-12-01T08:30:00.123456+00:00",
};

describe("toEventRecord", () => {
  it("renames columns to camelCase and turns every timestamp into a UTC ISO string", () => {
    expect(toEventRecord(row)).toEqual({
      id: row.id,
      title: "Intro to CTF",
      category: "ctf",
      description: "A beginner friendly CTF.",
      startsAt: "2099-01-01T10:00:00.000Z",
      platform: "Google Meet",
      speaker: "Dr. Asha Rao",
      bannerUrl: "https://cdn.example.com/ctf.webp",
      registrationDeadline: "2098-12-30T10:00:00.000Z",
      capacity: 40,
      registeredCount: 3,
      collectCnic: false,
      isCollaborative: false,
      partnerName: null,
      registrationUrl: null,
      createdAt: "2098-12-01T08:30:00.123Z",
    });
  });

  it("keeps missing speaker and banner as null", () => {
    const record = toEventRecord({ ...row, speaker: null, banner_url: null });
    expect(record.speaker).toBeNull();
    expect(record.bannerUrl).toBeNull();
  });

  it("does not expose the admin who created the event", () => {
    expect(Object.keys(toEventRecord(row))).not.toContain("createdBy");
    expect(EVENT_COLUMNS).not.toContain("created_by");
  });
});
