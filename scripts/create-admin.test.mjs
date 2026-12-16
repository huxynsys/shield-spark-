import { describe, expect, it, vi } from "vitest";
import { runCreateAdmin } from "./create-admin.mjs";
const KEY = "service-role-key-TOP-SECRET-0123456789";
const PASSWORD = "correct horse battery";
const ENV = { NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co", SUPABASE_SERVICE_ROLE_KEY: KEY, ADMIN_EMAIL: "Admin@Mail.com", ADMIN_PASSWORD: PASSWORD };
function run(args, env = ENV, error = null) {
  const lines = [];
  const createUser = vi.fn(async () => ({ error }));
  const makeClient = vi.fn(() => ({ auth: { admin: { createUser } } }));
  return runCreateAdmin({ args, env, log: (l) => lines.push(l), makeClient }).then((code) => ({ code, out: lines.join("\n"), createUser, makeClient }));
}
describe("runCreateAdmin", () => {
  it("dry run prints the plan and does not connect", async () => {
    const r = await run([]);
    expect(r.code).toBe(0);
    expect(r.out).toContain("admin@mail.com");
    expect(r.out).toContain("Dry run only");
    expect(r.makeClient).not.toHaveBeenCalled();
  });
  it("creates a confirmed user with the admin role in app_metadata", async () => {
    const r = await run(["--confirm"]);
    expect(r.code).toBe(0);
    expect(r.createUser).toHaveBeenCalledWith({ email: "admin@mail.com", password: PASSWORD, email_confirm: true, app_metadata: { role: "admin" } });
  });
  it("rejects unknown options, missing variables, a bad email and a short password", async () => {
    expect((await run(["--force"])).code).toBe(1);
    expect((await run([], { ...ENV, ADMIN_PASSWORD: "" })).out).toContain("ADMIN_PASSWORD");
    expect((await run([], { ...ENV, ADMIN_EMAIL: "nope" })).code).toBe(1);
    expect((await run([], { ...ENV, ADMIN_PASSWORD: "short" })).out).toContain("at least 12");
  });
  it("reports a Supabase error and never prints the password or the key", async () => {
    const r = await run(["--confirm"], ENV, { message: "User already registered" });
    expect(r.code).toBe(1);
    expect(r.out).toContain("User already registered");
    expect(r.out).not.toContain(PASSWORD);
    expect(r.out).not.toContain(KEY);
  });
});
