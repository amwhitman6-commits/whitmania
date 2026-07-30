import type {
  Game,
  Question,
  Concept,
  PlayerState,
  GameSession,
  ClassAnalytics,
  Powerup,
  StudyPlan,
} from "@/types";
import { getAvatarColor } from "@/lib/utils";

// ============================================================
// Demo Concepts - Narrative Writing Vocabulary
// ============================================================

export const DEMO_CONCEPTS: Concept[] = [
  {
    id: "c1",
    gameId: "g1",
    term: "Protagonist",
    definition: "The main character in a story who drives the plot forward",
    tags: ["character", "narrative"],
    examples: ["Harry Potter", "Katniss Everdeen"],
  },
  {
    id: "c2",
    gameId: "g1",
    term: "Antagonist",
    definition: "A character who opposes or creates conflict for the protagonist",
    tags: ["character", "narrative"],
    examples: ["Voldemort", "President Snow"],
  },
  {
    id: "c3",
    gameId: "g1",
    term: "Exposition",
    definition: "The beginning of a story that introduces characters, setting, and background information",
    tags: ["plot structure", "narrative"],
  },
  {
    id: "c4",
    gameId: "g1",
    term: "Rising Action",
    definition: "Events in a story that build tension and lead to the climax",
    tags: ["plot structure", "narrative"],
  },
  {
    id: "c5",
    gameId: "g1",
    term: "Climax",
    definition: "The turning point or most intense moment of a story",
    tags: ["plot structure", "narrative"],
  },
  {
    id: "c6",
    gameId: "g1",
    term: "Falling Action",
    definition: "Events that happen after the climax as the story moves toward resolution",
    tags: ["plot structure", "narrative"],
  },
  {
    id: "c7",
    gameId: "g1",
    term: "Resolution",
    definition: "The conclusion of the story where conflicts are resolved",
    tags: ["plot structure", "narrative"],
  },
  {
    id: "c8",
    gameId: "g1",
    term: "Foreshadowing",
    definition: "Hints or clues about events that will happen later in the story",
    tags: ["literary device", "narrative"],
  },
  {
    id: "c9",
    gameId: "g1",
    term: "Imagery",
    definition: "Descriptive language that appeals to the five senses",
    tags: ["literary device", "narrative"],
  },
  {
    id: "c10",
    gameId: "g1",
    term: "Point of View",
    definition: "The perspective from which a story is told (first person, third person, etc.)",
    tags: ["narrative technique"],
  },
  {
    id: "c11",
    gameId: "g1",
    term: "Conflict",
    definition: "The central problem or struggle in a story that drives the plot",
    tags: ["plot structure", "narrative"],
  },
  {
    id: "c12",
    gameId: "g1",
    term: "Theme",
    definition: "The underlying message or central idea of a story",
    tags: ["literary analysis", "narrative"],
  },
];

// ============================================================
// Demo Questions
// ============================================================

