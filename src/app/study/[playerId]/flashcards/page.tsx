"use client";

// Flashcards — the concepts this student missed, front and back.
//
// This one hands the answers to the device by necessity: a flashcard whose back
// is hidden isn't a flashcard. It records that the student went through the
// deck, not a score anyone should grade on.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import {
  completeActivity,
  getStudyPlan,
  startActivity,
  type Flashcard,
  type StudyPlan,
} from "@/lib/study";
import { PatternGround } from "@/components/ui/patterns";

export default function FlashcardsPage() {
  const { playerId } = useParams<{ playerId: string }>();
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [activityId, setActivityId] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [seen, setSeen] = useState<Set<number>>(new Set([0]));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getStudyPlan(playerId)
      .then((p) => {
        if (!p?.found) return setError("Couldn't open this study plan.");
        const a = p.activities.find((x) => x.mode === "flashcards");
        if (!a) return setError("No flashcards in this plan yet.");
        setPlan(p);
        setActivityId(a.id);
        setCards(a.payload.cards ?? []);
        void startActivity(a.id);
      })
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Couldn't load."),
      );
  }, [playerId]);

  const done = cards.length > 0 && seen.size >= cards.length;

  // Mark complete once every card has been turned over at least once.
  useEffect(() => {
    if (done && activityId)
      void completeActivity(activityId, cards.length, cards.length);
  }, [done, activityId, cards.length]);

  const go = useCallback(
    (delta: number) => {
      setI((prev) => {
        const next = Math.min(
          Math.max(prev + delta, 0),
          Math.max(cards.length - 1, 0),
        );
        setSeen((s) => (s.has(next) ? s : new Set(s).add(next)));
        return next;
      });
      setFlipped(false);
    },
    [cards.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (error)
    return (
      <Shell>
        <p className="text-sm text-muted">{error}</p>
      </Shell>
    );
  if (!plan)
    return (
      <Shell>
        <Loader2 className="w-6 h-6 animate-spin text-grass" />
      </Shell>
    );
  if (!cards.length)
    return (
      <Shell>
        <p className="text-sm text-muted mb-4">
          Nothing to review here — you didn&apos;t miss any concepts.
        </p>
        <Back playerId={playerId} />
      </Shell>
    );

  const card = cards[i];

  return (
    <div className="relative isolate min-h-screen bg-paper text-ink">
      <PatternGround variant="dots" className="text-grass opacity-[0.05]" />
      <div className="max-w-xl mx-auto px-5 py-8">
        <div className="flex items-center justify-between mb-8">
          <Back playerId={playerId} />
          <p className="text-sm font-mono tabular-nums text-muted">
            {i + 1} / {cards.length}
          </p>
        </div>

        {/* Card */}
        <button
          onClick={() => setFlipped((f) => !f)}
          className="w-full min-h-64 p-8 rounded-md bg-card border border-rule hover:border-grass transition-colors flex flex-col items-center justify-center text-center mb-4"
        >
          <p className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-4">
            {flipped ? "Answer" : "Term"}
          </p>
          <p className="font-display text-2xl leading-relaxed">
            {flipped ? card.back : card.front}
          </p>
          {!flipped && (
            <p className="text-xs text-muted mt-6 flex items-center gap-1.5">
              <RotateCcw className="w-3 h-3" />
              Tap or press space to flip
            </p>
          )}
        </button>

        <div className="flex items-center justify-between">
          <button
            onClick={() => go(-1)}
            disabled={i === 0}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md border border-rule text-sm disabled:opacity-40 hover:bg-fill"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          {done && (
            <span className="flex items-center gap-1.5 text-sm text-grass">
              <CheckCircle2 className="w-4 h-4" />
              Deck complete
            </span>
          )}

          <button
            onClick={() => go(1)}
            disabled={i >= cards.length - 1}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-grass text-on-grass font-medium text-sm disabled:opacity-40 hover:bg-grass-hover"
          >
            Next
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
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
