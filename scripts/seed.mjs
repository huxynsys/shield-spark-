// Adds sample events for development. Safe by default: without --confirm it only prints a plan.
//   npm run seed                      dry run
//   npm run seed -- --confirm         insert the sample events
//   npm run seed -- --clear --confirm delete only rows whose title starts with "[Sample] "
import { createClient } from "@supabase/supabase-js";
import { pathToFileURL } from "node:url";

export const SAMPLE_PREFIX = "[Sample] ";
const DAY = 86_400_000;
const KNOWN_FLAGS = ["--confirm", "--clear"];

/**
 * Two upcoming and two past events, so both sections of /events can be tried.
 * Fields use the same names as createEventSchema. Titles carry the sample prefix so they are easy to find and remove.
 */
export function buildSeedEvents(now = new Date()) {
  const at = (days, hour) => {
    const date = new Date(now.getTime() + days * DAY);
    date.setUTCHours(hour, 0, 0, 0);
    return date.toISOString();
  };
  const note = "Sample event for development. Delete it before the site goes live.";
  return [
    {
      title: `${SAMPLE_PREFIX}Intro to Capture The Flag`,
      category: "ctf",
      description: `${note} Guided beginner challenges.`,
      startsAt: at(7, 13),
      platform: "Google Meet",
      speaker: null,
      bannerUrl: null,
      registrationDeadline: at(5, 13),
      capacity: 40,
    },
    {
      title: `${SAMPLE_PREFIX}Web Security Basics Webinar`,
      category: "webinar",
      description: `${note} A talk on common web vulnerabilities.`,
      startsAt: at(21, 14),
      platform: "Zoom",
      speaker: "Sample Speaker",
      bannerUrl: null,
      registrationDeadline: at(20, 14),
      capacity: 100,
    },
    {
      title: `${SAMPLE_PREFIX}Linux Hardening Workshop`,
      category: "workshop",
      description: `${note} A past hands-on workshop.`,
      startsAt: at(-30, 10),
      platform: "Lab 3, Main Block",
      speaker: null,
      bannerUrl: null,
      registrationDeadline: at(-32, 10),
      capacity: 30,
    },
    {
      title: `${SAMPLE_PREFIX}Campus CTF Warm-up`,
      category: "ctf",
      description: `${note} A past competition.`,
      startsAt: at(-60, 9),
      platform: "Online",
      speaker: null,
      bannerUrl: null,
      registrationDeadline: at(-62, 9),
      capacity: 60,
    },
  ];
}

/** Maps the schema field names to database column names. */
export const toRow = (event) => ({
  title: event.title,
  category: event.category,
  description: event.description,
  starts_at: event.startsAt,
  platform: event.platform,
  speaker: event.speaker,
  banner_url: event.bannerUrl,
  registration_deadline: event.registrationDeadline,
  capacity: event.capacity,
});

const describe = (error) => error.message || error.code || "no details from the database";

/** Runs the seed. Returns the exit code. Dependencies are passed in so tests need no network. */
export async function runSeed({ args, env, log = console.log, makeClient = createClient, now = new Date() }) {
  const unknown = args.filter((arg) => !KNOWN_FLAGS.includes(arg));
  if (unknown.length > 0) {
    log(`Unknown option: ${unknown.join(" ")}. Use --confirm and/or --clear.`);
    return 1;
  }
  const confirm = args.includes("--confirm");
  const clear = args.includes("--clear");

  const missing = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"].filter((name) => !env[name]);
  if (missing.length > 0) {
    log(`Missing environment variables: ${missing.join(", ")}. Run with: npm run seed`);
    return 1;
  }
  let host;
  try {
    host = new URL(env.NEXT_PUBLIC_SUPABASE_URL).host;
  } catch {
    log("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
    return 1;
  }

  const events = buildSeedEvents(now);
  log(`Target database: ${host}`);
  if (!confirm) {
    log(clear ? `Would delete every event whose title starts with "${SAMPLE_PREFIX}".` : `Would insert ${events.length} sample events:`);
    if (!clear) events.forEach((event) => log(`  - ${event.title} (${event.category}, ${event.startsAt.slice(0, 10)})`));
    log("Dry run only. Add --confirm to apply.");
    return 0;
  }

  const client = makeClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const pattern = `${SAMPLE_PREFIX}%`;

  if (clear) {
    const { error, count } = await client.from("events").delete({ count: "exact" }).like("title", pattern);
    if (error) {
      log(`Delete failed: ${describe(error)}`);
      return 1;
    }
    log(`Deleted ${count ?? 0} sample events.`);
    return 0;
  }

  // A normal GET (not HEAD): a HEAD request has no body, so a failure would come back with an empty message.
  const existing = await client.from("events").select("id", { count: "exact" }).like("title", pattern).limit(1);
  if (existing.error) {
    log(`Could not check existing events: ${describe(existing.error)}. Has migration 0001 been run?`);
    return 1;
  }
  if ((existing.count ?? 0) > 0) {
    log("Sample events already exist. Run with --clear --confirm first.");
    return 1;
  }

  const { error } = await client.from("events").insert(events.map(toRow));
  if (error) {
    log(`Insert failed: ${describe(error)}`);
    return 1;
  }
  log(`Inserted ${events.length} sample events.`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runSeed({ args: process.argv.slice(2), env: process.env }).then((code) => {
    process.exitCode = code;
  });
}