export const DEMO_QUESTIONS: Question[] = [
  {
    id: "q1",
    gameId: "g1",
    conceptId: "c1",
    type: "multiple_choice",
    questionText: "What is the term for the main character who drives the plot forward?",
    correctAnswer: "Protagonist",
    distractors: ["Antagonist", "Narrator", "Bystander"],
    conceptTag: "character",
    difficulty: "easy",
    timeLimit: 20,
    points: 1000,
    order: 1,
  },
  {
    id: "q2",
    gameId: "g1",
    conceptId: "c2",
    type: "multiple_choice",
    questionText: "Which character type creates conflict for the main character?",
    correctAnswer: "Antagonist",
    distractors: ["Protagonist", "Side character", "Foil"],
    conceptTag: "character",
    difficulty: "easy",
    timeLimit: 20,
    points: 1000,
    order: 2,
  },
  {
    id: "q3",
    gameId: "g1",
    conceptId: "c3",
    type: "multiple_choice",
    questionText: "The part of the story that introduces characters, setting, and background information is called the:",
    correctAnswer: "Exposition",
    distractors: ["Climax", "Resolution", "Rising Action"],
    conceptTag: "plot structure",
    difficulty: "medium",
    timeLimit: 25,
    points: 1000,
    order: 3,
  },
  {
    id: "q4",
    gameId: "g1",
    conceptId: "c5",
    type: "multiple_choice",
    questionText: "What is the turning point or most intense moment of a story called?",
    correctAnswer: "Climax",
    distractors: ["Rising Action", "Falling Action", "Exposition"],
    conceptTag: "plot structure",
    difficulty: "easy",
    timeLimit: 20,
    points: 1000,
    order: 4,
  },
  {
    id: "q5",
    gameId: "g1",
    conceptId: "c8",
    type: "multiple_choice",
    questionText: "When an author gives hints about what will happen later in the story, this is called:",
    correctAnswer: "Foreshadowing",
    distractors: ["Flashback", "Imagery", "Symbolism"],
    conceptTag: "literary device",
    difficulty: "medium",
    timeLimit: 25,
    points: 1000,
    order: 5,
  },
  {
    id: "q6",
    gameId: "g1",
    conceptId: "c9",
    type: "multiple_choice",
    questionText: "'The golden sun melted across the horizon like warm honey.' This is an example of:",
    correctAnswer: "Imagery",
    distractors: ["Foreshadowing", "Conflict", "Theme"],
    conceptTag: "literary device",
    difficulty: "medium",
    timeLimit: 25,
    points: 1000,
    order: 6,
  },
  {
    id: "q7",
    gameId: "g1",
    conceptId: "c11",
    type: "multiple_choice",
    questionText: "The central problem or struggle that drives the plot is called:",
    correctAnswer: "Conflict",
    distractors: ["Theme", "Resolution", "Setting"],
    conceptTag: "plot structure",
    difficulty: "easy",
    timeLimit: 20,
    points: 1000,
    order: 7,
  },
  {
    id: "q8",
    gameId: "g1",
    conceptId: "c12",
    type: "multiple_choice",
    questionText: "What term describes the underlying message or central idea of a story?",
    correctAnswer: "Theme",
    distractors: ["Plot", "Mood", "Tone"],
    conceptTag: "literary analysis",
    difficulty: "medium",
    timeLimit: 25,
    points: 1000,
    order: 8,
  },
  {
    id: "q9",
    gameId: "g1",
    conceptId: "c10",
    type: "multiple_choice",
    questionText: "A story told using 'I' and 'me' uses which point of view?",
    correctAnswer: "First person",
    distractors: ["Third person limited", "Third person omniscient", "Second person"],
    conceptTag: "narrative technique",
    difficulty: "easy",
    timeLimit: 20,
    points: 1000,
    order: 9,
  },
  {
    id: "q10",
    gameId: "g1",
    conceptId: "c4",
    type: "multiple_choice",
    questionText: "Which part of the plot diagram comes between the exposition and the climax?",
    correctAnswer: "Rising Action",
    distractors: ["Falling Action", "Resolution", "Denouement"],
    conceptTag: "plot structure",
    difficulty: "medium",
    timeLimit: 25,
    points: 1000,
    order: 10,
  },
  {
    id: "q11",
    gameId: "g1",
    conceptId: "c7",
    type: "true_false",
    questionText: "The resolution is the part of the story where the conflict is introduced.",
    correctAnswer: "False",
    distractors: ["True"],
    conceptTag: "plot structure",
    difficulty: "easy",
    timeLimit: 15,
    points: 1000,
    order: 11,
  },
  {
    id: "q12",
    gameId: "g1",
    conceptId: "c6",
    type: "multiple_choice",
    questionText: "Events that happen AFTER the climax as tension decreases are called:",
    correctAnswer: "Falling Action",
    distractors: ["Rising Action", "Exposition", "Conflict"],
    conceptTag: "plot structure",
    difficulty: "medium",
    timeLimit: 25,
    points: 1000,
    order: 12,
  },
];

// ============================================================
// Demo Games
// ============================================================

export const DEMO_GAMES: Game[] = [
  {
    id: "g1",
    teacherId: "t1",
    title: "Narrative Writing Vocabulary",
    description: "Master the key terms of narrative writing — from plot structure to literary devices.",
    status: "ready",
    mode: "both",
    gameCode: "NARR42",
    questionCount: 12,
    conceptTags: ["character", "plot structure", "literary device", "narrative technique", "literary analysis"],
    createdAt: "2026-06-01T10:00:00Z",
    updatedAt: "2026-06-01T10:30:00Z",
    playCount: 3,
    avgAccuracy: 78,
  },
  {
    id: "g2",
    teacherId: "t1",
    title: "Poetry Terms & Techniques",
    description: "Explore the building blocks of poetry — meter, rhyme, figurative language, and more.",
    status: "draft",
    mode: "live",
    questionCount: 8,
    conceptTags: ["poetry", "figurative language", "sound devices"],
    createdAt: "2026-06-02T08:00:00Z",
    updatedAt: "2026-06-02T08:00:00Z",
    playCount: 0,
  },
  {
    id: "g3",
    teacherId: "t1",
    title: "Persuasive Writing Strategies",
    description: "Learn how to build arguments, use evidence, and persuade your audience.",
    status: "completed",
    mode: "async",
    gameCode: "PERS77",
    questionCount: 15,
    conceptTags: ["rhetoric", "argument", "evidence", "persuasion"],
    createdAt: "2026-05-28T14:00:00Z",
    updatedAt: "2026-05-29T09:00:00Z",
    playCount: 5,
    avgAccuracy: 82,
  },
];

