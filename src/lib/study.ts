// ============================================================
// Mastery Arcade — study plans, activities, and the gradebook
// ============================================================
// What a student does with the concepts they just got wrong, and what the
// teacher can see about it.
//
// The matching SQL lives in supabase/migrations/0005_study_plans.sql.
//
// One deliberate asymmetry worth knowing: the retry quiz is marked by the
// server, the same way live gameplay is, so its score means something in the
// gradebook. Flashcards and matching hand the answers to the device — you
// can't study a flashcard whose back is hidden — so they record completion
// rather than a trustworthy score.

import { getSupabase } from "./supabase/client";

export type StudyMode =
  | "retry_quiz"
  | "flashcards"
  | "matching"
  | "fill_blank"
  | "connections"
  | "jeopardy"
  | "crossword";

export type ActivityStatus = "pending" | "in_progress" | "completed";

export interface RetryQuestion {
  questionId: string;
  questionText: string;
  conceptTag: string | null;
  /** Fixed order from the server. The correct answer is not marked. */
  options: string[];
}

export interface Flashcard {
  front: string;
  back: string;
  tag: string | null;
}

export interface MatchPair {
  term: string;
  definition: string;
}

export interface StudyActivity {
  id: string;
  mode: StudyMode;
  status: ActivityStatus;
  score: number | null;
  maxScore: number | null;
  attempts: number;
  payload: {
    questions?: RetryQuestion[];
    cards?: Flashcard[];
    pairs?: MatchPair[];
  };
  startedAt: string | null;
  completedAt: string | null;
}

export interface StudyPlan {
  found: boolean;
  error?: string;
  planId: string;
  playerId: string;
  gameId: string;
  gameTitle: string;
  weakConcepts: string[];
  masteryScore: number;
  player: {
    displayName: string;
    avatarColor: string;
    score: number;
    correctCount: number;
    totalAnswered: number;
    bestStreak: number;
  };
  activities: StudyActivity[];
}

export interface StudentAnswer {
  questionText: string;
  conceptTag: string | null;
  selected: string;
  correctAnswer: string;
  isCorrect: boolean;
  timeMs: number;
  pointsEarned: number;
}

export interface StudentDetail {
  found: boolean;
  error?: string;
  player: {
    id: string;
    displayName: string;
    avatarColor: string;
    score: number;
    correctCount: number;
    totalAnswered: number;
    bestStreak: number;
    joinedAt: string;
  };
  answers: StudentAnswer[];
  /** Exactly what this student sees on their own study plan screen. */
  studyPlan: StudyPlan;
}

export interface GradebookRow {
  playerId: string;
  displayName: string;
  avatarColor: string;
  score: number;
  correctCount: number;
  totalAnswered: number;
  bestStreak: number;
  sessionId: string;
  playedAt: string | null;
  accuracy: number | null;
  weakConcepts: string[];
  activities: Partial<
    Record<StudyMode, { status: ActivityStatus; score: number | null; maxScore: number | null }>
  >;
}

export interface Gradebook {
  found: boolean;
  error?: string;
  gameId: string;
  gameTitle: string;
  rows: GradebookRow[];
}

export const MISSING_STUDY_RPC =
  "The study-plan database functions aren't installed yet. Run " +
  "supabase/migrations/0005_study_plans.sql in the Supabase SQL editor.";

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const sb = getSupabase();
  if (!sb) throw new Error("No database connected.");
  const { data, error } = await sb.rpc(name, args);
  if (error) {
    if (error.code === "PGRST202" || /could not find the function/i.test(error.message)) {
      throw new Error(MISSING_STUDY_RPC);
    }
    throw new Error(error.message);
  }
  return data as T;
}

/** The student's own plan. Built on first open if the game predates this feature. */
export function getStudyPlan(playerId: string): Promise<StudyPlan> {
  return rpc<StudyPlan>("get_study_plan", { p_player_id: playerId });
}

export function startActivity(activityId: string): Promise<{ ok: boolean; error?: string }> {
  return rpc("start_activity", { p_activity_id: activityId });
}

export function completeActivity(
  activityId: string,
  score: number,
  maxScore: number
): Promise<{ ok: boolean; error?: string }> {
  return rpc("complete_activity", {
    p_activity_id: activityId,
    p_score: score,
    p_max_score: maxScore,
  });
}

/** Server-marked, like live gameplay — the browser never decides. */
export function gradeRetryAnswer(
  activityId: string,
  questionId: string,
  selected: string
): Promise<{ ok: boolean; isCorrect?: boolean; correctAnswer?: string; error?: string }> {
  return rpc("grade_retry_answer", {
    p_activity_id: activityId,
    p_question_id: questionId,
    p_selected: selected,
  });
}

// ---------- teacher ----------

/** Read-only. There is no teacher-side function that can answer as a student. */
export function getStudentDetail(playerId: string): Promise<StudentDetail> {
  return rpc<StudentDetail>("get_student_detail", { p_player_id: playerId });
}

export function getGradebook(gameId: string): Promise<Gradebook> {
  return rpc<Gradebook>("get_gradebook", { p_game_id: gameId });
}

// ---------- presentation helpers ----------

export const MODE_META: Record<
  StudyMode,
  { label: string; icon: string; blurb: string; built: boolean }
> = {
  retry_quiz: {
    label: "Retry Quiz",
    icon: "🔄",
    blurb: "Try the questions you missed again",
    built: true,
  },
  flashcards: {
    label: "Flashcards",
    icon: "🃏",
    blurb: "Review the key terms",
    built: true,
  },
  matching: {
    label: "Matching",
    icon: "🔗",
    blurb: "Match concepts to their definitions",
    built: true,
  },
  fill_blank: {
    label: "Fill in the Blank",
    icon: "✏️",
    blurb: "Complete the sentences",
    built: false,
  },
  connections: {
    label: "Connections",
    icon: "🧩",
    blurb: "Group related concepts",
    built: false,
  },
  jeopardy: {
    label: "Jeopardy",
    icon: "🎲",
    blurb: "Category-based review",
    built: false,
  },
  crossword: {
    label: "Crossword",
    icon: "📝",
    blurb: "Vocabulary puzzle",
    built: false,
  },
};

/**
 * Deterministic shuffle from a seed string — same input, same order, every
 * render and every device. The live game learned this lesson the hard way:
 * options that reshuffle while you read them are unusable.
 */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rand = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return Math.abs(h) / 2147483647;
  };
  return items
    .map((value) => ({ value, k: rand() }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.value);
}
