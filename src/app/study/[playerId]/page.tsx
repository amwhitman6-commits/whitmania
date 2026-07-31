"use client";

// The study plan a student lands on after a game. Replaces the six decorative
// buttons that used to sit here doing nothing.
//
// Daylight palette: practice happens alone, afterwards, on a Chromebook in a
// lit room — not on a projector. See docs/DESIGN_SYSTEM.md.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Target,
} from "lucide-react";
import {
  getStudyPlan,
  MODE_META,
  type StudyPlan,
  type StudyMode,
} from "@/lib/study";
import { PatternGround } from "@/components/ui/patterns";

const ROUTE: Partial<Record<StudyMode, string>> = {
  retry_quiz: "retry",
  flashcards: "flashcards",
  matching: "matching",
};

export default function StudyPlanPage() {
  const { playerId } = useParams<{ playerId: string }>();
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getStudyPlan(playerId)
      .then((p) => {
        if (!p?.found)
          setError(
            p?.error === "not_yours"
              ? "This study plan belongs to someone else."
              : "No study plan found.",
          );
        else setPlan(p);
      })
      .catch((e: unknown) =>
        setError(
          e instanceof Error ? e.message : "Couldn't load your study plan.",
        ),
      );
  }, [playerId]);

  useEffect(load, [load]);

  if (error) {
    return (
      <Shell>
        <AlertTriangle className="w-7 h-7 text-tomato mx-auto mb-3" />
        <p className="text-sm text-muted max-w-sm mx-auto">{error}</p>
      </Shell>
    );
  }
  if (!plan) {
    return (
      <Shell>
        <Loader2 className="w-6 h-6 animate-spin text-grass mx-auto" />
      </Shell>
    );
  }

  const accuracy =
    plan.player.totalAnswered > 0
      ? Math.round((plan.player.correctCount / plan.player.totalAnswered) * 100)
      : 0;

  const byMode = new Map(plan.activities.map((a) => [a.mode, a]));
  const built = (
    ["retry_quiz", "flashcards", "matching"] as StudyMode[]
  ).filter((m) => byMode.has(m));
  const soon = [
    "fill_blank",
    "connections",
    "jeopardy",
    "crossword",
  ] as StudyMode[];

  return (
    <div className="relative isolate min-h-screen bg-paper text-ink">
      <PatternGround variant="dots" className="text-grass opacity-[0.05]" />
      <div className="max-w-2xl mx-auto px-5 py-10">
        <p className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-1">
          Study plan
        </p>
        <h1 className="font-display text-3xl mb-1">{plan.gameTitle}</h1>
        <p className="text-sm text-muted mb-8">
          {plan.player.displayName} · scored{" "}
          <span className="font-mono tabular-nums">
            {plan.player.score.toLocaleString()}
          </span>
        </p>

        {/* Results */}
        <div className="grid grid-cols-3 gap-px bg-rule border border-rule rounded-md mb-8">
          <Stat label="Accuracy" value={`${accuracy}%`} />
          <Stat
            label="Correct"
            value={`${plan.player.correctCount}/${plan.player.totalAnswered}`}
          />
          <Stat label="Best streak" value={String(plan.player.bestStreak)} />
        </div>

        {/* What to work on */}
        {plan.weakConcepts.length > 0 ? (
          <div className="mb-8">
            <h2 className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-3 flex items-center gap-2">
              <Target className="w-3.5 h-3.5" />
              Work on these
            </h2>
            <div className="flex flex-wrap gap-2">
              {plan.weakConcepts.map((c) => (
                <span
                  key={c}
                  className="px-2.5 py-1 rounded-md bg-fill border border-rule text-sm"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="mb-8 text-sm text-muted">
            You didn&apos;t miss anything with a concept attached — practice
            below to keep it sharp.
          </p>
        )}

        {/* Activities */}
        <h2 className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-3">
          Practice
        </h2>
        <div className="space-y-2 mb-8">
          {built.map((mode) => {
            const a = byMode.get(mode)!;
            const meta = MODE_META[mode];
            const count =
              a.payload.questions?.length ??
              a.payload.cards?.length ??
              a.payload.pairs?.length ??
              0;
            const done = a.status === "completed";
            return (
              <Link
                key={mode}
                href={`/study/${playerId}/${ROUTE[mode]}`}
                className="flex items-center gap-4 p-4 rounded-md bg-card border border-rule hover:border-grass transition-colors group"
              >
                <span className="text-2xl" aria-hidden>
                  {meta.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium flex items-center gap-2">
                    {meta.label}
                    {done && (
                      <span className="inline-flex items-center gap-1 text-xs text-grass font-normal">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Done
                        {a.score !== null && a.maxScore
                          ? ` · ${a.score}/${a.maxScore}`
                          : ""}
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-muted">
                    {count > 0 ? `${count} ${countNoun(mode, count)} · ` : ""}
                    {meta.blurb}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted group-hover:text-grass transition-colors" />
              </Link>
            );
          })}
        </div>

        {/* Honest about what isn't built. Fabricated features are what made the
            old app impossible to trust. */}
        <details className="text-sm">
          <summary className="cursor-pointer text-muted hover:text-ink">
            Four more activities are on the way
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {soon.map((m) => (
              <div
                key={m}
                className="p-3 rounded-md border border-dashed border-rule text-muted"
              >
                <span className="mr-2" aria-hidden>
                  {MODE_META[m].icon}
                </span>
                {MODE_META[m].label}
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}

function countNoun(mode: StudyMode, n: number) {
  const base =
    mode === "retry_quiz"
      ? "question"
      : mode === "flashcards"
        ? "card"
        : "pair";
  return n === 1 ? base : `${base}s`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card px-4 py-3 text-center">
      <p className="font-mono tabular-nums text-2xl">{value}</p>
      <p className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mt-0.5">
        {label}
      </p>
    </div>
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
