// ============================================================
// Mastery Arcade — live multiplayer data layer
// ============================================================
// One rule runs through this whole file: the database owns the game clock and
// the scoreboard, and every browser is a read-only observer that occasionally
// asks Postgres to do something. Thirty Chromebooks with thirty slightly-wrong
// clocks all arrive at the same countdown because they subtract against
// serverNow, not their own Date.now().
//
// The matching SQL lives in supabase/migrations/0002_live_multiplayer.sql.

import { getSupabase } from "./supabase/client";
import { generateGameCode, AVATAR_COLORS } from "./utils";
import type { RealtimeChannel } from "@supabase/supabase-js";

export const NO_DB_MESSAGE =
  "No database connected. Add your Supabase details to .env.local.";

/** Thrown when the migration hasn't been applied to the connected project yet. */
export const MISSING_RPC_MESSAGE =
  "The live-game database functions aren't installed yet. Run " +
  "supabase/migrations/0002_live_multiplayer.sql in the Supabase SQL editor.";

/** Thrown when students can't be given an identity, so nobody can join. */
export const ANONYMOUS_DISABLED_MESSAGE =
  "Students can't sign in yet. Turn on Anonymous sign-ins in the Supabase " +
  "dashboard under Authentication → Sign In / Providers.";

export type SessionStatus = "waiting" | "active" | "paused" | "completed";
export type SessionPhase =
  | "lobby"
  | "question"
  | "reveal"
  | "leaderboard"
  | "finished";

/** Everything a device needs to render the game, straight from the server. */
export interface LiveState {
  found: boolean;
  sessionId: string;
  sessionCode: string;
  gameId: string;
  gameTitle: string;
  status: SessionStatus;
  phase: SessionPhase;
  currentQuestionIndex: number;
  questionCount: number;
  questionId: string | null;
  questionText: string | null;
  questionType: "multiple_choice" | "true_false" | "fill_blank" | "short_answer" | null;
  timeLimit: number | null;
  /** Fixed order, identical on every screen. Empty for free-text questions. */
  options: string[] | null;
  /** Withheld by the server until the reveal phase. */
  correctAnswer: string | null;
  /** This device's own result. Null until the reveal — see SubmitResult. */
  myAnswer: MyAnswerResult | null;
  questionStartedAt: string | null;
  phaseStartedAt: string | null;
  pausedAt: string | null;
  revealSeconds: number;
  serverNow: string;
}

export interface LivePlayer {
  id: string;
  sessionId: string;
  /** The anonymous (or teacher) auth user this player belongs to. */
  userId: string | null;
  displayName: string;
  avatarColor: string;
  score: number;
  correctCount: number;
  totalAnswered: number;
  streak: number;
  bestStreak: number;
  joinedAt: string;
}

/**
 * Deliberately says nothing about whether the answer was right.
 *
 * The server holds the outcome until the whole class reaches the reveal — see
 * migration 0006. Telling the device here would put the result one dev-tools
 * panel away, and would light up the student's own score fifteen seconds early.
 * The verdict arrives later, as `LiveState.myAnswer`.
 */
export interface SubmitResult {
  ok: boolean;
  error?: string;
  duplicate?: boolean;
  accepted?: boolean;
}

/** The caller's own result for the current question. Null until the reveal. */
export interface MyAnswerResult {
  selectedAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  speedBonus: number;
  streakBonus: number;
}

type PlayerRow = {
  id: string;
  session_id: string;
  user_id: string | null;
  display_name: string;
  avatar_color: string;
  score: number;
  correct_count: number;
  total_answered: number;
  streak: number;
  best_streak: number;
  joined_at: string;
};

function mapPlayer(row: PlayerRow): LivePlayer {
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id ?? null,
    displayName: row.display_name,
    avatarColor: row.avatar_color,
    score: row.score,
    correctCount: row.correct_count,
    totalAnswered: row.total_answered,
    streak: row.streak,
    bestStreak: row.best_streak,
    joinedAt: row.joined_at,
  };
}

