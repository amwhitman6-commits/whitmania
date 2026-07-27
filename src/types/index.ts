// ============================================================
// Mastery Arcade - Core Types
// ============================================================

export interface Teacher {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Classroom {
  id: string;
  teacherId: string;
  name: string;
  joinCode: string;
  createdAt: string;
  studentCount: number;
}

export interface Game {
  id: string;
  teacherId: string;
  classroomId?: string;
  title: string;
  description?: string;
  status: "draft" | "review" | "ready" | "live" | "completed" | "archived";
  mode: "live" | "async" | "both";
  gameCode?: string;
  questionCount: number;
  conceptTags: string[];
  createdAt: string;
  updatedAt: string;
  playCount: number;
  avgAccuracy?: number;
}

export interface Concept {
  id: string;
  gameId: string;
  term: string;
  definition: string;
  tags: string[];
  examples?: string[];
}

export interface Question {
  id: string;
  gameId: string;
  conceptId?: string;
  type: "multiple_choice" | "true_false" | "fill_blank" | "short_answer";
  questionText: string;
  correctAnswer: string;
  distractors: string[];
  conceptTag?: string;
  difficulty: "easy" | "medium" | "hard";
  timeLimit: number; // seconds
  points: number;
  order: number;
}

export interface GameSession {
  id: string;
  gameId: string;
  hostTeacherId: string;
  sessionCode: string;
  status: "waiting" | "active" | "paused" | "completed";
  mode: "live" | "async";
  currentQuestionIndex: number;
  startedAt?: string;
  endedAt?: string;
  settings: SessionSettings;
}

export interface SessionSettings {
  enablePowerups: boolean;
  enableTeams: boolean;
  showLeaderboard: boolean;
  timeLimitOverride?: number;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
}

export interface Student {
  id: string;
  displayName: string;
  avatarColor: string;
  isGuest: boolean;
}

export interface PlayerState {
  studentId: string;
  displayName: string;
  score: number;
  accuracy: number;
  streak: number;
  correctCount: number;
  totalAnswered: number;
  powerups: Powerup[];
  rank: number;
  avatarColor: string;
}

export interface Answer {
  studentId: string;
  questionId: string;
  selectedAnswer: string;
  isCorrect: boolean;
  timeMs: number;
  pointsEarned: number;
  streakBonus: number;
  speedBonus: number;
}

export type PowerupType = "steal" | "shield" | "multiplier" | "freeze";

export interface Powerup {
  type: PowerupType;
  name: string;
  description: string;
  icon: string;
  usesRemaining: number;
}

export interface StudyPlan {
  id: string;
  studentId: string;
  sessionId: string;
  weakConcepts: string[];
  missedQuestions: Question[];
  recommendedModes: StudyMode[];
  completedModes: StudyMode[];
  masteryScore: number;
}

export type StudyMode =
  | "flashcards"
  | "matching"
  | "fill_blank"
  | "retry_quiz"
  | "connections"
  | "jeopardy"
  | "crossword";

export interface ClassAnalytics {
  sessionId: string;
  totalStudents: number;
  avgAccuracy: number;
  avgScore: number;
  mostMissedQuestions: { question: Question; missRate: number }[];
  conceptBreakdown: { concept: string; accuracy: number }[];
  scoreDistribution: { range: string; count: number }[];
}

export interface UploadedFile {
  id: string;
  name: string;
  type: "pdf" | "pptx" | "csv" | "txt" | "slides";
  size: number;
  status: "uploading" | "processing" | "ready" | "error";
  extractedConcepts?: number;
  generatedQuestions?: number;
}
