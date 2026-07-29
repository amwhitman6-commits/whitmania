"use client";

// The gradebook: one row per student who has played this game, with how they
// did and what practice they've done since.
//
// Daylight palette — this is lesson-prep, read at a desk.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, AlertTriangle, ChevronRight } from "lucide-react";
import { getGradebook, MODE_META, type Gradebook, type StudyMode } from "@/lib/study";

const TRACKED: StudyMode[] = ["retry_quiz", "flashcards", "matching"];

export default function GradebookPage() {
  const { id: gameId } = useParams<{ id: string }>();
  const [book, setBook] = useState<Gradebook | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getGradebook(gameId)
      .then((g) => {
        if (!g?.found) setError("This game isn't yours, or it doesn't exist.");
        else setBook(g);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't load the gradebook."));
  }, [gameId]);

  if (error)
    return (
      <Shell>
        <AlertTriangle className="w-7 h-7 text-brick mx-auto mb-3" />
        <p className="text-sm text-muted">{error}</p>
      </Shell>
    );
  if (!book)
    return (
      <Shell>
        <Loader2 className="w-6 h-6 animate-spin text-leaf mx-auto" />
      </Shell>
    );

  const played = book.rows.length;
  const avg =
    played > 0
      ? Math.round(
          book.rows.reduce((s, r) => s + (r.accuracy ?? 0), 0) /
            book.rows.filter((r) => r.accuracy !== null).length || 0
        )
      : 0;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="max-w-5xl mx-auto px-5 py-8">
        <Link
          href={`/dashboard/games/${gameId}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {book.gameTitle}
        </Link>

        <h1 className="font-display text-3xl mb-1">Gradebook</h1>
        <p className="text-sm text-muted mb-8">
          {played === 0
            ? "No one has played this game yet."
            : `${played} student${played === 1 ? "" : "s"} · ${avg}% average accuracy`}
        </p>

        {played === 0 ? (
          // Empty states tell the truth — no invented numbers.
          <div className="border border-dashed border-rule rounded-[2px] p-10 text-center">
            <p className="text-sm text-muted mb-4">
              Host this game with your class and every student will appear here, with their
              score and their practice progress.
            </p>
            <Link
              href={`/dashboard/games/${gameId}/live`}
              className="inline-block px-4 py-2 rounded-[2px] bg-leaf text-on-leaf font-medium text-sm hover:bg-leaf-hover"
            >
              Host it now
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto border border-rule rounded-[2px] bg-card">
            <table className="w-full text-sm min-w-[46rem]">
              <thead>
                <tr className="border-b border-rule text-left">
                  <Th>Student</Th>
                  <Th align="right">Score</Th>
                  <Th align="right">Accuracy</Th>
                  <Th align="right">Correct</Th>
                  {TRACKED.map((m) => (
                    <Th key={m} align="center">
                      {MODE_META[m].label}
                    </Th>
                  ))}
                  <Th>Needs work on</Th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {book.rows.map((r) => (
                  <tr
                    key={r.playerId}
                    className="border-b border-rule last:border-0 hover:bg-fill transition-colors"
                  >
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/dashboard/students/${r.playerId}`}
                        className="flex items-center gap-2 font-medium hover:text-leaf-deep"
                      >
                        <span
                          className="w-6 h-6 rounded-full shrink-0"
                          style={{ backgroundColor: r.avatarColor }}
                          aria-hidden
                        />
                        {r.displayName}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {r.score.toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {r.accuracy === null ? "—" : `${r.accuracy}%`}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-muted">
                      {r.correctCount}/{r.totalAnswered}
                    </td>
                    {TRACKED.map((m) => (
                      <td key={m} className="px-3 py-2.5 text-center">
                        <ActivityCell cell={r.activities[m]} />
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-muted">
                      {r.weakConcepts.length ? r.weakConcepts.slice(0, 3).join(", ") : "—"}
                    </td>
                    <td className="px-2">
                      <Link href={`/dashboard/students/${r.playerId}`} aria-label="Open student">
                        <ChevronRight className="w-4 h-4 text-muted" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-xs text-muted mt-4 max-w-2xl">
          Retry-quiz scores are marked by the server, so they&apos;re trustworthy. Flashcards and
          matching show that a student worked through the set — they hand the answers over by
          design, so treat them as effort, not assessment.
        </p>
      </div>
    </div>
  );
}

function ActivityCell({
  cell,
}: {
  cell?: { status: string; score: number | null; maxScore: number | null };
}) {
  if (!cell || cell.status === "pending")
    return <span className="text-muted">—</span>;
  if (cell.status === "in_progress")
    return <span className="text-xs text-sky-deep">Started</span>;
  return (
    <span className="text-xs text-leaf-deep font-medium tabular-nums">
      {cell.score !== null && cell.maxScore ? `${cell.score}/${cell.maxScore}` : "Done"}
    </span>
  );
}

function Th({
  children,
  align = "left",
}: {
  children?: React.ReactNode;
  align?: "left" | "right" | "center";
}) {
  // Written out rather than interpolated: Tailwind only ships classes it can
  // see in the source, so `text-${align}` would compile to nothing.
  const alignClass =
    align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";
  return (
    <th
      className={`px-3 py-2 text-xs uppercase tracking-[0.14em] font-[650] text-muted ${alignClass}`}
    >
      {children}
    </th>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-6 text-center">
      <div>{children}</div>
    </div>
  );
}
