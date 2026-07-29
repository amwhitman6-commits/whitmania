// Keeps the teacher's session cookie fresh on every request, and keeps signed-out
// visitors out of the dashboard.
//
// This is Next 16's `proxy` convention — the same thing older guides and the
// Supabase docs call `middleware.ts`.
//
// Two rules to hold on to while editing this file:
//
//   1. Students must never be blocked. /join, /play/**, /auth/** and the landing
//      page stay open — a locked-out class is the easiest mistake to make here.
//      Only /dashboard/** is guarded.
//   2. A student signed in anonymously is *signed in*, but is not a teacher.
//      The dashboard check asks for a real (non-anonymous) account, so a student
//      device can't wander into the teacher's games.
//
// In demo mode (no Supabase env vars) this does nothing at all, so the app stays
// runnable without a backend.

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export default async function proxy(request: NextRequest) {
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Must be getUser(), not getSession(): this revalidates the token with
  // Supabase, which is also what refreshes the cookie set above.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isTeacher = Boolean(user) && !user?.is_anonymous;
  const path = request.nextUrl.pathname;

  if (path.startsWith("/dashboard") && !isTeacher) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }

  if (path === "/login" && isTeacher) {
    const dashboard = request.nextUrl.clone();
    dashboard.pathname = "/dashboard";
    dashboard.search = "";
    return NextResponse.redirect(dashboard);
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except Next's own assets and static files. The session cookie
    // is refreshed on any page a teacher or student might land on.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|mjs|pdf)$).*)",
  ],
};
