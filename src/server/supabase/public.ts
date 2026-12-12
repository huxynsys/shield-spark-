import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parseClientEnv } from "@/lib/env";

let client: SupabaseClient | undefined;

/**
 * Supabase client with the public anon key. Row Level Security limits it to reading events,
 * so use it for every public read. Writes and private tables need getSupabaseAdmin().
 */
export function getSupabasePublic(): SupabaseClient {
  if (client) return client;
  const env = parseClientEnv(process.env);
  client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
