// ============================================================
// Mastery Arcade — data access layer
// ============================================================
// Mirrors the backend API surface recovered from the previous build
// (docs/CONVEX_API_SURFACE.md). Every function talks to Supabase when
// NEXT_PUBLIC_SUPABASE_URL / _PUBLISHABLE_KEY are set, and falls back to
// the in-memory demo data otherwise, so the app stays testable without
// a backend — the same demo-mode behavior the app has always had.

import { getSupabase } from "./supabase";
import { DEMO_GAMES, DEMO_QUESTIONS, DEMO_CONCEPTS } from "./demo-data";
import type { Game, Question, Concept } from "@/types";

// ---------- row mappers (snake_case DB → camelCase app types) ----------

type GameRow = {
  id: string;
  teacher_id: string | null;
  title: string;
  description: string | null;
  status: Game["status"];
  mode: Game["mode"];
  concept_tags: string[];
  play_count: number;
  avg_accuracy: number | null;
  created_at: string;
  updated_at: string;
  questions?: { count: number }[];
};

function mapGame(row: GameRow): Game {
  return {
    id: row.id,
    teacherId: row.teacher_id ?? "demo-teacher",
    title: row.title,
    description: row.description ?? undefined,
    status: row.status,
    mode: row.mode,
    questionCount: row.questions?.[0]?.count ?? 0,
    conceptTags: row.concept_tags ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    playCount: row.play_count,
    avgAccuracy: row.avg_accuracy ?? undefined,
  };
}

type QuestionRow = {
  id: string;
  game_id: string;
  concept_id: string | null;
  type: Question["type"];
  question_text: string;
  correct_answer: string;
  distractors: string[];
  concept_tag: string | null;
  difficulty: Question["difficulty"];
  time_limit: number;
  points: number;
  order: number;
};

function mapQuestion(row: QuestionRow): Question {
  return {
    id: row.id,
    gameId: row.game_id,
    conceptId: row.concept_id ?? undefined,
    type: row.type,
    questionText: row.question_text,
    correctAnswer: row.correct_answer,
    distractors: row.distractors ?? [],
    conceptTag: row.concept_tag ?? undefined,
    difficulty: row.difficulty,
    timeLimit: row.time_limit,
    points: row.points,
    order: row.order,
  };
}

// ---------- games ----------

export async function listGames(): Promise<Game[]> {
  const sb = getSupabase();
  if (!sb) return DEMO_GAMES;
  const { data, error } = await sb
    .from("games")
    .select("*, questions(count)")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as GameRow[]).map(mapGame);
}

export async function getGame(id: string): Promise<Game | null> {
  const sb = getSupabase();
  if (!sb) return DEMO_GAMES.find((g) => g.id === id) ?? null;
  const { data, error } = await sb
    .from("games")
    .select("*, questions(count)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapGame(data as GameRow) : null;
}

export async function createGame(input: {
  title: string;
  description?: string;
  conceptTags?: string[];
  mode?: Game["mode"];
}): Promise<Game> {
  const sb = getSupabase();
  if (!sb) {
    // demo mode: not persisted
    const now = new Date().toISOString();
    return {
      id: `demo-${Date.now()}`,
      teacherId: "demo-teacher",
      title: input.title,
      description: input.description,
      status: "draft",
      mode: input.mode ?? "both",
      questionCount: 0,
      conceptTags: input.conceptTags ?? [],
      createdAt: now,
      updatedAt: now,
      playCount: 0,
    };
  }
  const { data, error } = await sb
    .from("games")
    .insert({
      title: input.title,
      description: input.description ?? null,
      concept_tags: input.conceptTags ?? [],
      mode: input.mode ?? "both",
    })
    .select()
    .single();
  if (error) throw error;
  return mapGame(data as GameRow);
}

export async function updateGame(
  id: string,
  patch: Partial<Pick<Game, "title" | "description" | "status" | "mode" | "conceptTags">>
): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb
    .from("games")
    .update({
      ...(patch.title !== undefined && { title: patch.title }),
      ...(patch.description !== undefined && { description: patch.description }),
      ...(patch.status !== undefined && { status: patch.status }),
      ...(patch.mode !== undefined && { mode: patch.mode }),
      ...(patch.conceptTags !== undefined && { concept_tags: patch.conceptTags }),
    })
    .eq("id", id);
  if (error) throw error;
}

export async function removeGame(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("games").delete().eq("id", id);
  if (error) throw error;
}

// ---------- questions ----------

