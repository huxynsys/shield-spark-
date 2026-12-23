import { beforeEach, describe, expect, it, vi } from "vitest";

type Call = [string, ...unknown[]];
const calls: Call[] = [];
let result: { data: unknown; error: unknown } = { data: [], error: null };

const { client } = vi.hoisted(() => ({ client: {} as Record<string, unknown> }));
const record = (name: string, terminal = false) =>
  (...args: unknown[]) => {
    calls.push([name, ...args]);
    return terminal ? Promise.resolve(result) : client;
  };
client.from = record("from");
client.select = record("select");
client.eq = record("eq");
client.order = record("order");
client.limit = record("limit", true);

vi.mock("@/server/supabase/public", () => ({ getSupabasePublic: () => client }));

import { findAchievements, findPublishedTeamMembers, findSiteSettings } from "./content-repository";

const names = () => calls.map(([name]) => name);

describe("content repository", () => {
  beforeEach(() => {
    calls.length = 0;
    result = { data: [], error: null };
  });

  it("reads published team members in the admin's order, with a limit", async () => {
    result = {
      data: [{ id: "t1", name: "Asha", role: "Founder", skills: null, linkedin_url: null, photo_url: null, sort_order: 0 }],
      error: null,
    };
    const members = await findPublishedTeamMembers();

    expect(calls[0]).toEqual(["from", "team_members"]);
    expect(calls).toContainEqual(["eq", "published", true]);
    expect(calls.filter(([n]) => n === "order")).toEqual([
      ["order", "sort_order", { ascending: true }],
      ["order", "name", { ascending: true }],
    ]);
    expect(calls.at(-1)).toEqual(["limit", 100]);
    expect(members).toEqual([expect.objectContaining({ id: "t1", name: "Asha", sortOrder: 0 })]);
  });

  it("reads achievements in order, with a limit", async () => {
    result = { data: [{ id: "a1", kind: "milestone", label: "Webinars", value: "12", details: null, issuer: null, received_on: null, image_url: null, sort_order: 1 }], error: null };
    expect(await findAchievements()).toEqual([
      { id: "a1", kind: "milestone", label: "Webinars", value: "12", details: null, issuer: null, receivedOn: null, imageUrl: null, sortOrder: 1 },
    ]);
    expect(calls[0]).toEqual(["from", "achievements"]);
    expect(calls.at(-1)).toEqual(["limit", 50]);
  });

  it("reads site settings with a limit and builds the settings object", async () => {
    result = { data: [{ key: "contact_email", value: "hello@shieldspark.org" }], error: null };
    expect(await findSiteSettings()).toMatchObject({ contactEmail: "hello@shieldspark.org", linkedinUrl: null });
    expect(calls[0]).toEqual(["from", "site_settings"]);
    expect(calls.at(-1)).toEqual(["limit", 20]);
  });

  it("only reads: no insert, update, delete or upsert is ever called", async () => {
    await findPublishedTeamMembers();
    await findAchievements();
    await findSiteSettings();
    expect(names().some((name) => ["insert", "update", "delete", "upsert"].includes(name))).toBe(false);
  });

  it.each([
    ["team members", findPublishedTeamMembers],
    ["achievements", findAchievements],
    ["site settings", findSiteSettings],
  ])("throws a generic error without database details when %s fail to load", async (_name, load) => {
    result = { data: null, error: { message: "relation public.x secret detail" } };
    const error = await load().catch((e: Error) => e);
    expect((error as Error).message).toBe("Could not load site content.");
    expect((error as Error).message).not.toContain("secret");
  });
});
