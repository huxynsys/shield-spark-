import { describe, expect, it } from "vitest";
import { toEventRecord, type StoredEvent } from "./event-mapper";

const ts = (iso: string) => ({ toDate: () => new Date(iso) });

describe("toEventRecord", () => {
  it("adds the ID and turns timestamps into ISO strings", () => {
    const stored: StoredEvent = {
      title: "Intro to CTF",
      type: "ctf",
      startsAt: ts("2099-01-01T10:00:00.000Z"),
      location: "Lab 3",
      description: "A beginner friendly CTF.",
      capacity: 40,
      registeredCount: 3,
      createdAt: ts("2098-12-01T08:30:00.000Z"),
      createdBy: "admin-uid",
    };

    expect(toEventRecord("abc123", stored)).toEqual({
      id: "abc123",
      title: "Intro to CTF",
      type: "ctf",
      startsAt: "2099-01-01T10:00:00.000Z",
      location: "Lab 3",
      description: "A beginner friendly CTF.",
      capacity: 40,
      registeredCount: 3,
      createdAt: "2098-12-01T08:30:00.000Z",
      createdBy: "admin-uid",
    });
  });
});