export async function listQuestionsByGame(gameId: string): Promise<Question[]> {
  const sb = getSupabase();
  if (!sb) return DEMO_QUESTIONS.filter((q) => q.gameId === gameId);
  const { data, error } = await sb
    .from("questions")
    .select("*")
    .eq("game_id", gameId)
    .order("order", { ascending: true });
  if (error) throw error;
  return (data as QuestionRow[]).map(mapQuestion);
}

export async function bulkCreateQuestions(
  gameId: string,
  questions: Omit<Question, "id" | "gameId">[]
): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("questions").insert(
    questions.map((q, i) => ({
      game_id: gameId,
      concept_id: q.conceptId ?? null,
      type: q.type,
      question_text: q.questionText,
      correct_answer: q.correctAnswer,
      distractors: q.distractors,
      concept_tag: q.conceptTag ?? null,
      difficulty: q.difficulty,
      time_limit: q.timeLimit,
      points: q.points,
      order: q.order ?? i,
    }))
  );
  if (error) throw error;
}

export async function updateQuestion(
  id: string,
  patch: Partial<Omit<Question, "id" | "gameId">>
): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb
    .from("questions")
    .update({
      ...(patch.questionText !== undefined && { question_text: patch.questionText }),
      ...(patch.correctAnswer !== undefined && { correct_answer: patch.correctAnswer }),
      ...(patch.distractors !== undefined && { distractors: patch.distractors }),
      ...(patch.difficulty !== undefined && { difficulty: patch.difficulty }),
      ...(patch.timeLimit !== undefined && { time_limit: patch.timeLimit }),
      ...(patch.points !== undefined && { points: patch.points }),
      ...(patch.type !== undefined && { type: patch.type }),
      ...(patch.order !== undefined && { order: patch.order }),
    })
    .eq("id", id);
  if (error) throw error;
}

export async function removeQuestion(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("questions").delete().eq("id", id);
  if (error) throw error;
}

// ---------- dashboard ----------

export interface DashboardStats {
  activeGames: number;
  totalStudents: number;
  avgAccuracy: number | null;
  gamesPlayed: number;
  conceptsToReteach: { concept: string; accuracy: number }[];
  isDemo: boolean;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const sb = getSupabase();
  if (!sb) {
    const { DEMO_ANALYTICS, DEMO_PLAYERS } = await import("./demo-data");
    return {
      activeGames: DEMO_GAMES.filter((g) => g.status === "ready" || g.status === "live").length,
      totalStudents: DEMO_PLAYERS.length,
      avgAccuracy: DEMO_ANALYTICS.avgAccuracy,
      gamesPlayed: DEMO_GAMES.reduce((s, g) => s + g.playCount, 0),
      conceptsToReteach: DEMO_ANALYTICS.conceptBreakdown.filter((c) => c.accuracy < 75),
      isDemo: true,
    };
  }
  const [games, players, answers] = await Promise.all([
    sb.from("games").select("status, play_count"),
    sb.from("players").select("id", { count: "exact", head: true }),
    sb.from("answers").select("is_correct"),
  ]);
  if (games.error) throw games.error;
  const answerRows = (answers.data ?? []) as { is_correct: boolean }[];
  return {
    activeGames: (games.data ?? []).filter((g) => g.status === "ready" || g.status === "live").length,
    totalStudents: players.count ?? 0,
    avgAccuracy: answerRows.length
      ? Math.round((answerRows.filter((a) => a.is_correct).length / answerRows.length) * 100)
      : null,
    gamesPlayed: (games.data ?? []).reduce((s, g) => s + (g.play_count ?? 0), 0),
    conceptsToReteach: [], // real concept analytics land with sessions (Phase 3)
    isDemo: false,
  };
}

// ---------- concepts ----------

export async function listConceptsByGame(gameId: string): Promise<Concept[]> {
  const sb = getSupabase();
  if (!sb) return DEMO_CONCEPTS.filter((c) => c.gameId === gameId);
  const { data, error } = await sb
    .from("concepts")
    .select("*")
    .eq("game_id", gameId);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    gameId: row.game_id,
    term: row.term,
    definition: row.definition,
    tags: row.tags ?? [],
    examples: row.examples ?? [],
  }));
}

export async function bulkCreateConcepts(
  gameId: string,
  concepts: Omit<Concept, "id" | "gameId">[]
): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("concepts").insert(
    concepts.map((c) => ({
      game_id: gameId,
      term: c.term,
      definition: c.definition,
      tags: c.tags ?? [],
      examples: c.examples ?? [],
    }))
  );
  if (error) throw error;
}
