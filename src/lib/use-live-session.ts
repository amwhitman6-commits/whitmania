"use client";

// ============================================================
// useLiveSession — one synchronized view of the game
// ============================================================
// Used unchanged by the projector and by every student device. Both subscribe
// to the same rows, both derive the countdown from the same server timestamp,
// and both are willing to push the game forward when the clock runs out — so
// the lesson keeps moving even if the teacher's tab is asleep in another
// window.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  advanceIfExpired,
  clockOffset,
  getLiveState,
  listAnsweredPlayerIds,
  listPlayers,
  remainingFraction,
  remainingSeconds,
  subscribeToSession,
  type LivePlayer,
  type LiveState,
} from "./live";

/** How often each device re-derives its countdown. Four ticks a second reads as smooth. */
const TICK_MS = 250;

/** Safety-net refetch in case a websocket quietly dies mid-lesson. */
const POLL_MS = 4000;

/**
 * The projector drives auto-advance. Students hold back a beat before stepping
 * in, so the normal case is one advance call rather than thirty-one — but if
 * the teacher's tab is closed or asleep, the class still moves on.
 */
const HOST_ADVANCE_DELAY_MS = 0;
const STUDENT_ADVANCE_DELAY_MS = 1500;

const EMPTY_IDS: ReadonlySet<string> = new Set();

export interface UseLiveSession {
  state: LiveState | null;
  players: LivePlayer[];
  /** Seconds left in the current phase. */
  remaining: number;
  /** 1 → 0 across the phase, for timer bars. */
  fraction: number;
  /** Player ids that have answered the question currently on screen. */
  answeredPlayerIds: ReadonlySet<string>;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useLiveSession(
  sessionId: string | null,
  options: { isHost?: boolean } = {}
): UseLiveSession {
  const { isHost = false } = options;

  const [state, setState] = useState<LiveState | null>(null);
  const [players, setPlayers] = useState<LivePlayer[]>([]);
  const [error, setError] = useState<string | null>(null);

  // How far this device's clock is from the server's. Kept in state because
  // the countdown is rendered from it; mirrored into a ref for the tick below.
  const [offsetMs, setOffsetMs] = useState(0);

  // Tagged with the question it belongs to, so moving to question 2 discards
  // question 1's answers without anyone having to remember to reset it.
  const [answered, setAnswered] = useState<{ qid: string | null; ids: Set<string> }>({
    qid: null,
    ids: new Set(),
  });

  // nowMs lives in state rather than being read during render: rendering has to
  // stay pure, and this is also the heartbeat that keeps every device in step.
  const [nowMs, setNowMs] = useState(0);

  const offsetRef = useRef(0);
  const stateRef = useRef<LiveState | null>(null);
  const advancedKeyRef = useRef<string | null>(null);
  const expiredSinceRef = useRef<{ key: string; at: number } | null>(null);

  const refresh = useCallback(() => {
    if (!sessionId) return;
    getLiveState(sessionId)
      .then((next) => {
        if (!next?.found) {
          setError("That game session no longer exists.");
          setState(null);
          stateRef.current = null;
          return;
        }
        const offset = clockOffset(next);
        offsetRef.current = offset;
        stateRef.current = next;
        setOffsetMs(offset);
        setState(next);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Lost contact with the game.");
      });
  }, [sessionId]);

  const refreshPlayers = useCallback(() => {
    if (!sessionId) return;
    listPlayers(sessionId)
      .then(setPlayers)
      .catch(() => {
        /* a failed leaderboard refresh must never interrupt the game */
      });
  }, [sessionId]);

  // Initial load + realtime + safety-net poll.
  useEffect(() => {
    if (!sessionId) return;
    refresh();
    refreshPlayers();

    const unsubscribe = subscribeToSession(sessionId, {
      onSessionChange: refresh,
      onPlayersChange: refreshPlayers,
      onAnswer: (row) =>
        setAnswered((prev) => {
          if (prev.qid !== row.question_id) {
            return { qid: row.question_id, ids: new Set([row.player_id]) };
          }
          if (prev.ids.has(row.player_id)) return prev;
          return { qid: prev.qid, ids: new Set(prev.ids).add(row.player_id) };
        }),
    });

    const poll = setInterval(() => {
      refresh();
      refreshPlayers();
    }, POLL_MS);

    return () => {
      unsubscribe();
      clearInterval(poll);
    };
  }, [sessionId, refresh, refreshPlayers]);

  // The heartbeat, and with it auto-advance.
  //
  // Both live in one interval reading from refs, deliberately: an earlier
  // version put auto-advance in its own effect keyed on the session state, and
  // every four-second poll replaced that effect and cancelled the pending
  // advance before it could fire.
  useEffect(() => {
    if (!sessionId) return;
    const delay = isHost ? HOST_ADVANCE_DELAY_MS : STUDENT_ADVANCE_DELAY_MS;

    const tick = setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      const s = stateRef.current;
      if (!s) return;
      if (s.status === "paused") return;
      if (s.phase !== "question" && s.phase !== "reveal") return;
      if (remainingSeconds(s, offsetRef.current, now) > 0) {
        expiredSinceRef.current = null;
        return;
      }

      const key = `${s.phase}:${s.currentQuestionIndex}`;
      if (advancedKeyRef.current === key) return;

      if (expiredSinceRef.current?.key !== key) {
        expiredSinceRef.current = { key, at: now };
      }
      if (now - expiredSinceRef.current.at < delay) return;

      advancedKeyRef.current = key;
      advanceIfExpired(sessionId)
        .then(refresh)
        .catch(() => {
          // Let the next tick try again rather than stalling the class.
          advancedKeyRef.current = null;
        });
    }, TICK_MS);

    return () => clearInterval(tick);
  }, [sessionId, isHost, refresh]);

  // Realtime reports answers as they land; this fetch covers anyone who
  // answered before this device started watching — a projector refreshed
  // mid-question shows a true count rather than starting again from zero.
  //
  // Host only. Row-level security shows a student their own answers and nothing
  // else, so on a student device this would cost thirty round trips a lesson to
  // learn something the screen never displays.
  const questionId = state?.questionId ?? null;
  useEffect(() => {
    if (!isHost || !sessionId || !questionId) return;
    let cancelled = false;
    listAnsweredPlayerIds(sessionId, questionId)
      .then((ids) => {
        if (cancelled || !ids.length) return;
        setAnswered((prev) =>
          prev.qid === questionId
            ? { qid: questionId, ids: new Set([...prev.ids, ...ids]) }
            : { qid: questionId, ids: new Set(ids) }
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isHost, sessionId, questionId]);

  const remaining = state ? remainingSeconds(state, offsetMs, nowMs) : 0;
  const fraction = state ? remainingFraction(state, offsetMs, nowMs) : 0;

  return {
    state,
    players,
    remaining,
    fraction,
    answeredPlayerIds: answered.qid === questionId ? answered.ids : EMPTY_IDS,
    loading: sessionId !== null && state === null && error === null,
    error,
    refresh,
  };
}
