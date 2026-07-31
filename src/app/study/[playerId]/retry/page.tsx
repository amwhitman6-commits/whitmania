"use client";

// Retry quiz — the questions this student actually got wrong, asked again.
//
// The one study activity whose score is worth putting in a gradebook: the
// correct answers never reach the browser, and each attempt is marked by the
// server, exactly like live gameplay.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from "lucide-react";
import {
  completeActivity,
  gradeRetryAnswer,
  getStudyPlan,
  startActivity,
  type RetryQuestion,
} from "@/lib/study";
import { PatternGround } from "@/components/ui/patterns";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

interface Marked {
  selected: string;
  isCorrect: boolean;
  correctAnswer: string;
}

export default function RetryQuizPage() {
  const { playerId } = useParams<{ playerId: string }>();
  const [questions, setQuestions] = useState<RetryQuestion[]>([]);
  const [activityId, setActivityId] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [marked, setMarked] = useState<Record<string, Marked>>({});
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getStudyPlan(playerId)
      .then((p) => {
        if (!p?.found) return setError("Couldn't open this study plan.");
        const a = p.activities.find((x) => x.mode === "retry_quiz");
        if (!a) return setError("No retry quiz in this plan yet.");
        setActivityId(a.id);
        setQuestions(a.payload.questions ?? []);
        setReady(true);
        void startActivity(a.id);
      })
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Couldn't load."),
      );
  }, [playerId]);

  const correctCount = Object.values(marked).filter((m) => m.isCorrect).length;
  const allDone =
    questions.length > 0 && Object.keys(marked).length >= questions.length;

  useEffect(() => {
    if (allDone && activityId)
      void completeActivity(activityId, correctCount, questions.length);
  }, [allDone, activityId, correctCount, questions.length]);

  async function answer(q: RetryQuestion, option: string) {
    if (marked[q.questionId] || busy || !activityId) return;
    setBusy(true);
    try {
      const r = await gradeRetryAnswer(activityId, q.questionId, option);
      if (r.ok) {
        setMarked((m) => ({
          ...m,
          [q.questionId]: {
            selected: option,
            isCorrect: !!r.isCorrect,
            correctAnswer: r.correctAnswer ?? "",
          },
        }));
      }
    } finally {
      setBusy(false);
    }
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

  if (!questions.length)
    return (
      <Shell>
        <CheckCircle2 className="w-8 h-8 text-grass mx-auto mb-3" />
        <p className="font-display text-xl mb-1">Nothing to retry</p>
        <p className="text-sm text-muted mb-5">
          You answered every question correctly.
        </p>
        <Back playerId={playerId} />
      </Shell>
    );

  // Summary once every question has been marked.
  if (allDone && i >= questions.length) {
    const pct = Math.round((correctCount / questions.length) * 100);
    return (
      <Shell>
        <p className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-2">
          Retry quiz
        </p>
        <p className="font-mono tabular-nums text-4xl mb-1">
          {correctCount}/{questions.length}
        </p>
        <p className="text-sm text-muted mb-6">{pct}% on your second try</p>
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => {
              setMarked({});
              setI(0);
            }}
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
      </Shell>
    );
  }

  const q = questions[Math.min(i, questions.length - 1)];
  const m = marked[q.questionId];

  return (
    <div className="relative isolate min-h-screen bg-paper text-ink">
      <PatternGround variant="dots" className="text-grass opacity-[0.05]" />
      <div className="max-w-xl mx-auto px-5 py-8">
        <div className="flex items-center justify-between mb-8">
          <Back playerId={playerId} />
          <p className="text-sm font-mono tabular-nums text-muted">
            {i + 1} / {questions.length}
          </p>
        </div>

        {q.conceptTag && (
          <p className="text-xs uppercase tracking-[0.14em] font-[650] text-muted mb-2">
            {q.conceptTag}
          </p>
        )}
        <h1 className="font-display text-2xl leading-relaxed mb-6">
          {q.questionText}
        </h1>

        <div className="space-y-2 mb-6">
          {q.options.map((opt, idx) => {
            const picked = m?.selected === opt;
            const isAnswer = m && opt === m.correctAnswer;
            return (
              <button
                key={opt}
                onClick={() => answer(q, opt)}
                disabled={!!m || busy}
                className={`w-full flex items-center gap-3 p-4 rounded-md border text-left transition-colors ${
                  isAnswer
                    ? "border-grass bg-grass/10"
                    : picked
                      ? "border-tomato bg-tomato/10"
                      : "border-rule bg-card hover:border-grass disabled:hover:border-rule"
                }`}
              >
                <span className="w-6 h-6 rounded-md bg-fill border border-rule flex items-center justify-center text-xs font-[650] shrink-0">
                  {LETTERS[idx]}
                </span>
                <span className="flex-1">{opt}</span>
                {isAnswer && (
                  <CheckCircle2 className="w-4 h-4 text-grass shrink-0" />
                )}
                {picked && !m?.isCorrect && (
                  <XCircle className="w-4 h-4 text-tomato shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {m && (
          <div className="flex items-center justify-between">
            <p
              className={`text-sm font-medium ${m.isCorrect ? "text-grass" : "text-tomato"}`}
            >
              {m.isCorrect
                ? "Correct this time"
                : `The answer is ${m.correctAnswer}`}
            </p>
            <button
              onClick={() => setI((n) => n + 1)}
              className="px-4 py-2 rounded-md bg-grass text-on-grass font-medium text-sm hover:bg-grass-hover"
            >
              {i + 1 >= questions.length ? "See results" : "Next"}
            </button>
          </div>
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
