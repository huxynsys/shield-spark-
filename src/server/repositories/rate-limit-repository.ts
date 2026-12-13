import "server-only";
import { z } from "zod";
import { getSupabaseAdmin } from "@/server/supabase/admin";

/** Adds one hit for the key (migration 0005). Returns true while the visitor is within the limit. */
export async function hitRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().rpc("rate_limit_hit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  const parsed = z.boolean().safeParse(data);
  if (error || !parsed.success) throw new Error("Could not check the rate limit.", { cause: error ?? parsed.error });
  return parsed.data;
}
