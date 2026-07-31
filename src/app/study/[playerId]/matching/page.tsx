"use client";

// Matching — pick a term, then pick its definition.
//
// The two columns are shuffled from a fixed seed, so the board is stable if the
// page re-renders mid-game. Nothing moves that the student didn't move.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, RotateCcw, CheckCircle2 } from "lucide-react";
import {
  completeActivity,
  getStudyPlan,
  seededShuffle,
  startActivity,
  type MatchPair,
} from "@/lib/study";
import { PatternGround } from "@/components/ui/patterns";

export default function MatchingPage() {
  const { playerId } = useParams<{ playerId: string }>();
  const [pairs, setPairs] = useState<MatchPair[]>([]);
  const [activityId, setActivityId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pickedTerm, setPickedTerm] = useState<string | null>(null);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);

  useEffect(() => {
    getStudyPlan(playerId)
      .then((p) => {
        if (!p?.found) return setError("Couldn't open this study plan.");
        const a = p.activities.find((x) => x.mode === "matching");
        if (!a) return setError("No matching set in this plan yet.");
        setActivityId(a.id);
        setPairs(a.payload.pairs ?? []);
        setReady(true);
        void startActivity(a.id);
      })
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Couldn't load."),
      );
  }, [playerId]);

  const terms = useMemo(
    () => seededShuffle(pairs, "terms:" + playerId),
    [pairs, playerId],
  );
  const defs = useMemo(
    () => seededShuffle(pairs, "defs:" + playerId),
    [pairs, playerId],
  );

  const done = pairs.length > 0 && solved.size >= pairs.length;

  useEffect(() => {
    if (done && activityId) {
      const score = Math.max(0, pairs.length - misses);
      void completeActivity(activityId, score, pairs.length);
    }
  }, [done, activityId, pairs.length, misses]);

  function pickDefinition(def: string) {
    if (!pickedTerm) return;
    const pair = pairs.find((p) => p.term === pickedTerm);
    if (pair && pair.definition === def) {
      setSolved((s) => new Set(s).add(pickedTerm));
      setPickedTerm(null);
      setWrong(null);
    } else {
      setWrong(def);
      setMisses((n) => n + 1);
      setTimeout(() => setWrong(null), 600);
    }
  }

  function reset() {
    setSolved(new Set());
    setPickedTerm(null);
    setMisses(0);
  }

  if (error)
    return (
      <Shell>
        <p className="text-sm text-muted">{error}</p>
      </Shell>
    );
  if (!ready)
    return (
      <Shell>
        <Loader2 className="w-6 h-6 animate-spin text-grass" />
      </Shell>
    );
  if (pairs.length < 2)
    return (
      <Shell>
        <p className="text-sm text-muted mb-4">
          This game doesn&apos;t have enough concept definitions to build a
          matching set.
        </p>
        <Back playerId={playerId} />
      </Shell>
    );

  return (
    <div className="relative isolate min-h-screen bg-paper text-ink">
      <PatternGround variant="dots" className="text-grass opacity-[0.05]" />
      <div className="max-w-3xl mx-auto px-5 py-8">
        <div className="flex items-center justify-between mb-6">
          <Back playerId={playerId} />
          <p className="text-sm font-mono tabular-nums text-muted">
            {solved.size} / {pairs.length}
          </p>
        </div>

        {done ? (
          <div className="text-center py-16">
            <CheckCircle2 className="w-9 h-9 text-grass mx-auto mb-3" />
            <p className="font-display text-2xl mb-1">All matched</p>
            <p className="text-sm text-muted mb-6">
              {misses === 0
                ? "Perfect — no wrong tries."
                : `${misses} wrong ${misses === 1 ? "try" : "tries"}.`}
            </p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={reset}
                className="flex items-center gap-1.5 px-4 py-2 rounded-md border border-rule text-sm hover:bg-fill"
              >
                <RotateCcw className="w-4 h-4" />
                Go again
              </button>
              <Link
                href={`/study/${playerId}`}
                className="px-4 py-2 rounded-md bg-grass text-on-grass font-medium text-sm hover:bg-grass-hover"
              >
                Back to study plan
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted mb-5">
              {pickedTerm
                ? "Now pick its definition."
                : "Pick a term to start."}
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <h2 className="text-xs uppercase tracking-[0.14em] font-[650] text-muted">
                  Terms
                </h2>
                {terms.map((p) => {
                  const isSolved = solved.has(p.term);
                  const isPicked = pickedTerm === p.term;
                  return (
                    <button
                      key={p.term}
                      onClick={() => !isSolved && setPickedTerm(p.term)}
                      disabled={isSolved}
                      className={`w-full p-3 rounded-md border text-left text-sm transition-colors ${
                        isSolved
                          ? "border-rule bg-fill text-muted line-through"
                          : isPicked
                            ? "border-grass bg-grass/10"
                            : "border-rule bg-card hover:border-grass"
                      }`}
                    >
                      {p.term}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <h2 className="text-xs uppercase tracking-[0.14em] font-[650] text-muted">
                  Definitions
                </h2>
                {defs.map((p) => {
                  const isSolved = solved.has(p.term);
                  const isWrong = wrong === p.definition;
                  return (
                    <button
                      key={p.definition}
                      onClick={() => !isSolved && pickDefinition(p.definition)}
                      disabled={isSolved || !pickedTerm}
                      className={`w-full p-3 rounded-md border text-left text-sm transition-colors ${
                        isSolved
                          ? "border-rule bg-fill text-muted line-through"
                          : isWrong
                            ? "border-tomato bg-tomato/10"
                            : "border-rule bg-card enabled:hover:border-grass disabled:opacity-60"
                      }`}
                    >
                      {p.definition}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Back({ playerId }: { playerId: string }) {
  return (
    <Link
      href={`/study/${playerId}`}
      className="flex items-center gap-1.5 text-sm text-muted hover:text-ink"
    >
      <ArrowLeft className="w-4 h-4" />
      Study plan
    </Link>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-screen bg-paper text-ink flex items-center justify-center p-6 text-center">
      <PatternGround variant="dots" className="text-grass opacity-[0.05]" />
      <div>{children}</div>
    </div>
  );
}
