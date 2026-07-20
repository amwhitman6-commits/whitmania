import { createClient } from "@supabase/supabase-js";
import { DEMO_GAMES, DEMO_CONCEPTS, DEMO_QUESTIONS } from "../src/lib/demo-data.ts";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// read NEXT_PUBLIC_* values from .env.local so credentials stay out of source
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

const { data: existing, error: exErr } = await sb.from("games").select("id");
if (exErr) throw exErr;
if (existing.length > 0) {
  console.log(`DB already has ${existing.length} games — skipping seed.`);
  process.exit(0);
}

for (const g of DEMO_GAMES) {
  const { data: game, error } = await sb
    .from("games")
    .insert({
      title: g.title,
      description: g.description ?? null,
      status: g.status === "live" ? "ready" : g.status,
      mode: g.mode,
      concept_tags: g.conceptTags,
    })
    .select()
    .single();
  if (error) throw error;

  const concepts = DEMO_CONCEPTS.filter((c) => c.gameId === g.id);
  const idMap = new Map();
  for (const c of concepts) {
    const { data: row, error: cErr } = await sb
      .from("concepts")
      .insert({ game_id: game.id, term: c.term, definition: c.definition, tags: c.tags, examples: c.examples ?? [] })
      .select()
      .single();
    if (cErr) throw cErr;
    idMap.set(c.id, row.id);
  }

  const questions = DEMO_QUESTIONS.filter((q) => q.gameId === g.id);
  if (questions.length) {
    const { error: qErr } = await sb.from("questions").insert(
      questions.map((q, i) => ({
        game_id: game.id,
        concept_id: idMap.get(q.conceptId) ?? null,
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
    if (qErr) throw qErr;
  }
  console.log(`Seeded "${g.title}": ${concepts.length} concepts, ${questions.length} questions`);
}
console.log("Done.");
