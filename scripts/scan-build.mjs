// Fails if a server-only secret from .env.local appears in the files sent to browsers (.next/static). Never prints values.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SECRETS = ["SUPABASE_SERVICE_ROLE_KEY", "GEMINI_API_KEY", "EMAIL_API_KEY", "TURNSTILE_SECRET_KEY", "CRON_SECRET"];
const files = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? files(path) : [path];
});

const hits = [];
const values = SECRETS.map((name) => [name, process.env[name]]).filter(([, v]) => v && v.length >= 10);
for (const file of files(".next/static")) {
  const text = readFileSync(file, "latin1");
  for (const [name, value] of values) if (text.includes(value)) hits.push(`${name} in ${file}`);
}
console.log(`Checked ${values.length} secret values against .next/static.`);
if (hits.length) {
  console.error(`Secret found in the browser bundle:\n${hits.join("\n")}`);
  process.exit(1);
}
console.log("No secrets in the browser bundle.");
