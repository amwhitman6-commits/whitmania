"use client";

// Where a share link lands. Teacher-facing, so Daylight.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  getSharedGame,
  importSharedGame,
  type SharedGamePreview,
} from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { conceptPaint } from "@/lib/utils";
import { PatternGround } from "@/components/ui/patterns";

export default function SharedGamePage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = (params.code ?? "").toUpperCase();

  const [game, setGame] = useState<SharedGamePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSharedGame(code)
      .then((g) => {
        if (!cancelled) setGame(g);
      })
      .catch((e) => {
        if (!cancelled)
          setError(
            e instanceof Error ? e.message : "Couldn't look up that code.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const newId = await importSharedGame(code);
      router.push(`/dashboard/games/${newId}`);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Couldn't save a copy.";
      // The database rejects an anonymous caller; say what to do about it.
      setError(
        /signed in/i.test(message)
          ? "Sign in as a teacher first, then open this link again."
          : message,
      );
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="relative isolate flex min-h-screen items-center justify-center gap-3 bg-paper text-muted">
        <PatternGround variant="dots" className="text-grass opacity-[0.05]" />
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        <span className="text-sm">Looking up that code…</span>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="relative isolate flex min-h-screen items-center justify-center bg-paper px-4">
        <PatternGround variant="dots" className="text-grass opacity-[0.05]" />
        <div className="w-full max-w-md border border-rule bg-card rounded-lg">
          <EmptyState
            title="That code doesn't match a game"
            description={
              isSupabaseConfigured
                ? "The teacher may have stopped sharing it, or the code was typed differently. Codes look like ABCD2345."
                : "No database is connected, so shared games can't be looked up."
            }
            action={
              <Button asChild variant="outline">
                <Link href="/dashboard">Go to my dashboard</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center bg-paper px-4 py-12">
      <PatternGround variant="dots" className="text-grass opacity-[0.05]" />
      <div className="w-full max-w-lg">
        <p className="label-key mb-3 text-muted">Shared with you</p>

        <div className="border border-rule bg-card p-6 rounded-lg">
          <h1 className="font-display text-2xl font-bold text-ink">
            {game.title}
          </h1>
          <p className="mt-1 text-sm text-muted">from {game.ownerName}</p>

          {game.description && (
            <p className="mt-4 text-sm leading-relaxed text-ink">
              {game.description}
            </p>
          )}

          <div className="mt-5 flex items-center gap-2 border-t border-rule pt-4">
            <span className="figures text-sm font-semibold text-ink">
              {game.questionCount}
            </span>
            <span className="text-sm text-muted">
              question{game.questionCount === 1 ? "" : "s"}
            </span>
          </div>

          {game.conceptTags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {game.conceptTags.map((tag) => (
                <span
                  key={tag}
                  className={`border px-2 py-0.5 text-xs rounded-sm ${conceptPaint(tag)}`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-6">
            <Button
              onClick={save}
              disabled={saving}
              size="lg"
              className="w-full"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Saving your copy…
                </>
              ) : (
                "Save a copy to my library"
              )}
            </Button>
          </div>

          <p className="mt-3 text-center text-xs text-muted">
            You get your own copy to edit. The original stays with{" "}
            {game.ownerName}.
          </p>

          {error && (
            <p className="mt-4 border border-tomato/40 bg-tomato/10 px-3 py-2 text-xs text-ink rounded-sm">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
