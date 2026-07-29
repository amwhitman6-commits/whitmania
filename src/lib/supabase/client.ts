// The browser's Supabase client.
//
// Sessions live in cookies rather than localStorage so the server — middleware,
// server components, route handlers — reads the same signed-in user the browser
// sees. That is the whole reason this is @supabase/ssr's createBrowserClient
// and not plain createClient.
//
// Reads the connection from env vars. When they're missing the app runs in demo
// mode (mock data) instead of crashing — the same behavior teachers saw before
// a backend was connected.

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) client = createBrowserClient(url, key);
  return client;
}

export const isSupabaseConfigured = Boolean(url && key);

/** The signed-in user's id, or null when signed out or in demo mode. */
export async function currentUserId(): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user?.id ?? null;
}
