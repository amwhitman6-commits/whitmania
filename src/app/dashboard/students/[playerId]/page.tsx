"use client";

// One student, end to end: how they did in the game, question by question, and
// exactly what their study plan looks like on their own screen.
//
// Read-only by construction. There is no server function that lets a teacher
// answer, complete, or reset anything on a student's behalf — a teacher account
// that can silently produce student work is a problem the first time a grade is
// questioned. "See what they see" here means see, not act as.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  ExternalLink,
} from "lucide-react";
import { getStudentDetail, MODE_META, type StudentDetail, type StudyMode } from "@/lib/study";

const TRACKED: StudyMode[] = ["retry_quiz", "flashcards", "matching"];

export default function StudentDetailPage() {
  const { playerId } = useParams<{ playerId: string }>();
  const [detail, setDetail] = useState<StudentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getStudentDetail(playerId)
      .then((d) => {
        if (!d?.found) setError("That student isn't in one of your games.");
        else setDetail(d);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't load this student."));
  }, [playerId]);

  if (error)
    return (
      <Shell>
        <AlertTriangle className="w-7 h-7 text-brick mx-auto mb-3" />
        <p className="text-sm text-muted">{error}</p>
      </Shell>
    );
  if (!detail)
    return (
      <Shell>
        <Loader2 className="w-6 h-6 animate-spin text-leaf mx-auto" />
      </Shell>
    );

  const p = detail.player;
  const plan = detail.studyPlan;
  const accuracy = p.totalAnswered ? Math.round((p.correctCount / p.totalAnswered) * 100) : 0;
  const gameId = plan?.gameId;
  const byMode = new Map((plan?.activities ?? []).map((a) => [a.mode, a]));

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="max-w-3xl mx-auto px-5 py-8">
        {gameId && (
          <Link
            href={`/dashboard/games/${gameId}/gradebook`}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Gradebook
          </Link>
        )}

        <div className="flex items-center gap-3 mb-1">
          <span
            className="w-10 h-10 rounded-full shrink-0"
            style={{ backgroundColor: p.avatarColor }}
            aria-hidden
          />
          <h1 className="font-display text-3xl">{p.displayName}</h1>
        </div>
        <p className="text-sm text-muted mb-8">{plan?.gameTitle}</p>

        <div className="grid grid-cols-4 gap-px bg-rule border border-rule rounded-[2px] mb-8">
          <Stat label="Score" value={p.score.toLocaleString()} />
          <Stat label="Accuracy" value={`${accuracy}%`} />
          <Stat label="Correct" value={`${p.correctCount}/${p.totalAnswered}`} />
          <Stat label="Best streak" value={String(p.bestStreak)} />
        </div>

        {/* Practice progress */}
        <section className="mb-10">
          <h2 className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-3">
            Practice since the game
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {TRACKED.map((m) => {
              const a = byMode.get(m);
              const meta = MODE_META[m];
              return (
                <div key={m} className="p-3 rounded-[2px] bg-card border border-rule">
                  <p className="text-sm font-medium mb-0.5">
                    <span className="mr-1.5" aria-hidden>
                      {meta.icon}
                    </span>
                    {meta.label}
                  </p>
                  <p className="text-sm text-muted">
                    {!a || a.status === "pending"
                      ? "Not started"
                      : a.status === "in_progress"
                      ? "In progress"
                      : a.score !== null && a.maxScore
                      ? `${a.score}/${a.maxScore}`
                      : "Done"}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* What they see */}
        <section className="mb-10">
          <h2 className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-3 flex items-center gap-2">
            <Eye className="w-3.5 h-3.5" />
            What this student sees
          </h2>
          <div className="p-4 rounded-[2px] bg-card border border-rule">
            <p className="text-sm mb-1">
              Their plan flags{" "}
              {plan?.weakConcepts?.length ? (
                <strong>{plan.weakConcepts.join(", ")}</strong>
              ) : (
                <span className="text-muted">no weak concepts</span>
              )}
              .
            </p>
            <p className="text-xs text-muted mb-3">
              Opens their exact study-plan screen. You can look, not act — nothing you do here
              records as their work.
            </p>
            <Link
              href={`/study/${playerId}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border border-rule text-sm hover:bg-fill"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open their study plan
            </Link>
          </div>
        </section>

        {/* Question by question */}
        <section>
          <h2 className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-3">
            Question by question
          </h2>
          {detail.answers.length === 0 ? (
            <p className="text-sm text-muted">This student didn&apos;t answer any questions.</p>
          ) : (
            <div className="space-y-2">
              {detail.answers.map((a, i) => (
                <div
                  key={i}
                  className="p-3 rounded-[2px] bg-card border border-rule flex gap-3"
                >
                  {a.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-leaf-deep shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-brick-deep shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm mb-1">{a.questionText}</p>
                    <p className="text-xs text-muted">
                      Answered{" "}
                      <span className={a.isCorrect ? "text-leaf-deep" : "text-brick-deep"}>
                        {a.selected || "(ran out of time)"}
                      </span>
                      {!a.isCorrect && <> · correct answer <strong>{a.correctAnswer}</strong></>}
                      {a.conceptTag && <> · {a.conceptTag}</>}
                      <> · {(a.timeMs / 1000).toFixed(1)}s</>
                    </p>
                  </div>
                  <span className="text-sm font-mono tabular-nums text-muted shrink-0">
                    {a.pointsEarned.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card px-3 py-3 text-center">
      <p className="font-mono tabular-nums text-xl">{value}</p>
      <p className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mt-0.5">{label}</p>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-6 text-center">
      <div>{children}</div>
    </div>
  );
}
