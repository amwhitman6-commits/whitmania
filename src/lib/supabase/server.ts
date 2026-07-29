// The server's Supabase client — server components and route handlers.
//
// It reads the session out of the request cookies, so `getUser()` here returns
// the same teacher the browser is signed in as. Returns null in demo mode
// (no env vars), matching getSupabase() on the client.

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function getServerSupabase(): Promise<SupabaseClient | null> {
  if (!url || !key) return null;
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server components can't write cookies. Harmless: middleware
          // refreshes the session on every request, so the cookie is already
          // current by the time a page renders.
        }
      },
    },
  });
}

/** The signed-in teacher, or null when signed out or in demo mode. */
export async function getServerUser() {
  const sb = await getServerSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user;
}