// ============================================================
// Demo Players (for live game simulation)
// ============================================================

export const DEMO_PLAYERS: PlayerState[] = [
  { studentId: "s1", displayName: "Cosmic Owl", score: 8750, accuracy: 91, streak: 4, correctCount: 10, totalAnswered: 11, powerups: [], rank: 1, avatarColor: getAvatarColor(0) },
  { studentId: "s2", displayName: "Thunder Fox", score: 7200, accuracy: 83, streak: 2, correctCount: 9, totalAnswered: 11, powerups: [], rank: 2, avatarColor: getAvatarColor(1) },
  { studentId: "s3", displayName: "Neon Tiger", score: 6800, accuracy: 75, streak: 0, correctCount: 8, totalAnswered: 11, powerups: [], rank: 3, avatarColor: getAvatarColor(5) },
  { studentId: "s4", displayName: "Silver Hawk", score: 6100, accuracy: 75, streak: 1, correctCount: 8, totalAnswered: 11, powerups: [], rank: 4, avatarColor: getAvatarColor(4) },
  { studentId: "s5", displayName: "Crystal Panda", score: 5500, accuracy: 66, streak: 0, correctCount: 7, totalAnswered: 11, powerups: [], rank: 5, avatarColor: getAvatarColor(7) },
  { studentId: "s6", displayName: "Brave Dolphin", score: 4900, accuracy: 66, streak: 1, correctCount: 7, totalAnswered: 11, powerups: [], rank: 6, avatarColor: getAvatarColor(3) },
  { studentId: "s7", displayName: "Swift Raven", score: 4200, accuracy: 58, streak: 0, correctCount: 6, totalAnswered: 11, powerups: [], rank: 7, avatarColor: getAvatarColor(2) },
  { studentId: "s8", displayName: "Mystic Wolf", score: 3800, accuracy: 50, streak: 0, correctCount: 5, totalAnswered: 11, powerups: [], rank: 8, avatarColor: getAvatarColor(6) },
];

// ============================================================
// Demo Analytics
// ============================================================

export const DEMO_ANALYTICS: ClassAnalytics = {
  sessionId: "sess1",
  totalStudents: 8,
  avgAccuracy: 71,
  avgScore: 5906,
  mostMissedQuestions: [
    { question: DEMO_QUESTIONS[4], missRate: 62 },
    { question: DEMO_QUESTIONS[7], missRate: 50 },
    { question: DEMO_QUESTIONS[2], missRate: 37 },
  ],
  conceptBreakdown: [
    { concept: "Character", accuracy: 88 },
    { concept: "Plot Structure", accuracy: 72 },
    { concept: "Literary Device", accuracy: 63 },
    { concept: "Narrative Technique", accuracy: 75 },
    { concept: "Literary Analysis", accuracy: 56 },
  ],
  scoreDistribution: [
    { range: "0-2000", count: 0 },
    { range: "2001-4000", count: 1 },
    { range: "4001-6000", count: 3 },
    { range: "6001-8000", count: 3 },
    { range: "8001-10000", count: 1 },
  ],
};

// ============================================================
// Demo Powerups
// ============================================================

export const AVAILABLE_POWERUPS: Powerup[] = [
  { type: "steal", name: "Point Snatch", description: "Steal 200 points from the player above you", icon: "💎", usesRemaining: 1 },
  { type: "shield", name: "Shield Up", description: "Protect your streak from breaking on the next wrong answer", icon: "🛡️", usesRemaining: 1 },
  { type: "multiplier", name: "Double Down", description: "2x points on your next correct answer", icon: "⚡", usesRemaining: 1 },
  { type: "freeze", name: "Brain Freeze", description: "Add 5 extra seconds to the next question timer", icon: "❄️", usesRemaining: 1 },
];

// ============================================================
// Mock "AI generation" function (simulates delay + returns demo data)
// ============================================================

export async function mockGenerateFromUpload(
  fileName: string
): Promise<{ concepts: Concept[]; questions: Question[] }> {
  // Simulate processing time
  await new Promise((resolve) => setTimeout(resolve, 2500));

  return {
    concepts: DEMO_CONCEPTS,
    questions: DEMO_QUESTIONS,
  };
}
