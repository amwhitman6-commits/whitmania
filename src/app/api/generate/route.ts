import { NextRequest, NextResponse } from "next/server";
import { generateLocally } from "@/lib/question-fallback";
import { getServerSupabase } from "@/lib/supabase/server";
import type {
  GenerateRequest,
  GenerateResponse,
  GeneratedQuestion,
  GeneratedConcept,
} from "@/lib/generation-types";

// The API key lives only on the server — it is never sent to the browser.
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = "google/gemini-2.5-flash";
const MAX_CONTENT_CHARS = 60_000; // keeps a single generation well under a cent
const MAX_QUESTIONS = 50;

/** Lets the UI show whether real AI generation is available. */
export async function GET() {
  return NextResponse.json({ configured: Boolean(OPENROUTER_KEY), model: MODEL });
}

function buildPrompt(content: string, count: number, format: string): string {
  const formatRule =
    format === "multiple_choice"
      ? "Every question must be multiple_choice with exactly 3 distractors."
      : format === "short_answer"
      ? "Every question must be short_answer with an empty distractors array. The correct answer must be one to three words so it can be typed and auto-graded."
      : "Roughly half multiple_choice (3 distractors each) and half short_answer (empty distractors, one-to-three-word answers).";

  return `You are helping a middle school ELA teacher turn classroom material into a quiz.

Create exactly ${count} questions from the SOURCE MATERIAL below.

Rules:
- Only ask about information actually present in the source material. Never invent facts.
- ${formatRule}
- Distractors must be plausible and wrong — ideas from the same material that a student who half-understands would pick. Never use placeholder text like "Option 1".
- Vary difficulty: about 30% easy (recall), 50% medium (understanding), 20% hard (application/analysis).
- Write at a 6th grade reading level. Keep each question under 25 words.
- conceptTag is the short skill or vocabulary term the question tests (e.g. "foreshadowing").
- Also list the key concepts (vocabulary terms and their definitions) found in the material.

Respond with ONLY a JSON object in exactly this shape:
{
  "concepts": [{"term": "string", "definition": "string", "tags": ["string"]}],
  "questions": [{
    "type": "multiple_choice" | "short_answer",
    "questionText": "string",
    "correctAnswer": "string",
    "distractors": ["string"],
    "conceptTag": "string",
    "difficulty": "easy" | "medium" | "hard"
  }]
}

SOURCE MATERIAL:
"""
${content}
"""`;
}

/** Models sometimes wrap JSON in prose or code fences — dig it out. */
function parseModelJson(raw: string): { concepts?: unknown; questions?: unknown } {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : raw;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object in model response");
  return JSON.parse(candidate.slice(start, end + 1));
}

function sanitize(
  parsed: { concepts?: unknown; questions?: unknown },
  count: number
): { concepts: GeneratedConcept[]; questions: GeneratedQuestion[] } {
  const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
  const rawConcepts = Array.isArray(parsed.concepts) ? parsed.concepts : [];

  const questions: GeneratedQuestion[] = [];
  for (const item of rawQuestions) {
    const q = item as Record<string, unknown>;
    const questionText = typeof q.questionText === "string" ? q.questionText.trim() : "";
    const correctAnswer = typeof q.correctAnswer === "string" ? q.correctAnswer.trim() : "";
    if (!questionText || !correctAnswer) continue;

    const distractors = (Array.isArray(q.distractors) ? q.distractors : [])
      .filter((d): d is string => typeof d === "string")
      .map((d) => d.trim())
      .filter((d) => d && d.toLowerCase() !== correctAnswer.toLowerCase())
      // Drop any placeholder filler the model might echo back
      .filter((d) => !/^option\s*\d+$/i.test(d));

    const type: GeneratedQuestion["type"] =
      q.type === "short_answer" || distractors.length < 3 ? "short_answer" : "multiple_choice";

    questions.push({
      type,
      questionText,
      correctAnswer,
      distractors: type === "multiple_choice" ? distractors.slice(0, 3) : [],
      conceptTag: typeof q.conceptTag === "string" ? q.conceptTag.trim() : undefined,
      difficulty:
        q.difficulty === "easy" || q.difficulty === "hard"
          ? q.difficulty
          : "medium",
    });
    if (questions.length >= count) break;
  }

  const concepts: GeneratedConcept[] = [];
  for (const item of rawConcepts) {
    const c = item as Record<string, unknown>;
    const term = typeof c.term === "string" ? c.term.trim() : "";
    const definition = typeof c.definition === "string" ? c.definition.trim() : "";
    if (!term || !definition) continue;
    concepts.push({
      term,
      definition,
      tags: (Array.isArray(c.tags) ? c.tags : []).filter(
        (t): t is string => typeof t === "string"
      ),
    });
  }

  return { concepts, questions };
}

