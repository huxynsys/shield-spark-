import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parseServerEnv } from "@/lib/env";

let client: SupabaseClient | undefined;

/**
 * Supabase client with the service-role key. Server only: it bypasses Row Level Security,
 * so every caller must validate input and check permissions first.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (client) return client;
  const env = parseServerEnv(process.env);
  client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
