// Where Google sends the teacher back to. Trades the one-time code for a real
// session cookie, then drops them on the page they were heading for.
//
// Must stay reachable while signed out — src/middleware.ts leaves /auth/** open.

import { NextResponse, type NextRequest } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

/** Only ever redirect inside this app — never to a URL an attacker supplied. */
function safePath(next: string | null): string {
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;

  // Behind Vercel's proxy the request's own origin is the internal host, so
  // prefer the forwarded one or the teacher lands on a URL that doesn't exist.
  const forwardedHost = request.headers.get("x-forwarded-host");
  const base =
    process.env.NODE_ENV === "development" || !forwardedHost
      ? origin
      : `https://${forwardedHost}`;

  const backToLogin = (message: string) =>
    NextResponse.redirect(`${base}/login?error=${encodeURIComponent(message)}`);

  // Google itself refused (teacher hit "cancel", app not verified, …).
  const providerError = searchParams.get("error_description") ?? searchParams.get("error");
  if (providerError) return backToLogin(providerError);

  const code = searchParams.get("code");
  if (!code) return backToLogin("That sign-in link was incomplete. Please try again.");

  const supabase = await getServerSupabase();
  if (!supabase) {
    return backToLogin("No database is connected, so sign-in isn't available.");
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return backToLogin(error.message);

  return NextResponse.redirect(`${base}${safePath(searchParams.get("next"))}`);
}
