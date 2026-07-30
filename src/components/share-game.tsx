"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Link2, Loader2, Share2 } from "lucide-react";
import { getShareCode, shareGame, unshareGame } from "@/lib/db";
import { Button } from "@/components/ui/button";

/**
 * Sharing is off until a teacher turns it on, and turning it off invalidates
 * every link already handed out. Both the code and the link are offered: the
 * code is what gets read off a projector, the link is what gets emailed.
 */
export function ShareGame({ gameId }: { gameId: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getShareCode(gameId)
      .then((c) => {
        if (!cancelled) setCode(c);
      })
      .catch(() => {
        // A game that has never been shared is the common case, not an error
        // worth putting in front of a teacher.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  // Built in the browser so it carries whatever host the teacher is actually
  // on, rather than a base URL baked in at build time.
  const link = code ? `${window.location.origin}/shared/${code}` : "";

  const copy = async (what: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "code" ? code! : link);
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setError("Couldn't copy — select the text and copy it by hand.");
    }
  };

  const turnOn = async () => {
    setBusy(true);
    setError(null);
    try {
      setCode(await shareGame(gameId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't share this game.");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    setError(null);
    try {
      await unshareGame(gameId);
      setCode(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't stop sharing.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return null;

  return (
    <div className="border border-rule bg-card p-5 rounded-lg">
      <h3 className="font-display mb-1 flex items-center gap-2 font-semibold text-ink">
        <Share2 className="h-4 w-4 text-grass" aria-hidden />
        Share this game
      </h3>

      {!code ? (
        <>
          <p className="mb-4 text-sm text-muted">
            Other teachers can&apos;t see your games. Turn sharing on to give
            them a code they can use to save their own copy.
          </p>
          <Button onClick={turnOn} disabled={busy} size="sm">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Creating code…
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" aria-hidden />
                Create a share code
              </>
            )}
          </Button>
        </>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            Anyone with this code can save their own copy. They get a copy, not
            your original — your version stays yours.
          </p>

          <label className="label-key mb-1.5 block text-muted">Share code</label>
          <div className="mb-4 flex items-center gap-2">
            <code className="figures flex-1 border border-rule bg-fill px-3 py-2 text-lg font-bold tracking-[0.2em] text-ink rounded-sm">
              {code}
            </code>
            <Button
              variant="outline"
              size="icon"
              onClick={() => copy("code")}
              aria-label="Copy share code"
            >
              {copied === "code" ? (
                <Check className="h-4 w-4 text-grass" aria-hidden />
              ) : (
                <Copy className="h-4 w-4" aria-hidden />
              )}
            </Button>
          </div>

          <label className="label-key mb-1.5 block text-muted">Link</label>
          <div className="mb-4 flex items-center gap-2">
            <input
              readOnly
              value={link}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full min-w-0 flex-1 border border-rule bg-fill px-3 py-2 text-sm text-muted outline-none rounded-sm"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={() => copy("link")}
              aria-label="Copy share link"
            >
              {copied === "link" ? (
                <Check className="h-4 w-4 text-grass" aria-hidden />
              ) : (
                <Copy className="h-4 w-4" aria-hidden />
              )}
            </Button>
          </div>

          {/* The word as well as the colour, and it says what actually happens. */}
          <Button variant="destructive" size="sm" onClick={turnOff} disabled={busy}>
            {busy ? "Stopping…" : "Stop sharing"}
          </Button>
          <p className="mt-2 text-xs text-muted">
            Stopping makes the code and link stop working straight away. Copies
            other teachers already saved stay with them.
          </p>
        </>
      )}

      {error && (
        <p className="mt-3 border border-tomato/40 bg-tomato/10 px-3 py-2 text-xs text-ink rounded-sm">
          {error}
        </p>
      )}
    </div>
  );
}
