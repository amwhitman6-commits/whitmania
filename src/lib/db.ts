// ============================================================
// Mastery Arcade — data access layer
// ============================================================
// Mirrors the backend API surface recovered from the previous build
// (docs/CONVEX_API_SURFACE.md). Every function talks to Supabase when
// NEXT_PUBLIC_SUPABASE_URL / _PUBLISHABLE_KEY are set, and falls back to
// the in-memory demo data otherwise, so the app stays testable without
// a backend — the same demo-mode behavior the app has always had.

import { currentUserId, getSupabase } from "./supabase/client";
import { DEMO_GAMES, DEMO_QUESTIONS, DEMO_CONCEPTS } from "./demo-data";
import type { Game, Question, Concept } from "@/types";
import type { GeneratedConcept, GeneratedQuestion } from "./generation-types";

/**
 * The signed-in teacher, for rows that record an owner.
 *
 * `games.teacher_id` also defaults to `auth.uid()` in the database, so this is
 * belt and braces — but it fails here, with a sentence a teacher can act on,
 * rather than as a row-level-security rejection further down.
 */
async function requireTeacherId(): Promise<string> {
  const id = await currentUserId();
  if (!id) throw new Error("You're signed out. Sign in again to save this game.");
  return id;
}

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
    // Every real row has an owner once 0003_auth_and_rls.sql has run; the
    // fallback only covers rows written before it.
    teacherId: row.teacher_id ?? "",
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
      teacher_id: await requireTeacherId(),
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
      ...(patch.conceptTag !== undefined && { concept_tag: patch.conceptTag }),
      ...(patch.conceptId !== undefined && { concept_id: patch.conceptId }),
    })
    .eq("id", id);
  if (error) throw error;
}

/** Temp id prefix for questions added in the editor but not yet saved. */
export const NEW_QUESTION_PREFIX = "new:";

/**
 * Persists the editor's whole question list for a game in one go: deletes
 * questions the teacher removed, updates the ones they changed, inserts the ones
 * they added, and renumbers everything to match on-screen order.
 * Returns the freshly reloaded list so the UI shows real database ids.
 */
export async function saveQuestions(
  gameId: string,
  questions: Question[]
): Promise<Question[]> {
  const sb = getSupabase();
  if (!sb) throw new Error("No database connected. Add your Supabase details to .env.local.");

  const { data: existingRows, error: fetchErr } = await sb
    .from("questions")
    .select("id")
    .eq("game_id", gameId);
  if (fetchErr) throw fetchErr;

  const keptIds = new Set(
    questions.filter((q) => !q.id.startsWith(NEW_QUESTION_PREFIX)).map((q) => q.id)
  );
  const removedIds = (existingRows ?? []).map((r) => r.id).filter((id) => !keptIds.has(id));

  if (removedIds.length) {
    const { error } = await sb.from("questions").delete().in("id", removedIds);
    if (error) throw error;
  }

  const toInsert = questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => q.id.startsWith(NEW_QUESTION_PREFIX));
  if (toInsert.length) {
    const { error } = await sb.from("questions").insert(
      toInsert.map(({ q, i }) => ({
        game_id: gameId,
        type: q.type,
        question_text: q.questionText,
        correct_answer: q.correctAnswer,
        distractors: q.distractors.filter(Boolean),
        concept_tag: q.conceptTag || null,
        difficulty: q.difficulty,
        time_limit: q.timeLimit,
        points: q.points,
        order: i,
      }))
    );
    if (error) throw error;
  }

  const toUpdate = questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => !q.id.startsWith(NEW_QUESTION_PREFIX));
  for (const { q, i } of toUpdate) {
    const { error } = await sb
      .from("questions")
      .update({
        type: q.type,
        question_text: q.questionText,
        correct_answer: q.correctAnswer,
        distractors: q.distractors.filter(Boolean),
        concept_tag: q.conceptTag || null,
        difficulty: q.difficulty,
        time_limit: q.timeLimit,
        points: q.points,
        order: i,
      })
      .eq("id", q.id);
    if (error) throw error;
  }

  return listQuestionsByGame(gameId);
}

export async function removeQuestion(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("questions").delete().eq("id", id);
  if (error) throw error;
}

// ---------- create game (full save) ----------

/**
 * Saves a generated game in one shot: the game, its concepts, its questions,
 * and the source material (kept so questions can be regenerated later).
 * Returns the new game id.
 */
