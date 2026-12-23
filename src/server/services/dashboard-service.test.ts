import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  countUpcomingEvents: vi.fn(),
  findUpcomingEvents: vi.fn(),
  findMessages: vi.fn(),
  countAllRegistrations: vi.fn(),
  findLatestRegistrations: vi.fn(),
  findAllTeamMembers: vi.fn(),
}));
vi.mock("@/server/repositories/event-admin-repository", () => ({ countUpcomingEvents: m.countUpcomingEvents }));
vi.mock("@/server/repositories/event-repository", () => ({ findUpcomingEvents: m.findUpcomingEvents }));
vi.mock("@/server/repositories/message-repository", () => ({ findMessages: m.findMessages }));
vi.mock("@/server/repositories/registration-repository", () => ({
  countAllRegistrations: m.countAllRegistrations,
  findLatestRegistrations: m.findLatestRegistrations,
}));
vi.mock("@/server/repositories/team-admin-repository", () => ({ findAllTeamMembers: m.findAllTeamMembers }));
import { getDashboardSummary } from "./dashboard-service";
const NOW = new Date("2099-01-01T00:00:00Z");
describe("getDashboardSummary", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.countUpcomingEvents.mockResolvedValue(2);
    m.countAllRegistrations.mockResolvedValue(30);
    m.findMessages.mockResolvedValue({ messages: [{ id: "m1" }], total: 7 });
    m.findAllTeamMembers.mockResolvedValue([{ id: "t1" }, { id: "t2" }]);
    m.findUpcomingEvents.mockResolvedValue([{ id: "e1" }]);
    m.findLatestRegistrations.mockResolvedValue([{ name: "Asha" }]);
  });
  it("combines the counts and short lists", async () => {
    expect(await getDashboardSummary(NOW)).toEqual({
      upcomingCount: 2,
      registrationCount: 30,
      unreadCount: 7,
      teamCount: 2,
      nextEvents: [{ id: "e1" }],
      latestRegistrations: [{ name: "Asha" }],
      unreadMessages: [{ id: "m1" }],
    });
  });
  it("asks for five of each list, unread messages only, from now on", async () => {
    await getDashboardSummary(NOW);
    expect(m.countUpcomingEvents).toHaveBeenCalledWith(NOW);
    expect(m.findMessages).toHaveBeenCalledWith(5, 0, true);
    expect(m.findUpcomingEvents).toHaveBeenCalledWith({ now: NOW, limit: 5 });
    expect(m.findLatestRegistrations).toHaveBeenCalledWith(5);
  });
  it("lets a database failure through", async () => {
    m.countAllRegistrations.mockRejectedValue(new Error("Could not count registrations."));
    await expect(getDashboardSummary(NOW)).rejects.toThrow("Could not count registrations.");
  });
});
