"use client";

// The student device. It follows the session rather than running its own game:
// the phase, the question, and the countdown all come from the server, so a
// student who joins late, refreshes, or loses wifi for ten seconds lands back
// on exactly the question the class is actually on.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Clock,
  Zap,
  Flame,
  Star,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from "lucide-react";
import { generateDisplayName } from "@/lib/utils";
import { useLiveSession } from "@/lib/use-live-session";
import {
  ensureStudentIdentity,
  findMyPlayer,
  findSessionByCode,
  getPlayer,
  joinSession,
  OPTION_LETTERS,
  submitAnswer,
  type SubmitResult,
} from "@/lib/live";
import { TurtleMark } from "@/components/ui/wordmark";
import { Turtle } from "@/components/ui/turtle";

/* The same four paints, in the same order, as the projector. A student looking
   up at the board and down at their phone has to see one game, not two. */
const OPTION_STYLES = [
  "border-option-a bg-option-a text-on-dusk",
  "border-option-b bg-option-b text-on-dusk",
  "border-option-c bg-option-c text-on-dusk",
  "border-option-d bg-option-d text-on-dusk",
];

/** Remembering the player id survives a refresh without creating a second player. */
const playerKey = (sessionId: string) => `ma:player:${sessionId}`;
const NAME_KEY = "ma:name";

/**
 * What this device sent, and for which question. It holds no verdict: whether
 * the answer was right arrives from the server at the reveal, so a student
 * can't learn their result early from their own screen.
 */
interface MyAnswer {
  questionId: string;
  selected: string;
  rejected?: string;
}