function db() {
  const sb = getSupabase();
  if (!sb) throw new Error(NO_DB_MESSAGE);
  return sb;
}

/**
 * Gives this device a real identity before it touches the game.
 *
 * Students sign in anonymously: a genuine `auth.uid()` with no account, no
 * password and no school Google login, so row-level security can tell a teacher
 * from a student and one student from another while joining stays "type a code,
 * pick a name". A teacher already signed in keeps their own identity — hosting
 * from one tab and testing the student view in another still works.
 *
 * Returns the user id. Safe to call repeatedly; only the first call signs in.
 */
export async function ensureStudentIdentity(): Promise<string> {
  const sb = db();

  const { data: existing } = await sb.auth.getUser();
  if (existing.user) return existing.user.id;

  const { data, error } = await sb.auth.signInAnonymously();
  if (error) {
    if (/anonymous.*(disabled|not enabled)|signups? not allowed/i.test(error.message)) {
      throw new Error(ANONYMOUS_DISABLED_MESSAGE);
    }
    throw new Error(error.message);
  }
  if (!data.user) throw new Error(ANONYMOUS_DISABLED_MESSAGE);
  return data.user.id;
}

/**
 * Turns "function does not exist" into an instruction the teacher can act on.
 * Everything else passes through untouched.
 */
function translateRpcError(error: { message?: string; code?: string }): Error {
  const msg = error.message ?? "Database error";
  if (
    error.code === "PGRST202" ||
    /could not find the function|does not exist/i.test(msg)
  ) {
    return new Error(MISSING_RPC_MESSAGE);
  }
  return new Error(msg);
}

// ---------- session lifecycle ----------

/**
 * Finds the game's session that's still in play, or opens a new one.
 *
 * Reusing matters more than it looks: if the teacher refreshes the projector
 * mid-lesson, a fresh session would invalidate the code already written on the
 * board and drop every student who had joined.
 */
export async function getOrCreateSessionForGame(gameId: string): Promise<string> {
  const sb = db();

  const { data: existing, error: findErr } = await sb
    .from("sessions")
    .select("id")
    .eq("game_id", gameId)
    .in("status", ["waiting", "active", "paused"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (findErr) throw findErr;
  if (existing) return existing.id as string;

  // Codes are globally unique and never reused, so retry on the rare collision.
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data, error } = await sb
      .from("sessions")
      .insert({
        game_id: gameId,
        session_code: generateGameCode(),
        status: "waiting",
        phase: "lobby",
        mode: "live",
        auto_advance: true,
      })
      .select("id")
      .single();

    if (!error) return data.id as string;
    if (error.code !== "23505") throw error; // 23505 = unique violation
  }
  throw new Error("Couldn't create a game code. Please try again.");
}

/**
 * Looks up a session students typed a code for. Null when the code is unknown.
 *
 * Goes through an RPC rather than reading `sessions`, because students have no
 * direct access to that table — knowing the code is the only key they hold, and
 * the function hands back nothing but the session it opens.
 */
export async function findSessionByCode(
  code: string
): Promise<{ id: string; gameId: string; status: SessionStatus; phase: SessionPhase } | null> {
  const found = await rpc<{
    id: string;
    gameId: string;
    status: SessionStatus;
    phase: SessionPhase;
  } | null>("find_session_by_code", { p_code: code.trim().toUpperCase() });
  return found ?? null;
}

/** Abandons a session so the next host press starts a clean game with a new code. */
export async function closeSession(sessionId: string): Promise<void> {
  const sb = db();
  const { error } = await sb.rpc("end_session", { p_session_id: sessionId });
  if (error) throw translateRpcError(error);
}

// ---------- players ----------

