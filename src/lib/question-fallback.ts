// ============================================================
// Local question generation — the no-AI fallback
// ============================================================
// Used when OPENROUTER_API_KEY isn't set or the AI call fails, so the
// app always produces something usable. Deliberately conservative:
// it only builds questions it can actually ground in the source text.
//
// Distractors are always real terms/definitions from the same document —
// never "Option 1 / Option 2" filler (a bug in the previous build).

import type { GeneratedConcept, GeneratedQuestion, QuestionFormat } from "./generation-types";

const TERM_SEPARATORS = /\s*[:–—-]\s+/;

/** Find "term: definition" style pairs, the most common teacher format. */
function extractPairs(content: string): GeneratedConcept[] {
  const pairs: GeneratedConcept[] = [];
  const seen = new Set<string>();

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.replace(/^[\s•\-*\d.)]+/, "").trim();
    if (line.length < 5 || line.length > 400) continue;
    if (/^---/.test(rawLine)) continue; // slide markers from the pptx parser

    const match = line.match(TERM_SEPARATORS);
    if (!match || match.index === undefined) continue;

    const term = line.slice(0, match.index).trim();
    const definition = line.slice(match.index + match[0].length).trim();

    // A term is a short label, not a whole sentence
    const wordCount = term.split(/\s+/).length;
    if (!term || !definition) continue;
    if (wordCount > 6 || definition.length < 10) continue;
    if (seen.has(term.toLowerCase())) continue;

    seen.add(term.toLowerCase());
    pairs.push({ term, definition, tags: [] });
  }
  return pairs;
}

/** Sentences long enough to hide a key word in. */
function extractSentences(content: string): string[] {
  return content
    .replace(/---[^\n]*---/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.split(/\s+/).length >= 8 && s.length < 300);
}

function pickDistractors(correct: string, pool: string[], count: number): string[] {
  const options = pool.filter((p) => p !== correct);
  // Prefer distractors of similar length — they read as plausible
  options.sort(
    (a, b) => Math.abs(a.length - correct.length) - Math.abs(b.length - correct.length)
  );
  return options.slice(0, count);
}

export function generateLocally(
  content: string,
  questionCount: number,
  format: QuestionFormat
): { concepts: GeneratedConcept[]; questions: GeneratedQuestion[] } {
  const concepts = extractPairs(content);
  const questions: GeneratedQuestion[] = [];

  const wantsShort = (i: number) =>
    format === "short_answer" || (format === "mix" && i % 2 === 1);

  // Pass 1 — vocabulary questions from term/definition pairs
  const definitions = concepts.map((c) => c.definition);
  const terms = concepts.map((c) => c.term);

  for (let i = 0; i < concepts.length && questions.length < questionCount; i++) {
    const { term, definition } = concepts[i];
    if (wantsShort(questions.length)) {
      questions.push({
        type: "short_answer",
        questionText: `Which term matches this definition: "${definition}"`,
        correctAnswer: term,
        distractors: [],
        conceptTag: term,
        difficulty: "medium",
      });
    } else {
      const distractors = pickDistractors(definition, definitions, 3);
      if (distractors.length < 3) continue; // not enough material for a fair question
      questions.push({
        type: "multiple_choice",
        questionText: `What does "${term}" mean?`,
        correctAnswer: definition,
        distractors,
        conceptTag: term,
        difficulty: "easy",
      });
    }
  }

  // Pass 2 — fill-in-the-blank from sentences that use a known term
  if (questions.length < questionCount && terms.length) {
    for (const sentence of extractSentences(content)) {
      if (questions.length >= questionCount) break;
      const used = terms.find((t) =>
        new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(sentence)
      );
      if (!used) continue;
      const blanked = sentence.replace(
        new RegExp(`\\b${used.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
        "______"
      );
      const distractors = pickDistractors(used, terms, 3);
      questions.push({
        type: distractors.length === 3 && !wantsShort(questions.length)
          ? "multiple_choice"
          : "short_answer",
        questionText: blanked,
        correctAnswer: used,
        distractors: distractors.length === 3 ? distractors : [],
        conceptTag: used,
        difficulty: "medium",
      });
    }
  }

  return { concepts, questions: questions.slice(0, questionCount) };
}
