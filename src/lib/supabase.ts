import type { SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True when both public Supabase settings are present at build time. */
export const supabaseConfigured = Boolean(url && anonKey);

let client: Promise<SupabaseClient> | null = null;

/**
 * Lazily-loaded browser client (the SDK is only downloaded when configured and used).
 * Uses only the anon key, which is safe to ship: Row-Level Security in
 * supabase/migrations restricts every row to its owner. Service-role keys and
 * AI provider keys must never be placed in VITE_ variables.
 */
export function getSupabase(): Promise<SupabaseClient> | null {
  if (!supabaseConfigured) return null;
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true } }),
  );
  return client;
}
