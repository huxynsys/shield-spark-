import "server-only";
import { countUpcomingEvents } from "@/server/repositories/event-admin-repository";
import { findUpcomingEvents } from "@/server/repositories/event-repository";
import { findMessages } from "@/server/repositories/message-repository";
import { countAllRegistrations, findLatestRegistrations } from "@/server/repositories/registration-repository";
import { findAllTeamMembers } from "@/server/repositories/team-admin-repository";
import type { EventRecord } from "@/types/event";
import type { InboxMessage } from "@/types/message";
import type { RecentRegistration } from "@/types/registration";

export const DASHBOARD_LIST_SIZE = 5;

export type DashboardSummary = {
  upcomingCount: number;
  registrationCount: number;
  unreadCount: number;
  teamCount: number;
  nextEvents: EventRecord[];
  latestRegistrations: RecentRegistration[];
  unreadMessages: InboxMessage[];
};

/** Everything the admin home shows, read in parallel. The caller checks the admin first. */
export async function getDashboardSummary(now: Date = new Date()): Promise<DashboardSummary> {
  const [upcomingCount, registrationCount, unread, team, nextEvents, latestRegistrations] = await Promise.all([
    countUpcomingEvents(now),
    countAllRegistrations(),
    findMessages(DASHBOARD_LIST_SIZE, 0, true),
    findAllTeamMembers(),
    findUpcomingEvents({ now, limit: DASHBOARD_LIST_SIZE }),
    findLatestRegistrations(DASHBOARD_LIST_SIZE),
  ]);
  return {
    upcomingCount,
    registrationCount,
    unreadCount: unread.total,
    teamCount: team.length,
    nextEvents,
    latestRegistrations,
    unreadMessages: unread.messages,
  };
}