/**
 * Every call here spends Amanda's OpenRouter balance, so it is a teacher-only
 * door. Anonymous students carry a valid token too — being signed in is not
 * enough, it has to be a real account.
 *
 * Demo mode (no Supabase connected) skips the check: there is nobody to sign in
 * as, and generation falls back to the offline parser anyway.
 */
async function isTeacher(): Promise<boolean> {
  const sb = await getServerSupabase();
  if (!sb) return true;
  const { data } = await sb.auth.getUser();
  return Boolean(data.user) && !data.user?.is_anonymous;
}

export async function POST(req: NextRequest) {
  if (!(await isTeacher())) {
    return NextResponse.json(
      { error: "Sign in to generate questions." },
      { status: 401 }
    );
  }

  let body: GenerateRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const content = (body.content ?? "").trim().slice(0, MAX_CONTENT_CHARS);
  const questionCount = Math.min(Math.max(Number(body.questionCount) || 10, 1), MAX_QUESTIONS);
  const format = body.format ?? "multiple_choice";

  if (content.length < 40) {
    return NextResponse.json(
      { error: "There isn't enough content to build questions from. Add more text and try again." },
      { status: 400 }
    );
  }

  const localResult = (notice?: string): NextResponse<GenerateResponse> => {
    const { concepts, questions } = generateLocally(content, questionCount, format);
    return NextResponse.json({ concepts, questions, source: "local", notice });
  };

  if (!OPENROUTER_KEY) return localResult();

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_KEY}`,
        "Content-Type": "application/json",
        "X-Title": "Mastery Arcade",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: buildPrompt(content, questionCount, format) }],
        response_format: { type: "json_object" },
        temperature: 0.4,
        // Budget the response instead of letting the model reserve its full
        // 65k output window — OpenRouter rejects requests it can't afford up
        // front, and an unbounded reservation fails on low-balance accounts.
        max_tokens: Math.min(12_000, questionCount * 220 + 1_500),
        // No chain-of-thought needed here; it would burn output tokens (and money).
        reasoning: { enabled: false },
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error(`OpenRouter ${res.status}: ${detail.slice(0, 500)}`);
      return localResult(
        res.status === 401
          ? "The AI key was rejected, so questions were built with the offline parser instead."
          : res.status === 402
          ? "Your OpenRouter account is out of credits, so questions were built with the offline parser instead. Add credits at openrouter.ai/settings/credits to turn AI generation back on."
          : res.status === 429
          ? "The AI service is rate-limited right now, so questions were built with the offline parser instead. Try again in a minute."
          : "The AI service didn't respond, so questions were built with the offline parser instead."
      );
    }

    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    const { concepts, questions } = sanitize(parseModelJson(text), questionCount);

    if (!questions.length) {
      return localResult("The AI returned nothing usable, so the offline parser was used instead.");
    }
    return NextResponse.json<GenerateResponse>({ concepts, questions, source: "ai" });
  } catch (err) {
    console.error("AI generation failed:", err);
    return localResult(
      "The AI request failed, so questions were built with the offline parser instead."
    );
  }
}
