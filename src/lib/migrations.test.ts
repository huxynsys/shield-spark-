import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Static checks on the SQL text. Real behaviour is verified against a Supabase project (see README).
const DIR = "supabase/migrations";
const files = readdirSync(DIR).filter((name) => name.endsWith(".sql")).sort();
const sql = files.map((name) => readFileSync(`${DIR}/${name}`, "utf8")).join("\n");

const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map((match) => match[1]);

describe("supabase migrations", () => {
  it("are numbered in order", () => {
    expect(files[0]).toBe("0001_init.sql");
    files.forEach((name) => expect(name).toMatch(/^\d{4}_[a-z0-9_]+\.sql$/));
  });

  it("create the core and content tables", () => {
    expect(tables).toEqual(
      expect.arrayContaining(["events", "registrations", "messages", "team_members", "achievements", "site_settings"]),
    );
  });

  it.each(tables)("turn on Row Level Security for %s", (table) => {
    expect(sql).toMatch(new RegExp(`alter table public\\.${table} enable row level security`));
  });

  it("only allow public reads, and only on public tables", () => {
    const policies = [...sql.matchAll(/create policy "[^"]+" on public\.(\w+)\s+for (\w+) to ([\w, ]+) using/g)];
    for (const [, , command] of policies) expect(command).toBe("select");
    const publicRead = policies.filter(([, , , roles]) => /anon/.test(roles)).map(([, table]) => table);
    expect(publicRead.sort()).toEqual(["achievements", "events", "site_settings", "team_members"]);
  });

  it("hide unpublished team members and give registrations and messages no policy at all", () => {
    expect(sql).toMatch(/on public\.team_members\s+for select to anon, authenticated using \(published\)/);
    expect(sql).not.toMatch(/create policy "[^"]+" on public\.(registrations|messages)/);
  });

  it("revoke writes from the public roles on every public table", () => {
    for (const table of ["events", "team_members", "achievements", "site_settings"]) {
      expect(sql).toMatch(new RegExp(`revoke insert, update, delete on public\\.${table} from anon, authenticated`));
    }
  });

  it("allow only known setting keys and https links", () => {
    expect(sql).toMatch(/key in \('contact_email', 'linkedin_url', 'instagram_url', 'whatsapp_url'\)/);
    expect(sql).toMatch(/key = 'contact_email' or value ~ '\^https:\/\/'/);
  });

  it("revoke every privilege on registrations and messages from the public roles", () => {
    expect(sql).toMatch(/revoke all on public\.registrations from anon, authenticated/);
    expect(sql).toMatch(/revoke all on public\.messages from anon, authenticated/);
  });

  it("keep one registration per email per event, with lowercase emails", () => {
    expect(sql).toMatch(/unique \(event_id, email\)/);
    expect(sql).toMatch(/email = lower\(email\)/);
  });

  it("grant the server role every table and the public roles read access to public tables only", () => {
    const grants = [...sql.matchAll(/grant (select|all) on public\.(\w+) to ([\w, ]+);/g)];
    const server = grants.filter(([, , , roles]) => roles.trim() === "service_role").map(([, , table]) => table);
    expect(server.sort()).toEqual([...tables].sort());
    const publicGrants = grants.filter(([, , , roles]) => /anon|authenticated/.test(roles));
    for (const [, privilege] of publicGrants) expect(privilege).toBe("select");
    expect(publicGrants.map(([, , table]) => table).sort()).toEqual(["achievements", "events", "site_settings", "team_members"]);
  });

  it("make register_for_event lock the event, check duplicates before capacity, and allow only the server role", () => {
    expect(sql).toMatch(/create or replace function public\.register_for_event/);
    expect(sql).toMatch(/from public\.events where id = p_event_id for update/);
    expect(sql.indexOf("'duplicate'")).toBeLessThan(sql.indexOf("'full'"));
    expect(sql).toMatch(/revoke all on function public\.register_for_event\(uuid, text, text\) from public, anon, authenticated/);
    expect(sql).toMatch(/grant execute on function public\.register_for_event\(uuid, text, text\) to service_role/);
    expect(sql).not.toMatch(/security definer/i);
  });
  it("replace register_for_event with the seven-argument version that enforces the CNIC rule, server role only", () => {
    const latest = readFileSync(`${DIR}/0009_registration_details.sql`, "utf8");
    expect(latest).toMatch(/drop function if exists public\.register_for_event\(uuid, text, text\);/);
    expect(latest).toMatch(/from public\.events where id = p_event_id for update/);
    expect(latest).toMatch(/if v_event\.collect_cnic and p_cnic is null then/);
    expect(latest).toMatch(/case when v_event\.collect_cnic then p_cnic end/);
    expect(latest.indexOf("'duplicate'")).toBeLessThan(latest.indexOf("'full'"));
    const args = "uuid, text, text, text, text, text, text";
    expect(latest).toContain(`revoke all on function public.register_for_event(${args}) from public, anon, authenticated;`);
    expect(latest).toContain(`grant execute on function public.register_for_event(${args}) to service_role;`);
  });
  it("let collaborative events skip capacity and refuse registration on this site", () => {
    const latest = readFileSync(`${DIR}/0010_collaborative_events.sql`, "utf8");
    expect(latest).toMatch(/alter column capacity drop not null/);
    expect(latest).toMatch(/registration_url ~ '\^https:\/\/'/);
    expect(latest).toMatch(/not is_collaborative and partner_name is null and registration_url is null and capacity is not null/);
    expect(latest.indexOf("'external'")).toBeLessThan(latest.indexOf("'past'"));
    expect(latest).toContain("grant execute on function public.register_for_event(uuid, text, text, text, text, text, text) to service_role;");
  });
  it("give achievements a kind, details and a picture, required for shields, awards and certificates", () => {
    const latest = readFileSync(`${DIR}/0011_achievement_details.sql`, "utf8");
    expect(latest).toMatch(/kind in \('milestone', 'shield', 'award', 'certificate'\)/);
    expect(latest).toMatch(/kind <> 'milestone' and details is not null and image_url is not null/);
    expect(latest).toMatch(/image_url ~ '\^https:\/\/'/);
    expect(latest).toMatch(/'achievement-images', 'achievement-images', true, 716800, array\['image\/jpeg', 'image\/png', 'image\/webp'\]/);
  });
  it("raise both image buckets to 700 KB", () => {
    expect(sql).toMatch(/update storage\.buckets set file_size_limit = 716800 where id in \('event-banners', 'team-photos'\)/);
  });

  it("keep the rate limit table and function server-only", () => {
    expect(sql).toMatch(/revoke all on public\.rate_limits from anon, authenticated/);
    expect(sql).toMatch(/revoke all on function public\.rate_limit_hit\(text, integer, integer\) from public, anon, authenticated/);
    expect(sql).toMatch(/grant execute on function public\.rate_limit_hit\(text, integer, integer\) to service_role/);
  });
  it("create a public banner bucket limited to three image types, with no browser write policy on storage", () => {
    expect(sql).toMatch(/'event-banners', 'event-banners', true, 512000, array\['image\/jpeg', 'image\/png', 'image\/webp'\]/);
    expect(sql).not.toMatch(/on storage\.objects/);
  });
});