export async function saveGeneratedGame(input: {
  title: string;
  description?: string;
  concepts: GeneratedConcept[];
  questions: GeneratedQuestion[];
  sourceContent?: string;
  sourceFileName?: string;
  defaultTimeLimit?: number;
}): Promise<string> {
  const sb = getSupabase();
  if (!sb) throw new Error("No database connected. Add your Supabase details to .env.local.");

  const conceptTags = Array.from(
    new Set(input.questions.map((q) => q.conceptTag).filter((t): t is string => Boolean(t)))
  ).slice(0, 8);

  const { data: game, error: gameErr } = await sb
    .from("games")
    .insert({
      teacher_id: await requireTeacherId(),
      title: input.title,
      description: input.description ?? null,
      status: "ready",
      mode: "both",
      concept_tags: conceptTags,
    })
    .select()
    .single();
  if (gameErr) throw gameErr;
  const gameId = (game as GameRow).id;

  // Concepts first, so questions can point at them
  const conceptIdByTerm = new Map<string, string>();
  if (input.concepts.length) {
    const { data: rows, error } = await sb
      .from("concepts")
      .insert(
        input.concepts.map((c) => ({
          game_id: gameId,
          term: c.term,
          definition: c.definition,
          tags: c.tags ?? [],
        }))
      )
      .select("id, term");
    if (error) throw error;
    for (const row of rows ?? []) conceptIdByTerm.set(row.term.toLowerCase(), row.id);
  }

  const timeLimit = input.defaultTimeLimit ?? 15;
  const { error: qErr } = await sb.from("questions").insert(
    input.questions.map((q, i) => ({
      game_id: gameId,
      concept_id: q.conceptTag ? conceptIdByTerm.get(q.conceptTag.toLowerCase()) ?? null : null,
      type: q.type,
      question_text: q.questionText,
      correct_answer: q.correctAnswer,
      distractors: q.distractors,
      concept_tag: q.conceptTag ?? null,
      difficulty: q.difficulty,
      time_limit: timeLimit,
      // 1000 is a normal question. submit_answer scores from this value, so
      // 2000 here really is worth double — see 0006_audit_fixes.sql (F2).
      points: 1000,
      order: i,
    }))
  );
  if (qErr) throw qErr;

  if (input.sourceContent) {
    // Best-effort: losing the source copy shouldn't fail the whole save
    await sb.from("source_documents").insert({
      game_id: gameId,
      file_name: input.sourceFileName ?? null,
      file_type: input.sourceFileName?.split(".").pop() ?? "text",
      content: input.sourceContent.slice(0, 200_000),
    });
  }

  return gameId;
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
  const [games, players, answers, concepts] = await Promise.all([
    sb.from("games").select("status, play_count"),
    // One student who plays three games has three player rows. Counting rows
    // reported them as three students; we count the people instead.
    sb.from("players").select("id, user_id"),
    sb.from("answers").select("is_correct"),
    conceptAccuracy(sb),
  ]);
  if (games.error) throw games.error;
  const answerRows = (answers.data ?? []) as { is_correct: boolean }[];

  const playerRows = (players.data ?? []) as { id: string; user_id: string | null }[];
  const people = new Set(
    // Rows from before accounts existed have no user_id and can't be linked to
    // a person, so each one still counts once — same as the old behaviour for
    // old data, correct for everything recorded since.
    playerRows.map((p) => p.user_id ?? `anonymous-row:${p.id}`)
  );

  return {
    activeGames: (games.data ?? []).filter((g) => g.status === "ready" || g.status === "live").length,
    totalStudents: people.size,
    avgAccuracy: answerRows.length
      ? Math.round((answerRows.filter((a) => a.is_correct).length / answerRows.length) * 100)
      : null,
    gamesPlayed: (games.data ?? []).reduce((s, g) => s + (g.play_count ?? 0), 0),
    conceptsToReteach: concepts.filter((c) => c.accuracy < RETEACH_THRESHOLD),
    isDemo: false,
  };
}

/**
 * Concepts a class is struggling with, across everything this teacher has run.
 * Below this, a concept is worth revisiting rather than moving past.
 */
export const RETEACH_THRESHOLD = 70;

/**
 * Accuracy per concept over all of the teacher's questions, worst first.
 *
 * Row-level security does the filtering: 0003 limits questions and answers to
 * games this teacher owns, so an unfiltered select is already their data only.
 */
