import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Reads the Supabase connection from env vars. When they're missing the app
// runs in demo mode (mock data) instead of crashing — same behavior teachers
// saw before a backend was connected.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) client = createClient(url, key);
  return client;
}

export const isSupabaseConfigured = Boolean(url && key);
