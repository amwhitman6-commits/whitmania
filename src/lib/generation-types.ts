// Shared types for the question-generation pipeline (client + server).

export type QuestionFormat = "multiple_choice" | "short_answer" | "mix";

export interface GeneratedConcept {
  term: string;
  definition: string;
  tags: string[];
}

export interface GeneratedQuestion {
  type: "multiple_choice" | "short_answer";
  questionText: string;
  correctAnswer: string;
  distractors: string[];
  conceptTag?: string;
  difficulty: "easy" | "medium" | "hard";
}

export interface GenerateRequest {
  content: string;
  questionCount: number;
  format: QuestionFormat;
  title?: string;
}

export interface GenerateResponse {
  concepts: GeneratedConcept[];
  questions: GeneratedQuestion[];
  /** "ai" when the model generated them, "local" when the offline parser did. */
  source: "ai" | "local";
  /** Set when we fell back to local parsing after an AI failure. */
  notice?: string;
}
