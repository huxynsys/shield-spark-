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

  it("create the core tables", () => {
    expect(tables).toEqual(expect.arrayContaining(["events", "registrations", "messages"]));
  });

  it.each(tables)("turn on Row Level Security for %s", (table) => {
    expect(sql).toMatch(new RegExp(`alter table public\\.${table} enable row level security`));
  });

  it("only allow public reads, and only on events", () => {
    const policies = [...sql.matchAll(/create policy "[^"]+" on public\.(\w+)\s+for (\w+) to ([\w, ]+) using/g)];
    for (const [, , command] of policies) expect(command).toBe("select");
    const publicRead = policies.filter(([, , , roles]) => /anon/.test(roles)).map(([, table]) => table);
    expect(publicRead).toEqual(["events"]);
  });

  it("revoke every privilege on registrations and messages from the public roles", () => {
    expect(sql).toMatch(/revoke all on public\.registrations from anon, authenticated/);
    expect(sql).toMatch(/revoke all on public\.messages from anon, authenticated/);
  });

  it("keep one registration per email per event, with lowercase emails", () => {
    expect(sql).toMatch(/unique \(event_id, email\)/);
    expect(sql).toMatch(/email = lower\(email\)/);
  });
});