export async function joinSession(
  sessionId: string,
  displayName: string
): Promise<LivePlayer> {
  const sb = db();
  const userId = await ensureStudentIdentity();
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const { data, error } = await sb
    .from("players")
    .insert({
      session_id: sessionId,
      user_id: userId,
      display_name: displayName.trim().slice(0, 24) || "Player",
      avatar_color: color,
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapPlayer(data as PlayerRow);
}

/**
 * This device's own player in a session, if it already has one.
 *
 * Identity is what makes a refresh safe: the Chromebook comes back as the same
 * anonymous user, finds the row it already owns, and rejoins with its score
 * instead of appearing on the leaderboard twice.
 */
export async function findMyPlayer(sessionId: string): Promise<LivePlayer | null> {
  const sb = db();
  const userId = await ensureStudentIdentity();
  const { data, error } = await sb
    .from("players")
    .select("*")
    .eq("session_id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapPlayer(data as PlayerRow) : null;
}

export async function getPlayer(playerId: string): Promise<LivePlayer | null> {
  const sb = db();
  const { data, error } = await sb
    .from("players")
    .select("*")
    .eq("id", playerId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapPlayer(data as PlayerRow) : null;
}

export async function listPlayers(sessionId: string): Promise<LivePlayer[]> {
  const sb = db();
  const { data, error } = await sb
    .from("players")
    .select("*")
    .eq("session_id", sessionId)
    .order("score", { ascending: false })
    .order("joined_at", { ascending: true });
  if (error) throw error;
  return (data as PlayerRow[]).map(mapPlayer);
}

/**
 * Who has already answered the question currently on screen. Fetched on every
 * question change so a projector refreshed mid-question shows a true count
 * rather than starting again from zero.
 */
export async function listAnsweredPlayerIds(
  sessionId: string,
  questionId: string
): Promise<string[]> {
  const sb = db();
  const { data, error } = await sb
    .from("answers")
    .select("player_id")
    .eq("session_id", sessionId)
    .eq("question_id", questionId);
  if (error) throw error;
  return (data ?? []).map((r) => r.player_id as string);
}

// ---------- state + transitions (all server-timed) ----------

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const sb = db();
  const { data, error } = await sb.rpc(name, args);
  if (error) throw translateRpcError(error);
  return data as T;
}

export function getLiveState(sessionId: string): Promise<LiveState> {
  return rpc<LiveState>("get_live_state", { p_session_id: sessionId });
}

/**
 * Advances the game only if the current phase's time is actually up. Safe to
 * call from anywhere, as often as you like — the check and the write happen
 * inside one locked transaction, so concurrent callers can't double-advance.
 */
export function advanceIfExpired(
  sessionId: string
): Promise<{ advanced: boolean; phase?: SessionPhase; reason?: string }> {
  return rpc("advance_if_expired", { p_session_id: sessionId });
}

/**
 * Whether the game moves itself on when the timer runs out. Read and written
 * straight on the sessions row rather than through an RPC: 0003's
 * sessions_owner_all policy already limits both to the teacher who owns the
 * game, and 0006 grants the column update.
 *
 * Only meaningful once 0006_audit_fixes.sql is applied — before that the flag
 * is stored but ignored, and the game always advances itself.
 */
export async function getAutoAdvance(sessionId: string): Promise<boolean> {
  const { data, error } = await db()
    .from("sessions")
    .select("auto_advance")
    .eq("id", sessionId)
    .single();
  if (error) throw translateRpcError(error);
  return data?.auto_advance ?? true;
}

export async function setAutoAdvance(
  sessionId: string,
  on: boolean
): Promise<void> {
  const { error } = await db()
    .from("sessions")
    .update({ auto_advance: on })
    .eq("id", sessionId);
  if (error) throw translateRpcError(error);
}

export function startSession(sessionId: string): Promise<LiveState> {
  return rpc<LiveState>("start_session", { p_session_id: sessionId });
}

export function pauseSession(sessionId: string): Promise<LiveState> {
  return rpc<LiveState>("pause_session", { p_session_id: sessionId });
}

export function resumeSession(sessionId: string): Promise<LiveState> {
  return rpc<LiveState>("resume_session", { p_session_id: sessionId });
}

export function skipPhase(sessionId: string): Promise<LiveState> {
  return rpc<LiveState>("skip_phase", { p_session_id: sessionId });
}

export function submitAnswer(
  playerId: string,
  questionId: string,
  selectedAnswer: string
): Promise<SubmitResult> {
  return rpc<SubmitResult>("submit_answer", {
    p_player_id: playerId,
    p_question_id: questionId,
    p_selected_answer: selectedAnswer,
  });
}

// ---------- realtime ----------

export interface SessionSubscription {
  onSessionChange?: () => void;
  onPlayersChange?: () => void;
  onAnswer?: (row: { player_id: string; question_id: string }) => void;
}

/**
 * Pushes phase changes, player joins, and incoming answers to this device.
 * Returns an unsubscribe function.
 *
 * Realtime is the fast path, not the only path — callers also poll, because a
 * dropped websocket on classroom wifi must never strand a student on a
 * question everyone else has moved past.
 */
export function subscribeToSession(
  sessionId: string,
  handlers: SessionSubscription
): () => void {
  const sb = getSupabase();
  if (!sb) return () => {};

  const channel: RealtimeChannel = sb
    .channel(`live:${sessionId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "sessions", filter: `id=eq.${sessionId}` },
      () => handlers.onSessionChange?.()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "players", filter: `session_id=eq.${sessionId}` },
      () => handlers.onPlayersChange?.()
    )
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "answers", filter: `session_id=eq.${sessionId}` },
      (payload) =>
        handlers.onAnswer?.(payload.new as { player_id: string; question_id: string })
    )
    .subscribe();

  return () => {
    sb.removeChannel(channel);
  };
}

// ---------- countdown math (shared by host and students) ----------

/**
 * Milliseconds to add to this device's clock to get the server's.
 * A student whose laptop is five minutes fast still counts down correctly.
 */
export function clockOffset(state: Pick<LiveState, "serverNow">): number {
  const server = Date.parse(state.serverNow);
  return Number.isNaN(server) ? 0 : server - Date.now();
}

/** Total seconds the current phase runs for. */
export function phaseSeconds(state: LiveState): number {
  if (state.phase === "question") return state.timeLimit ?? 0;
  if (state.phase === "reveal") return state.revealSeconds ?? 7;
  return 0;
}

/**
 * Seconds left in the current phase, from this device's own arithmetic.
 * While paused the clock is read as frozen at the moment the teacher hit pause.
 *
 * Clamped to the phase length at both ends, so the very first paint — before
 * the tick has run once — shows a full timer rather than a nonsense number.
 */
export function remainingSeconds(state: LiveState, offsetMs: number, nowMs: number): number {
  const total = phaseSeconds(state);
  if (!total) return 0;

  const now =
    state.status === "paused" && state.pausedAt
      ? Date.parse(state.pausedAt)
      : nowMs + offsetMs;

  let deadline: number;
  if (state.phase === "question") {
    if (!state.questionStartedAt) return total;
    deadline = Date.parse(state.questionStartedAt) + total * 1000;
  } else {
    if (!state.phaseStartedAt) return total;
    deadline = Date.parse(state.phaseStartedAt) + total * 1000;
  }

  return Math.min(total, Math.max(0, Math.ceil((deadline - now) / 1000)));
}

/** Fraction of the phase still remaining, for timer bars. */
export function remainingFraction(state: LiveState, offsetMs: number, nowMs: number): number {
  const total = phaseSeconds(state);
  if (!total) return 0;
  return remainingSeconds(state, offsetMs, nowMs) / total;
}

/** A/B/C/D — a second, colour-blind-safe signal alongside the option colours. */
export const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"] as const;