async function conceptAccuracy(
  sb: NonNullable<ReturnType<typeof getSupabase>>
): Promise<{ concept: string; accuracy: number }[]> {
  const { data: questionRows, error: qErr } = await sb
    .from("questions")
    .select("id, concept_tag")
    .not("concept_tag", "is", null);
  if (qErr) throw qErr;
  if (!questionRows?.length) return [];

  const conceptOf = new Map<string, string>(
    questionRows.map((q) => [q.id as string, q.concept_tag as string])
  );

  const { data: answerRows, error: aErr } = await sb
    .from("answers")
    .select("question_id, is_correct")
    .in("question_id", [...conceptOf.keys()]);
  if (aErr) throw aErr;
  if (!answerRows?.length) return [];

  const byConcept = new Map<string, { correct: number; total: number }>();
  for (const a of answerRows) {
    const concept = conceptOf.get(a.question_id as string);
    if (!concept) continue;
    const s = byConcept.get(concept) ?? { correct: 0, total: 0 };
    s.total += 1;
    if (a.is_correct) s.correct += 1;
    byConcept.set(concept, s);
  }

  return [...byConcept.entries()]
    .map(([concept, s]) => ({ concept, accuracy: Math.round((s.correct / s.total) * 100) }))
    .sort((a, b) => a.accuracy - b.accuracy);
}

// ---------- per-game analytics ----------

export interface GameAnalytics {
  conceptBreakdown: { concept: string; accuracy: number }[];
  mostMissed: { questionText: string; missRate: number }[];
  totalAnswers: number;
  avgAccuracy: number | null;
}

/** Computes accuracy stats from real gameplay. Empty until students actually play. */
export async function getGameAnalytics(gameId: string): Promise<GameAnalytics> {
  const empty: GameAnalytics = {
    conceptBreakdown: [],
    mostMissed: [],
    totalAnswers: 0,
    avgAccuracy: null,
  };
  const sb = getSupabase();
  if (!sb) return empty;

  const { data: questionRows, error: qErr } = await sb
    .from("questions")
    .select("id, question_text, concept_tag")
    .eq("game_id", gameId);
  if (qErr) throw qErr;
  if (!questionRows?.length) return empty;

  const { data: answerRows, error: aErr } = await sb
    .from("answers")
    .select("question_id, is_correct")
    .in(
      "question_id",
      questionRows.map((q) => q.id)
    );
  if (aErr) throw aErr;
  if (!answerRows?.length) return empty;

  const byQuestion = new Map<string, { correct: number; total: number }>();
  for (const a of answerRows) {
    const stat = byQuestion.get(a.question_id) ?? { correct: 0, total: 0 };
    stat.total += 1;
    if (a.is_correct) stat.correct += 1;
    byQuestion.set(a.question_id, stat);
  }

  const byConcept = new Map<string, { correct: number; total: number }>();
  const missed: { questionText: string; missRate: number }[] = [];

  for (const q of questionRows) {
    const stat = byQuestion.get(q.id);
    if (!stat) continue;
    if (q.concept_tag) {
      const c = byConcept.get(q.concept_tag) ?? { correct: 0, total: 0 };
      c.correct += stat.correct;
      c.total += stat.total;
      byConcept.set(q.concept_tag, c);
    }
    missed.push({
      questionText: q.question_text,
      missRate: Math.round(((stat.total - stat.correct) / stat.total) * 100),
    });
  }

  const totalCorrect = answerRows.filter((a) => a.is_correct).length;

  return {
    conceptBreakdown: [...byConcept.entries()]
      .map(([concept, s]) => ({ concept, accuracy: Math.round((s.correct / s.total) * 100) }))
      .sort((a, b) => a.accuracy - b.accuracy),
    mostMissed: missed.filter((m) => m.missRate > 0).sort((a, b) => b.missRate - a.missRate).slice(0, 5),
    totalAnswers: answerRows.length,
    avgAccuracy: Math.round((totalCorrect / answerRows.length) * 100),
  };
}

// ---------- teacher-wide analytics ----------

export interface TeacherAnalytics {
  totalStudents: number;
  totalAnswers: number;
  avgAccuracy: number | null;
  avgScore: number;
  gamesPlayed: number;
  conceptBreakdown: { concept: string; accuracy: number }[];
  scoreDistribution: { range: string; count: number }[];
  mostMissed: {
    questionId: string;
    questionText: string;
    correctAnswer: string;
    conceptTag: string | null;
    missRate: number;
  }[];
  students: {
    key: string;
    displayName: string;
    avatarColor: string;
    accuracy: number;
    score: number;
  }[];
  /** F4: time_ms has been recorded since 0002 and never shown until now. */
  avgSecondsPerAnswer: number | null;
  totalMinutesOnTask: number;
}

