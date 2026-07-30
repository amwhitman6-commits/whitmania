"use client";

// The projector view. It renders whatever the database says the game is doing
// right now — it does not drive the game itself. Timing, scoring and
// advancing all happen server-side, so this screen and thirty student devices
// can never disagree about which question is up or how long is left.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  PlayCircle,
  PauseCircle,
  SkipForward,
  Users,
  Clock,
  CheckCircle2,
  BarChart3,
  Loader2,
  AlertTriangle,
  Power,
  Timer,
  Hand,
} from "lucide-react";
import { useLiveSession } from "@/lib/use-live-session";
import { avatarTint } from "@/lib/utils";
import { useClientValue } from "@/lib/use-client-value";
import {
  closeSession,
  getAutoAdvance,
  getOrCreateSessionForGame,
  OPTION_LETTERS,
  pauseSession,
  resumeSession,
  setAutoAdvance,
  skipPhase,
  startSession,
  type LivePlayer,
} from "@/lib/live";

/* Poster-paint tiles, one hue per position. A is blue in the room and blue in
   thirty hands — the student screen uses the same four in the same order.
   No green and no coral among them, so a tile's own paint can never be read as
   the correct/missed reveal that lands on top of it. */
const OPTION_STYLES = [
  "border-option-a bg-option-a text-on-dusk",
  "border-option-b bg-option-b text-on-dusk",
  "border-option-c bg-option-c text-on-dusk",
  "border-option-d bg-option-d text-on-dusk",
];

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function LiveGamePage() {
  const params = useParams<{ id: string }>();
  const gameId = params.id;

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Hands-free vs. teacher-paced. Null until we've read the session, so the
  // button never flashes the wrong label on the projector.
  const [autoAdvance, setAutoAdvanceState] = useState<boolean | null>(null);

  // Whatever address this projector is actually on — localhost while Amanda is
  // testing, the real domain in class.
  const joinUrl = useClientValue(
    () => `${window.location.host}/join`,
    "masteryarcade.com/join"
  );

  // Opens the session — or picks the existing one back up, so refreshing the
  // projector mid-lesson doesn't invalidate the code on the whiteboard.
  useEffect(() => {
    let cancelled = false;
    getOrCreateSessionForGame(gameId)
      .then((id) => {
        if (!cancelled) setSessionId(id);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : "Couldn't start a session.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  // Read once per session. Nothing else changes this flag, so there's no need
  // to keep polling it alongside the game state.
  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    getAutoAdvance(sessionId)
      .then((on) => {
        if (!cancelled) setAutoAdvanceState(on);
      })
      .catch(() => {
        // Pre-0006 databases, or a read that failed: assume the historical
        // behaviour rather than showing a switch that would lie.
        if (!cancelled) setAutoAdvanceState(true);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const { state, players, remaining, fraction, answeredPlayerIds, loading, error, refresh } =
    useLiveSession(sessionId, { isHost: true });

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      refresh();
    } catch (err) {
      setBootError(err instanceof Error ? err.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  }

  const shown = bootError ?? error;
  if (shown) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-ground text-chalk" data-ground="dusk">
        <div className="max-w-md text-center">
          <AlertTriangle className="w-8 h-8 text-beacon mx-auto mb-4" />
          <h1 className="font-display text-lg font-bold mb-2">Can&apos;t host this game</h1>
          <p className="text-sm text-dim mb-6">{shown}</p>
          <Link
            href={`/dashboard/games/${gameId}`}
            className="text-sm text-correct hover:underline"
          >
            ← Back to the game
          </Link>
        </div>
      </div>
    );
  }

  if (loading || !state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ground text-chalk" data-ground="dusk">
        <Loader2 className="w-6 h-6 animate-spin text-correct" />
      </div>
    );
  }

  if (state.questionCount === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-ground text-chalk" data-ground="dusk">
        <div className="max-w-md text-center">
          <h1 className="font-display text-lg font-bold mb-2">This game has no questions yet</h1>
          <p className="text-sm text-dim mb-6">
            Add some questions and then host it with your class.
          </p>
          <Link
            href={`/dashboard/games/${gameId}/edit`}
            className="text-sm text-correct hover:underline"
          >
            Edit questions →
          </Link>
        </div>
      </div>
    );
  }

  const paused = state.status === "paused";
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const inPlay = state.phase === "question" || state.phase === "reveal";

  return (
    <div className="min-h-screen flex flex-col bg-ground text-chalk" data-ground="dusk">
      {/* Top bar */}
      <div className="h-14 border-b border-raised flex items-center justify-between px-4 bg-surface backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/games/${gameId}`}
            className="p-1.5 rounded-md hover:bg-raised text-dim"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <p className="text-sm font-semibold">{state.gameTitle}</p>
            <p className="text-xs text-dim">
              Code: <span className="text-chalk font-mono">{state.sessionCode}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {paused && (
            <span className="text-xs font-semibold text-beacon uppercase tracking-wide">
              Paused
            </span>
          )}
          <div className="flex items-center gap-1.5 text-sm text-dim">
            <Users className="w-4 h-4" />
            {players.length}
          </div>
          {state.phase !== "lobby" && (
            <div className="text-xs text-dim font-mono">
              Q {Math.min(state.currentQuestionIndex + 1, state.questionCount)}/
              {state.questionCount}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        {/* ───── LOBBY ───── */}
        {state.phase === "lobby" && (
          <div className="text-center max-w-xl mx-auto w-full">
            <div className="bg-surface border border-raised rounded-md p-8 mb-6">
              <p className="text-dim text-sm mb-2">Join at</p>
              <p className="text-lg text-dim mb-3 font-medium">{joinUrl}</p>
              <div className="flex justify-center gap-2 mb-6">
                {state.sessionCode.split("").map((char, i) => (
                  <div
                    key={i}
                    className="w-14 h-16 rounded-md bg-raised border border-dim/30 flex items-center justify-center text-3xl font-bold text-chalk font-mono"
                  >
                    {char}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-2 text-sm text-dim">
                <Users className="w-4 h-4" />
                {players.length} player{players.length !== 1 ? "s" : ""} joined
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2 mb-8 min-h-8">
              {players.map((p) => (
                <div
                  key={p.id}
                  /* The hue reads through the fill and the hairline; the name
                     itself stays chalk. An avatar paint as text on a wash of
                     its own hue measures around 3.7:1 — same reason Badge puts
                     its label in ink rather than in the accent. */
                  className="px-3 py-1.5 rounded-full text-sm font-medium text-chalk"
                  style={{
                    backgroundColor: avatarTint(p.avatarColor, 22),
                    borderWidth: 1,
                    borderColor: avatarTint(p.avatarColor, 55),
                  }}
                >
                  {p.displayName}
                </div>
              ))}
              {players.length === 0 && (
                <p className="text-sm text-dim">
                  Waiting for students to join…
                </p>
              )}
            </div>

            <button
              onClick={() => run(() => startSession(state.sessionId))}
              disabled={busy}
              className="flex items-center gap-2 px-8 py-3.5 rounded-md bg-correct text-on-dusk font-bold text-base mx-auto disabled:opacity-40 hover:bg-correct/15 transition-all"
            >
              <PlayCircle className="w-5 h-5" />
              Start Game
            </button>
            <p className="text-xs text-dim mt-3">
              Questions advance on their own — the timer runs the game.
            </p>
          </div>
        )}

        {/* ───── QUESTION + REVEAL ───── */}
        {inPlay && state.questionText && (
          <div className="w-full max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock
                  className={`w-5 h-5 ${
                    state.phase === "reveal"
                      ? "text-chalk"
                      : remaining <= 5
                      ? "text-missed"
                      : "text-chalk"
                  }`}
                />
                <span
                  className={`text-3xl font-mono font-bold tabular-nums ${
                    state.phase === "reveal"
                      ? "text-chalk"
                      : remaining <= 5
                      ? "text-missed"
                      : "text-chalk"
                  }`}
                >
                  {remaining}s
                </span>
                {state.phase === "reveal" && (
                  <span className="text-sm text-dim ml-1">
                    until{" "}
                    {state.currentQuestionIndex + 1 >= state.questionCount
                      ? "results"
                      : "next question"}
                  </span>
                )}
              </div>
              <div className="text-sm text-dim font-mono tabular-nums">
                {answeredPlayerIds.size}/{players.length} answered
              </div>
            </div>

            {/* Timer bar */}
            <div className="h-1.5 bg-raised rounded-full overflow-hidden mb-6">
              <div
                className={`h-full rounded-full ${
                  paused
                    ? "bg-beacon"
                    : state.phase === "reveal"
                    ? "bg-raised"
                    : remaining <= 5
                    ? "bg-missed"
                    : "bg-raised"
                }`}
                style={{ width: `${fraction * 100}%` }}
              />
            </div>

            <div className="bg-surface border border-raised rounded-md p-8 mb-6">
              <p className="text-xs text-dim mb-2 uppercase tracking-wide">
                Question {state.currentQuestionIndex + 1}
              </p>
              <h2 className="font-display text-2xl font-bold leading-relaxed">{state.questionText}</h2>
            </div>

            {/* Options — fixed order, decided by the server, never reshuffled */}
            {state.options && state.options.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 mb-8">
                {state.options.map((opt, i) => {
                  const isCorrect =
                    state.phase === "reveal" && opt === state.correctAnswer;
                  const dimmed = state.phase === "reveal" && !isCorrect;
                  return (
                    <div
                      key={opt}
                      /* On reveal the right answer goes to a heavy correct
                         border and the rest go flat — so the answer reads from
                         the back of the room through weight and the word, not
                         only through hue. */
                      className={`p-4 rounded-md border-2 flex items-center gap-3 font-medium transition-colors ${
                        isCorrect
                          ? "border-correct border-4 bg-correct text-on-dusk"
                          : dimmed
                          ? "border-dim/30 bg-raised text-dim"
                          : OPTION_STYLES[i % OPTION_STYLES.length]
                      }`}
                    >
                      <span className="w-6 h-6 rounded-md border-2 border-current flex items-center justify-center text-xs font-bold shrink-0">
                        {OPTION_LETTERS[i]}
                      </span>
                      <span className="flex-1 text-left">{opt}</span>
                      {isCorrect && (
                        <>
                          <span className="label-key shrink-0">Correct</span>
                          <CheckCircle2 className="w-5 h-5 shrink-0" />
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mb-8 text-center">
                {state.phase === "reveal" ? (
                  <p className="text-lg">
                    <span className="text-dim text-sm block mb-1">Answer</span>
                    <span className="text-correct font-bold">{state.correctAnswer}</span>
                  </p>
                ) : (
                  <p className="text-sm text-dim">
                    Students are typing their answers.
                  </p>
                )}
              </div>
            )}

            {/* Teacher controls */}
            <div className="flex justify-center gap-3">
              <button
                onClick={() =>
                  run(() =>
                    paused ? resumeSession(state.sessionId) : pauseSession(state.sessionId)
                  )
                }
                disabled={busy}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-md font-semibold text-sm border disabled:opacity-40 ${
                  paused
                    ? "bg-correct text-on-dusk border-transparent"
                    : "bg-beacon/15 text-beacon border-beacon/40"
                }`}
              >
                {paused ? (
                  <>
                    <PlayCircle className="w-4 h-4" />
                    Resume
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-4 h-4" />
                    Pause
                  </>
                )}
              </button>
              <button
                onClick={() => run(() => skipPhase(state.sessionId))}
                disabled={busy}
                className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-raised border border-dim/30 text-dim font-semibold text-sm disabled:opacity-40 hover:text-chalk"
              >
                <SkipForward className="w-4 h-4" />
                {state.phase === "question" ? "Reveal now" : "Next now"}
              </button>
              {/*
                Auto-advance. On (the default) the game runs itself so Amanda
                can walk the room; off holds every question until she presses
                "Reveal now" / "Next now". The flag is only obeyed once
                0006_audit_fixes.sql is applied.
              */}
              <button
                onClick={() =>
                  run(async () => {
                    const next = !(autoAdvance ?? true);
                    await setAutoAdvance(state.sessionId, next);
                    setAutoAdvanceState(next);
                  })
                }
                disabled={busy || autoAdvance === null}
                title={
                  autoAdvance ?? true
                    ? "The game moves on by itself when the timer runs out."
                    : "The game waits for you at every question."
                }
                className={`flex items-center gap-2 px-5 py-2.5 rounded-md font-semibold text-sm border disabled:opacity-40 ${
                  autoAdvance ?? true
                    ? "bg-raised border-dim/30 text-dim hover:text-chalk"
                    : "bg-beacon/15 text-beacon border-beacon/40"
                }`}
              >
                {autoAdvance ?? true ? (
                  <>
                    <Timer className="w-4 h-4" />
                    Auto
                  </>
                ) : (
                  <>
                    <Hand className="w-4 h-4" />
                    Manual
                  </>
                )}
              </button>
              <button
                onClick={() => run(() => closeSession(state.sessionId))}
                disabled={busy}
                className="flex items-center gap-2 px-5 py-2.5 rounded-md border border-raised text-dim font-semibold text-sm disabled:opacity-40 hover:text-missed"
              >
                <Power className="w-4 h-4" />
                End
              </button>
            </div>

            {paused && (
              <p className="text-center text-xs text-beacon mt-3">
                Timer held. Students see the same paused clock.
              </p>
            )}

            {/* Standings during the reveal — the natural moment to look up */}
            {state.phase === "reveal" && ranked.length > 0 && (
              <div className="mt-8 max-w-md mx-auto">
                <p className="text-xs uppercase tracking-wide text-dim mb-2 text-center">
                  Standings
                </p>
                <Leaderboard players={ranked.slice(0, 5)} />
              </div>
            )}
          </div>
        )}

        {/* ───── FINISHED ───── */}
        {state.phase === "finished" && (
          <div className="w-full max-w-md mx-auto text-center">
            <div className="text-6xl mb-4">🏆</div>
            <h2 className="font-display text-3xl font-bold mb-2">Game Over!</h2>
            <p className="text-dim mb-8 text-sm">
              {players.length} student{players.length !== 1 ? "s" : ""} played{" "}
              {state.questionCount} question{state.questionCount !== 1 ? "s" : ""}.
            </p>

            {ranked.length > 0 ? (
              <Leaderboard players={ranked} />
            ) : (
              <p className="text-sm text-dim mb-6">No one joined this session.</p>
            )}

            <div className="flex justify-center gap-3 mt-8">
              <Link
                href={`/dashboard/games/${gameId}`}
                className="flex items-center gap-2 px-5 py-2.5 rounded-md border border-raised text-dim text-sm font-medium hover:bg-raised"
              >
                <BarChart3 className="w-4 h-4" />
                View Analytics
              </Link>
              <Link
                href="/dashboard"
                className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-correct text-on-dusk font-semibold text-sm"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Leaderboard({ players }: { players: LivePlayer[] }) {
  return (
    <div className="space-y-2">
      {players.map((p, i) => {
        const accuracy =
          p.totalAnswered > 0 ? Math.round((p.correctCount / p.totalAnswered) * 100) : 0;
        return (
          <div
            key={p.id}
            className={`flex items-center gap-3 p-3 rounded-md ${
              i === 0
                ? "bg-beacon/15 border border-beacon/40"
                : "bg-surface border border-raised"
            }`}
          >
            <span className="w-7 text-center font-bold text-sm font-mono tabular-nums">
              {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
            </span>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-on-dusk shrink-0"
              style={{ backgroundColor: p.avatarColor }}
            >
              {initials(p.displayName)}
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium truncate">{p.displayName}</p>
              <p className="text-xs text-dim tabular-nums">
                {accuracy}% · {p.correctCount}/{p.totalAnswered}
              </p>
            </div>
            <span className="text-sm font-mono font-bold text-beacon tabular-nums">
              {p.score.toLocaleString()}
            </span>
          </div>
        );
      })}
    </div>
  );
}
