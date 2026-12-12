import { parseCronEnv } from "@/lib/env";
import { safeEqual } from "@/server/auth/secrets";
import { findUpcomingEvents } from "@/server/repositories/event-repository";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

const reply = (ok: boolean, status: number) => Response.json({ ok }, { status, headers: HEADERS });

/**
 * Daily job (see vercel.json). One small read keeps the free Supabase project from pausing.
 * Vercel sends "Authorization: Bearer <CRON_SECRET>". Anything else gets the same 401.
 */
export async function GET(request: Request) {
  let secret: string;
  try {
    secret = parseCronEnv(process.env).CRON_SECRET;
  } catch {
    console.error("keepalive: CRON_SECRET is not configured.");
    return reply(false, 401);
  }

  if (!safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return reply(false, 401);

  try {
    await findUpcomingEvents({ now: new Date(), limit: 1 });
    return reply(true, 200);
  } catch {
    console.error("keepalive: database read failed.");
    return reply(false, 500);
  }
}
