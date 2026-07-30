"use client";

// Teacher sign-in. Students never come through here — they go to /join.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gamepad2, Loader2 } from "lucide-react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { useClientValue } from "@/lib/use-client-value";
import { Wordmark } from "@/components/ui/wordmark";
import { PatternGround } from "@/components/ui/patterns";

/**
 * Supabase's own wording for a provider that hasn't been switched on is
 * "Unsupported provider", which reads like a bug rather than a setup step.
 */
function friendlyAuthError(message: string): string {
  if (/unsupported provider|provider is not enabled/i.test(message)) {
    return "Google sign-in isn't switched on for this project yet. Enable the Google provider in the Supabase dashboard (Authentication → Providers → Google), then try again.";
  }
  return message;
}

/** Whatever /auth/callback bounced back here, e.g. "?error=Unsupported provider". */
function readRedirectError(): string {
  return new URLSearchParams(window.location.search).get("error") ?? "";
}

export default function LoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  // Read from window rather than useSearchParams so this page doesn't need a
  // Suspense boundary to build.
  const redirectError = useClientValue(readRedirectError, "");
  const error = signInError ?? (redirectError ? friendlyAuthError(redirectError) : null);

  const handleGoogleLogin = async () => {
    const sb = getSupabase();
    if (!sb) {
      // Demo mode: no backend to sign in against, so go straight through.
      router.push("/dashboard");
      return;
    }

    setBusy(true);
    setSignInError(null);

    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

    const { error: authError } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        // Teachers share classroom computers — always let them pick the account.
        queryParams: { prompt: "select_account" },
      },
    });

    if (authError) {
      setSignInError(friendlyAuthError(authError.message));
      setBusy(false);
    }
    // On success the browser is already navigating to Google; leave it busy.
  };

  return (
    <div className="relative isolate min-h-screen flex items-center justify-center px-4 bg-paper">
      <PatternGround variant="coil" className="text-grass opacity-[0.07]" />
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <Wordmark size="lg" />
          </Link>
          <h1 className="font-display text-2xl font-bold mt-4 mb-2">Welcome back</h1>
          <p className="text-muted text-sm">
            Sign in to create and manage your classroom games.
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-card border border-rule rounded-md p-8">
          {/* Google Login Button */}
          <button
            onClick={handleGoogleLogin}
            disabled={busy}
            /* The one sanctioned exception to the no-hardcoded-hex rule, noted
               at the top of globals.css: Google's sign-in button and mark are
               fixed by their brand terms — the white ground, the #1F1F1F label
               and the four mark colours below may not be restyled to ours. */
            className="w-full flex items-center justify-center gap-3 px-6 py-3 rounded-md border border-rule bg-white text-[#1F1F1F] font-semibold text-sm hover:bg-[#F5F5F5] transition-colors disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
            )}
            {busy ? "Opening Google…" : "Continue with Google"}
          </button>

          {error && (
            <p className="mt-4 border border-tomato/40 bg-tomato/10 px-3 py-2 text-xs leading-relaxed text-ink rounded-sm">
              {error}
            </p>
          )}

          {/* Demo mode is only a way in when there's no backend to sign in to. */}
          {!isSupabaseConfigured && (
            <>
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-rule" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-card px-3 text-muted">or</span>
                </div>
              </div>

              <button
                onClick={() => router.push("/dashboard")}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-md border border-rule bg-card text-ink font-semibold text-sm hover:bg-fill transition-colors"
              >
                <Gamepad2 className="w-4 h-4" />
                Enter Demo Mode
              </button>

              <p className="text-center text-xs text-muted mt-4">
                No database is connected, so the app is showing sample data.
              </p>
            </>
          )}
        </div>

        {/* Bottom link */}
        <p className="text-center text-sm text-muted mt-6">
          Student?{" "}
          <Link href="/join" className="text-grass hover:underline">
            Join a game instead →
          </Link>
        </p>
      </div>
    </div>
  );
}