const EMPTY_TEACHER_ANALYTICS: TeacherAnalytics = {
  totalStudents: 0,
  totalAnswers: 0,
  avgAccuracy: null,
  avgScore: 0,
  gamesPlayed: 0,
  conceptBreakdown: [],
  scoreDistribution: [],
  mostMissed: [],
  students: [],
  avgSecondsPerAnswer: null,
  totalMinutesOnTask: 0,
};

/**
 * Everything the Analytics page shows, from real gameplay.
 *
 * Replaces the DEMO_ANALYTICS import the page used to render even against a
 * live database (DB_AUDIT F6). Returns zeroes rather than throwing when no one
 * has played yet, so the page can say so honestly.
 *
 * Scoping is row-level security's job: 0003 restricts every table below to
 * games this teacher owns.
 */
export async function getTeacherAnalytics(): Promise<TeacherAnalytics> {
  const sb = getSupabase();
  if (!sb) return EMPTY_TEACHER_ANALYTICS;

  const [questionsRes, answersRes, playersRes, gamesRes] = await Promise.all([
    sb.from("questions").select("id, question_text, correct_answer, concept_tag"),
    sb.from("answers").select("question_id, player_id, is_correct, time_ms"),
    sb.from("players").select("id, user_id, display_name, avatar_color, score"),
    sb.from("games").select("play_count"),
  ]);
  if (questionsRes.error) throw questionsRes.error;
  if (answersRes.error) throw answersRes.error;
  if (playersRes.error) throw playersRes.error;

  const questions = (questionsRes.data ?? []) as {
    id: string;
    question_text: string;
    correct_answer: string;
    concept_tag: string | null;
  }[];
  const answers = (answersRes.data ?? []) as {
    question_id: string;
    player_id: string;
    is_correct: boolean;
    time_ms: number;
  }[];
  const players = (playersRes.data ?? []) as {
    id: string;
    user_id: string | null;
    display_name: string;
    avatar_color: string;
    score: number;
  }[];

  const gamesPlayed = (gamesRes.data ?? []).reduce(
    (s, g) => s + ((g as { play_count: number | null }).play_count ?? 0),
    0
  );

  if (!answers.length) {
    return {
      ...EMPTY_TEACHER_ANALYTICS,
      totalStudents: countPeople(players),
      gamesPlayed,
    };
  }

  // Per question, then rolled up per concept.
  const byQuestion = new Map<string, { correct: number; total: number }>();
  for (const a of answers) {
    const s = byQuestion.get(a.question_id) ?? { correct: 0, total: 0 };
    s.total += 1;
    if (a.is_correct) s.correct += 1;
    byQuestion.set(a.question_id, s);
  }

  const byConcept = new Map<string, { correct: number; total: number }>();
  const missed: TeacherAnalytics["mostMissed"] = [];
  for (const q of questions) {
    const s = byQuestion.get(q.id);
    if (!s) continue;
    if (q.concept_tag) {
      const c = byConcept.get(q.concept_tag) ?? { correct: 0, total: 0 };
      c.correct += s.correct;
      c.total += s.total;
      byConcept.set(q.concept_tag, c);
    }
    missed.push({
      questionId: q.id,
      questionText: q.question_text,
      correctAnswer: q.correct_answer,
      conceptTag: q.concept_tag,
      missRate: Math.round(((s.total - s.correct) / s.total) * 100),
    });
  }

  // Per student. A person who played three games has three player rows, so
  // their answers and score are added together under one entry.
  const byPerson = new Map<
    string,
    { displayName: string; avatarColor: string; correct: number; total: number; score: number }
  >();
  const personOfPlayer = new Map<string, string>();
  for (const p of players) {
    const key = p.user_id ?? `anonymous-row:${p.id}`;
    personOfPlayer.set(p.id, key);
    const entry = byPerson.get(key) ?? {
      displayName: p.display_name,
      avatarColor: p.avatar_color,
      correct: 0,
      total: 0,
      score: 0,
    };
    entry.score += p.score;
    byPerson.set(key, entry);
  }
  for (const a of answers) {
    const key = personOfPlayer.get(a.player_id);
    if (!key) continue;
    const entry = byPerson.get(key);
    if (!entry) continue;
    entry.total += 1;
    if (a.is_correct) entry.correct += 1;
  }

  const totalCorrect = answers.filter((a) => a.is_correct).length;
  const totalMs = answers.reduce((s, a) => s + (a.time_ms ?? 0), 0);

  return {
    totalStudents: byPerson.size,
    totalAnswers: answers.length,
    avgAccuracy: Math.round((totalCorrect / answers.length) * 100),
    avgScore: byPerson.size
      ? Math.round([...byPerson.values()].reduce((s, p) => s + p.score, 0) / byPerson.size)
      : 0,
    gamesPlayed,
    conceptBreakdown: [...byConcept.entries()]
      .map(([concept, s]) => ({ concept, accuracy: Math.round((s.correct / s.total) * 100) }))
      .sort((a, b) => a.accuracy - b.accuracy),
    scoreDistribution: bucketScores([...byPerson.values()].map((p) => p.score)),
    mostMissed: missed
      .filter((m) => m.missRate > 0)
      .sort((a, b) => b.missRate - a.missRate)
      .slice(0, 5),
    students: [...byPerson.entries()]
      .filter(([, p]) => p.total > 0)
      .map(([key, p]) => ({
        key,
        displayName: p.displayName,
        avatarColor: p.avatarColor,
        accuracy: Math.round((p.correct / p.total) * 100),
        score: p.score,
      }))
      .sort((a, b) => b.accuracy - a.accuracy),
    avgSecondsPerAnswer: Math.round((totalMs / answers.length / 1000) * 10) / 10,
    totalMinutesOnTask: Math.round(totalMs / 60000),
  };
}

