// Creates (or promotes) an admin account. Safe by default: without --confirm it only prints a plan.
//   ADMIN_EMAIL=you@mail.com ADMIN_PASSWORD='a long passphrase' npm run create-admin
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run create-admin -- --confirm
// The password is read from the environment, never from arguments, and is never printed.
import { createClient } from "@supabase/supabase-js";
import { pathToFileURL } from "node:url";
export const MIN_PASSWORD_LENGTH = 12;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const describe = (error) => error.message || error.code || "no details from Supabase";
/** Runs the script. Returns the exit code. Dependencies are passed in so tests need no network. */
export async function runCreateAdmin({ args, env, log = console.log, makeClient = createClient }) {
  const unknown = args.filter((arg) => arg !== "--confirm");
  if (unknown.length > 0) {
    log(`Unknown option: ${unknown.join(" ")}. Use --confirm.`);
    return 1;
  }
  const missing = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ADMIN_EMAIL", "ADMIN_PASSWORD"].filter((name) => !env[name]);
  if (missing.length > 0) {
    log(`Missing environment variables: ${missing.join(", ")}. See the comment at the top of scripts/create-admin.mjs.`);
    return 1;
  }
  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  if (!EMAIL.test(email)) {
    log("ADMIN_EMAIL is not a valid email address.");
    return 1;
  }
  if (env.ADMIN_PASSWORD.length < MIN_PASSWORD_LENGTH) {
    log(`ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    return 1;
  }
  let host;
  try {
    host = new URL(env.NEXT_PUBLIC_SUPABASE_URL).host;
  } catch {
    log("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
    return 1;
  }
  log(`Target project: ${host}`);
  if (!args.includes("--confirm")) {
    log(`Would create an admin account for ${email}.`);
    log("Dry run only. Add --confirm to apply.");
    return 0;
  }
  const client = makeClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.admin.createUser({
    email,
    password: env.ADMIN_PASSWORD,
    email_confirm: true,
    app_metadata: { role: "admin" },
  });
  if (error) {
    log(`Could not create the admin: ${describe(error)}`);
    return 1;
  }
  log(`Created admin ${email}. Sign in at /admin/login.`);
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCreateAdmin({ args: process.argv.slice(2), env: process.env }).then((code) => {
    process.exitCode = code;
  });
}