export default function PlayGamePage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [resolving, setResolving] = useState(true);
  const [myAnswer, setMyAnswer] = useState<MyAnswer | null>(null);

  // Tagged with its question, so a new question starts with an empty box
  // instead of the last question's typing still sitting in it.
  const [typed, setTyped] = useState<{ qid: string | null; text: string }>({
    qid: null,
    text: "",
  });

  const timeoutSubmittedRef = useRef<string | null>(null);

  // Give the device an identity, find the session behind the code, then
  // re-attach to the player this device already owns.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const userId = await ensureStudentIdentity();
        const session = await findSessionByCode(code);
        if (cancelled) return;
        if (!session) {
          setLookupError(`No live game found with code ${code}.`);
          setResolving(false);
          return;
        }
        setSessionId(session.id);

        // Fast path: the id this browser wrote down last time. Checked against
        // our own auth user, so a copied link can't claim someone else's score.
        const storedId = localStorage.getItem(playerKey(session.id));
        if (storedId) {
          const stored = await getPlayer(storedId);
          if (cancelled) return;
          if (stored && stored.userId === userId) {
            setPlayerId(stored.id);
            setResolving(false);
            return;
          }
          localStorage.removeItem(playerKey(session.id));
        }

        // Slow path: ask the database who this user already is in this session.
        // Covers a cleared cache, a second tab, or a device that joined before
        // it wrote anything down.
        const mine = await findMyPlayer(session.id);
        if (cancelled) return;
        if (mine) {
          localStorage.setItem(playerKey(session.id), mine.id);
          setPlayerId(mine.id);
          setResolving(false);
          return;
        }

        setNameDraft(localStorage.getItem(NAME_KEY) || generateDisplayName());
        setResolving(false);
      } catch (err: unknown) {
        if (!cancelled) {
          setLookupError(
            err instanceof Error ? err.message : "Couldn't reach the game.",
          );
          setResolving(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const { state, players, remaining, fraction, loading, error } =
    useLiveSession(playerId ? sessionId : null);

  const me = players.find((p) => p.id === playerId) ?? null;
  const questionId = state?.questionId ?? null;
  const answeredThis = myAnswer?.questionId === questionId ? myAnswer : null;
  const freeText = typed.qid === questionId ? typed.text : "";

  const send = useCallback(
    async (selected: string) => {
      if (!playerId || !questionId) return;
      setMyAnswer({ questionId, selected });
      try {
        const result: SubmitResult = await submitAnswer(
          playerId,
          questionId,
          selected,
        );
        if (!result.ok)
          setMyAnswer({ questionId, selected, rejected: result.error });
      } catch {
        setMyAnswer({ questionId, selected, rejected: "network" });
      }
    },
    [playerId, questionId],
  );

  // Running out of time counts as a miss, the same as it did before — it keeps
  // the streak and the accuracy figures honest.
  const expired =
    state?.phase === "question" && remaining === 0 && state.status !== "paused";
  useEffect(() => {
    if (!expired || !questionId || answeredThis) return;
    if (timeoutSubmittedRef.current === questionId) return;
    timeoutSubmittedRef.current = questionId;
    void send("");
  }, [expired, questionId, answeredThis, send]);

  async function handleJoin() {
    if (!sessionId) return;
    setJoining(true);
    try {
      const name = nameDraft.trim() || generateDisplayName();
      const player = await joinSession(sessionId, name);
      localStorage.setItem(playerKey(sessionId), player.id);
      localStorage.setItem(NAME_KEY, player.displayName);
      setPlayerId(player.id);
    } catch (err: unknown) {
      setLookupError(
        err instanceof Error ? err.message : "Couldn't join the game.",
      );
    } finally {
      setJoining(false);
    }
  }

  // ───── error / loading / name entry ─────

  const shown = lookupError ?? error;
  if (shown) {
    return (
      <Shell>
        <div className="text-center max-w-sm">
          <AlertTriangle className="w-8 h-8 text-beacon mx-auto mb-4" />
          <h2 className="font-display text-lg font-bold mb-2">
            Can&apos;t join that game
          </h2>
          <p className="text-sm text-dim mb-6">{shown}</p>
          <Link href="/join" className="text-sm text-correct hover:underline">
            ← Try another code
          </Link>
        </div>
      </Shell>
    );
  }

  if (resolving) {
    return (
      <Shell>
        <Loader2 className="w-6 h-6 animate-spin text-correct" />
      </Shell>
    );
  }

  if (!playerId) {
    return (
      <Shell>
        <div className="w-full max-w-sm">
          <p className="text-center text-sm text-dim mb-1">Joining game</p>
          <p className="text-center text-2xl font-mono font-bold text-chalk mb-6">
            {code}
          </p>
          <label className="block text-sm font-medium mb-2">Your name</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={nameDraft}
              readOnly
              className="flex-1 px-4 py-3 rounded-md bg-raised border border-dim/30 text-sm focus:outline-none"
            />
            <button
              onClick={() => setNameDraft(generateDisplayName())}
              title="Get a new random name"
              className="px-3 rounded-md bg-raised border border-dim/30 text-xs text-dim hover:text-chalk"
            >
              🎲
            </button>
          </div>
          <p className="text-xs text-dim mb-4">
            Auto-generated safe display name
          </p>
          <button
            onClick={handleJoin}
            disabled={joining}
            className="w-full px-6 py-3 rounded-md bg-correct text-on-dusk font-bold disabled:opacity-40"
          >
            {joining ? "Joining…" : "Join Game"}
          </button>
        </div>
      </Shell>
    );
  }

  if (loading || !state) {
    return (
      <Shell>
        <Loader2 className="w-6 h-6 animate-spin text-correct" />
      </Shell>
    );
  }

  const paused = state.status === "paused";
  const rank = me ? players.findIndex((p) => p.id === me.id) + 1 : 0;

  return (
    <div
      className="min-h-screen flex flex-col bg-ground text-chalk"
      data-ground="dusk"
    >
      {/* Top bar */}
      <div className="h-14 border-b border-raised flex items-center justify-between px-4 bg-surface backdrop-blur-sm">
        <div className="flex items-center gap-2 min-w-0">
          <TurtleMark className="size-6 shrink-0" />
          <span className="text-sm font-medium truncate">
            {me?.displayName ?? "Player"}
          </span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <Flame
              className={`w-4 h-4 ${me?.streak ? "text-beacon" : "text-dim"}`}
            />
            <span
              className={`tabular-nums ${
                me?.streak ? "text-beacon font-bold" : "text-dim"
              }`}
            >
              {me?.streak ?? 0}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4 text-chalk" />
            <span className="text-chalk font-bold font-mono tabular-nums">
              {(me?.score ?? 0).toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        {/* ───── LOBBY ───── */}
        {state.phase === "lobby" && (
          <div className="text-center">
            <div className="w-16 h-16 rounded-md bg-correct/15 flex items-center justify-center mx-auto mb-6 animate-pulse">
              <Turtle mood="waiting" className="w-24" />
            </div>
            <h2 className="font-display text-xl font-bold mb-2">
              You&apos;re in!
            </h2>
            <p className="text-dim text-sm mb-1">
              Playing as{" "}
              <span className="text-chalk font-medium">{me?.displayName}</span>
            </p>
            <p className="text-dim text-xs">
              Waiting for your teacher to start… ({players.length} here)
            </p>
          </div>
        )}

        {/* ───── QUESTION ───── */}
        {state.phase === "question" && state.questionText && (
          <div className="w-full max-w-2xl mx-auto">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Clock
                    className={`w-5 h-5 ${
                      remaining <= 5
                        ? "text-missed animate-pulse"
                        : "text-chalk"
                    }`}
                  />
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      remaining <= 5 ? "text-missed" : "text-chalk"
                    }`}
                  >
                    {remaining}
                  </span>
                  {paused && (
                    <span className="text-xs text-beacon font-semibold uppercase ml-1">
                      Paused
                    </span>
                  )}
                </div>
                <span className="text-xs text-dim font-mono tabular-nums">
                  {state.currentQuestionIndex + 1} / {state.questionCount}
                </span>
              </div>
              <div className="h-1 bg-raised rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    paused
                      ? "bg-beacon"
                      : remaining <= 5
                        ? "bg-missed"
                        : "bg-raised"
                  }`}
                  style={{ width: `${fraction * 100}%` }}
                />
              </div>
            </div>

            <div className="bg-surface border border-raised rounded-md p-6 sm:p-7 mb-5 text-center">
              {/* A phone held at arm's length, not a desktop. 24px floor, the
                 same rule the projector question follows. */}
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                {state.questionText}
              </h2>
            </div>

            {state.options && state.options.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.options.map((opt, i) => {
                  const picked = answeredThis?.selected === opt;
                  return (
                    <button
                      key={opt}
                      onClick={() => send(opt)}
                      disabled={!!answeredThis || paused}
                      /* Picked keeps its own paint and gains an ink ring. It
                         deliberately does NOT go green: this is "locked in",
                         not "right", and the student finds out which at the
                         reveal like everybody else. */
                      className={`p-5 sm:p-6 rounded-md border-2 flex items-center gap-3 font-semibold text-lg sm:text-xl text-left transition-all active:scale-[0.98] ${
                        OPTION_STYLES[i % OPTION_STYLES.length]
                      } ${
                        picked
                          ? "ring-4 ring-chalk ring-offset-2 ring-offset-ground"
                          : ""
                      } ${answeredThis && !picked ? "opacity-40" : ""}`}
                    >
                      <span className="w-9 h-9 rounded-md border-2 border-current flex items-center justify-center text-base font-bold shrink-0">
                        {OPTION_LETTERS[i]}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {picked && (
                        <span className="label-key shrink-0">Locked in</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={answeredThis ? answeredThis.selected : freeText}
                  onChange={(e) =>
                    setTyped({ qid: questionId, text: e.target.value })
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" && freeText.trim() && send(freeText)
                  }
                  disabled={!!answeredThis || paused}
                  placeholder="Type your answer"
                  className="flex-1 px-4 py-4 rounded-md bg-raised border border-dim/30 text-lg focus:outline-none focus:border-correct/40 disabled:opacity-50"
                />
                <button
                  onClick={() => send(freeText)}
                  disabled={!!answeredThis || paused || !freeText.trim()}
                  className="px-6 py-4 rounded-md bg-correct text-on-dusk font-bold text-lg disabled:opacity-40"
                >
                  Send
                </button>
              </div>
            )}

            {answeredThis && (
              <p className="text-center text-sm text-dim mt-4">
                Answer locked in — waiting for the timer.
              </p>
            )}
          </div>
        )}

        {/* ───── REVEAL ───── */}
        {state.phase === "reveal" && (
          <div className="text-center w-full max-w-md mx-auto">
            {(() => {
              // The verdict comes from the server, and only now. Nothing on
              // this device knew it while the timer was still running.
              const correct = state.myAnswer?.isCorrect ?? false;
              const timedOut =
                !state.myAnswer || state.myAnswer.selectedAnswer === "";
              return (
                <>
                  <div
                    className={`w-20 h-20 rounded-md flex items-center justify-center mx-auto mb-5 ${
                      correct ? "bg-correct/15" : "bg-missed/15"
                    }`}
                  >
                    {correct ? (
                      <CheckCircle2 className="w-10 h-10 text-correct" />
                    ) : (
                      <XCircle className="w-10 h-10 text-missed" />
                    )}
                  </div>
                  <h2
                    className={`font-display text-3xl sm:text-4xl font-bold mb-2 ${
                      correct ? "text-correct" : "text-missed"
                    }`}
                  >
                    {correct
                      ? "Correct!"
                      : timedOut
                        ? "Out of time"
                        : "Not quite"}
                  </h2>
                  {!correct && state.correctAnswer && (
                    <p className="text-dim text-base mb-3">
                      The answer was{" "}
                      <span className="text-correct font-medium">
                        {state.correctAnswer}
                      </span>
                    </p>
                  )}
                  {!!state.myAnswer?.pointsEarned && (
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <Zap className="w-5 h-5 text-beacon" />
                      <span className="text-xl font-bold text-beacon tabular-nums">
                        +{state.myAnswer.pointsEarned.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {(me?.streak ?? 0) > 1 && (
                    <p className="text-beacon text-sm flex items-center justify-center gap-1 mb-2">
                      <Flame className="w-4 h-4" />
                      {me?.streak} in a row!
                    </p>
                  )}
                  <p className="text-xs text-dim mt-6 tabular-nums">
                    {state.currentQuestionIndex + 1 >= state.questionCount
                      ? "Results"
                      : "Next question"}{" "}
                    in {remaining}s
                  </p>
                </>
              );
            })()}
          </div>
        )}

        {/* ───── FINISHED ───── */}
        {state.phase === "finished" && (
          <div className="w-full max-w-md mx-auto text-center">
            <div className="text-5xl mb-4">🎯</div>
            <h2 className="font-display text-2xl font-bold mb-1">
              Game complete!
            </h2>
            {rank > 0 && (
              <p className="text-dim text-sm mb-6">
                You finished #{rank} of {players.length}
              </p>
            )}

            <div className="flex items-center justify-center gap-6 mb-8">
              <Stat
                label="Score"
                value={(me?.score ?? 0).toLocaleString()}
                tone="text-chalk"
              />
              <div className="w-px h-10 bg-raised" />
              <Stat
                label="Accuracy"
                value={`${
                  me && me.totalAnswered > 0
                    ? Math.round((me.correctCount / me.totalAnswered) * 100)
                    : 0
                }%`}
                tone="text-correct"
              />
              <div className="w-px h-10 bg-raised" />
              <Stat
                label="Correct"
                value={`${me?.correctCount ?? 0}/${me?.totalAnswered ?? 0}`}
                tone="text-beacon"
              />
            </div>

            <div className="bg-surface border border-raised rounded-md p-5 text-left mb-6">
              <p className="text-sm font-medium mb-1">
                Best streak: {me?.bestStreak ?? 0}
              </p>
              <p className="text-xs text-dim">
                Your practice is built from the questions you missed in this
                game.
              </p>
            </div>

            <Link
              href={`/study/${playerId}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-correct text-on-dusk font-bold hover:opacity-90 transition-opacity"
            >
              Go to my study plan
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/join"
              className="block text-sm text-dim hover:text-correct transition-colors mt-6"
            >
              ← Back to Join
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-ground p-4 text-chalk"
      data-ground="dusk"
    >
      {children}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="text-center">
      <p className={`text-2xl font-bold font-mono tabular-nums ${tone}`}>
        {value}
      </p>
      <p className="text-xs text-dim">{label}</p>
    </div>
  );
}