function countPeople(players: { id: string; user_id: string | null }[]): number {
  return new Set(players.map((p) => p.user_id ?? `anonymous-row:${p.id}`)).size;
}

/** Fixed 1000-point buckets — the same scale submit_answer now scores on. */
function bucketScores(scores: number[]): { range: string; count: number }[] {
  const buckets = [
    { range: "0-1000", min: 0, max: 1000 },
    { range: "1000-2000", min: 1000, max: 2000 },
    { range: "2000-3000", min: 2000, max: 3000 },
    { range: "3000-4000", min: 3000, max: 4000 },
    { range: "4000+", min: 4000, max: Infinity },
  ];
  return buckets.map((b) => ({
    range: b.range,
    count: scores.filter((s) => s >= b.min && s < b.max).length,
  }));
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

// ---------- sharing ----------
// A share code is a capability: whoever holds it can look the game up and take
// a copy, and nobody else can see it at all. The games table stays closed even
// to signed-in teachers who aren't the owner — recipients come through the
// security-definer functions below, never through a widened table policy.

export interface SharedGamePreview {
  id: string;
  title: string;
  description: string | null;
  conceptTags: string[];
  questionCount: number;
  ownerName: string;
}

/** Turn sharing on (or return the existing code). Owner only. */
export async function shareGame(gameId: string): Promise<string> {
  const sb = getSupabase();
  if (!sb) return "DEMOCODE";
  const { data, error } = await sb.rpc("share_game", { p_game_id: gameId });
  if (error) throw error;
  return data as string;
}

/** Revoke sharing. Every link already handed out stops working immediately. */
export async function unshareGame(gameId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.rpc("unshare_game", { p_game_id: gameId });
  if (error) throw error;
}

/** What a recipient sees before deciding to take a copy. */
export async function getSharedGame(
  code: string
): Promise<SharedGamePreview | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc("get_shared_game", { p_code: code });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    conceptTags: row.concept_tags ?? [],
    questionCount: Number(row.question_count ?? 0),
    ownerName: row.owner_name ?? "A teacher",
  };
}

/** Copy a shared game into your own library. Returns the new game's id. */
export async function importSharedGame(code: string): Promise<string> {
  const sb = getSupabase();
  if (!sb) throw new Error("Connect a database to save a copy.");
  const { data, error } = await sb.rpc("import_shared_game", { p_code: code });
  if (error) throw error;
  return data as string;
}

/** The code currently on a game, if it has been shared. Owner only. */
export async function getShareCode(gameId: string): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb
    .from("games")
    .select("share_code")
    .eq("id", gameId)
    .maybeSingle();
  if (error) throw error;
  return (data as { share_code: string | null } | null)?.share_code ?? null;
}
