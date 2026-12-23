import { describe, expect, it } from "vitest";
import { registrationStatus, statusLabel } from "./event-status";

const NOW = new Date("2099-01-10T12:00:00Z");
const event = (patch = {}) => ({
  startsAt: "2099-01-20T12:00:00Z",
  registrationDeadline: "2099-01-18T12:00:00Z",
  capacity: 10,
  registeredCount: 4,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  ...patch,
});

describe("registrationStatus", () => {
  it("sends a collaborative event to the partner site, ignoring capacity, until the deadline", () => {
    const partner = event({ isCollaborative: true, capacity: null, registeredCount: 0 });
    expect(registrationStatus(partner, NOW)).toEqual({ state: "partner", spotsLeft: 0 });
    expect(statusLabel(registrationStatus(partner, NOW))).toBe("Register on partner site");
    expect(registrationStatus({ ...partner, registrationDeadline: "2099-01-09T12:00:00Z" }, NOW).state).toBe("closed");
    expect(registrationStatus({ ...partner, startsAt: "2099-01-09T12:00:00Z", registrationDeadline: "2099-01-08T12:00:00Z" }, NOW).state).toBe("past");
  });
  it("is open with the number of spots left", () => {
    expect(registrationStatus(event(), NOW)).toEqual({ state: "open", spotsLeft: 6 });
  });

  it("is full when every spot is taken", () => {
    expect(registrationStatus(event({ registeredCount: 10 }), NOW)).toEqual({ state: "full", spotsLeft: 0 });
  });

  it("never shows negative spots", () => {
    expect(registrationStatus(event({ registeredCount: 14 }), NOW).spotsLeft).toBe(0);
  });

  it("is closed once the deadline has passed, even if there are spots", () => {
    expect(registrationStatus(event({ registrationDeadline: "2099-01-09T12:00:00Z" }), NOW).state).toBe("closed");
  });

  it("closes exactly at the deadline", () => {
    expect(registrationStatus(event({ registrationDeadline: NOW.toISOString() }), NOW).state).toBe("closed");
  });

  it("is past once the event has started, whatever the deadline or spots", () => {
    const status = registrationStatus(event({ startsAt: "2099-01-05T12:00:00Z", registrationDeadline: "2099-01-04T12:00:00Z" }), NOW);
    expect(status.state).toBe("past");
  });

  it("checks past before closed before full", () => {
    const all = event({ startsAt: "2099-01-05T00:00:00Z", registrationDeadline: "2099-01-04T00:00:00Z", registeredCount: 10 });
    expect(registrationStatus(all, NOW).state).toBe("past");
    expect(registrationStatus({ ...all, startsAt: "2099-01-20T00:00:00Z" }, NOW).state).toBe("closed");
  });
});

describe("statusLabel", () => {
  it.each([
    [{ state: "open", spotsLeft: 6 }, "6 spots left"],
    [{ state: "open", spotsLeft: 1 }, "1 spot left"],
    [{ state: "full", spotsLeft: 0 }, "Full"],
    [{ state: "closed", spotsLeft: 3 }, "Registration closed"],
    [{ state: "past", spotsLeft: 3 }, "Past event"],
  ] as const)("labels %j as %s", (status, label) => {
    expect(statusLabel(status)).toBe(label);
  });
});
