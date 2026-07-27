"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Plus,
  GripVertical,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { getGame, listQuestionsByGame, saveQuestions, NEW_QUESTION_PREFIX } from "@/lib/db";
import type { Question, Game } from "@/types";

export default function EditQuestionsPage() {
  const params = useParams<{ id: string }>();
  const gameId = params.id;

  const [game, setGame] = useState<Game | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [g, qs] = await Promise.all([getGame(gameId), listQuestionsByGame(gameId)]);
        if (cancelled) return;
        setGame(g);
        setQuestions(qs);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load this game.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  // Warn before losing unsaved edits — a teacher prepping the night before a
  // lesson should never lose work to a stray tab close.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const updateQuestion = (id: string, patch: Partial<Question>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
    setDirty(true);
    setSaved(false);
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    setDirty(true);
    setSaved(false);
  };

  const addQuestion = () => {
    const newQ: Question = {
      id: `${NEW_QUESTION_PREFIX}${Date.now()}`,
      gameId,
      type: "multiple_choice",
      questionText: "",
      correctAnswer: "",
      distractors: ["", "", ""],
      difficulty: "medium",
      timeLimit: 15,
      points: 100,
      order: questions.length,
    };
    setQuestions((prev) => [...prev, newQ]);
    setExpandedId(newQ.id);
    setDirty(true);
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const fresh = await saveQuestions(gameId, questions);
      setQuestions(fresh);
      setDirty(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your changes.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 lg:p-8 max-w-4xl mx-auto flex items-center gap-3 text-text-secondary">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading questions...</span>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="p-6 lg:p-8 max-w-4xl mx-auto text-center py-20">
        <h1 className="text-xl font-bold mb-2">Game not found</h1>
        <p className="text-text-secondary text-sm mb-6">
          {error ?? "This game may have been deleted."}
        </p>
        <Link
          href="/dashboard/games"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm"
        >
          Back to My Games
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/dashboard/games/${gameId}`}
            className="p-2 rounded-lg hover:bg-elevated text-text-muted hover:text-text-primary transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">Edit Questions</h1>
            <p className="text-text-secondary text-sm mt-0.5 truncate">
              {game.title} · {questions.length} question{questions.length === 1 ? "" : "s"}
              {dirty && <span className="text-neon-amber"> · unsaved changes</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={addQuestion}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border-subtle text-text-secondary text-sm font-medium hover:bg-elevated transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Question
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm hover:bg-neon-mint/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : saved ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Saved!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-3 bg-neon-red/5 border border-neon-red/20 rounded-xl p-4">
          <AlertTriangle className="w-5 h-5 text-neon-red shrink-0 mt-0.5" />
          <p className="text-sm text-text-secondary">{error}</p>
        </div>
      )}

      {/* Questions */}
      {questions.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-border-subtle rounded-xl">
          <p className="text-sm text-text-secondary mb-4">
            This game has no questions yet.
          </p>
          <button
            onClick={addQuestion}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm"
          >
            <Plus className="w-4 h-4" />
            Add the first question
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, index) => (
            <div
              key={q.id}
              className="bg-surface border border-border-subtle rounded-xl overflow-hidden"
            >
              {/* Collapsed header */}
              <div
                className="flex items-center gap-3 p-4 cursor-pointer hover:bg-elevated/30 transition-colors"
                onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
              >
                <GripVertical className="w-4 h-4 text-text-muted shrink-0" />
                <span className="text-xs font-mono text-text-muted w-6 shrink-0">{index + 1}.</span>
                <p className="text-sm flex-1 truncate">
                  {q.questionText || "New question..."}
                </p>
                <span className="px-2 py-0.5 rounded text-xs bg-elevated text-text-muted shrink-0">
                  {q.type === "short_answer" ? "typed" : "choice"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium shrink-0 ${
                    q.difficulty === "easy"
                      ? "bg-neon-mint/10 text-neon-mint"
                      : q.difficulty === "medium"
                      ? "bg-neon-amber/10 text-neon-amber"
                      : "bg-neon-red/10 text-neon-red"
                  }`}
                >
                  {q.difficulty}
                </span>
                <button
                  className="p-1 rounded hover:bg-elevated text-text-muted hover:text-neon-red shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteQuestion(q.id);
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                {expandedId === q.id ? (
                  <ChevronUp className="w-4 h-4 text-text-muted shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-text-muted shrink-0" />
                )}
              </div>

              {/* Expanded edit form */}
              {expandedId === q.id && (
                <div className="border-t border-border-subtle p-5 bg-elevated/20 space-y-4">
                  <div>
                    <label className="text-xs font-medium text-text-secondary mb-1.5 block">
                      Question Text
                    </label>
                    <textarea
                      value={q.questionText}
                      onChange={(e) => updateQuestion(q.id, { questionText: e.target.value })}
                      rows={2}
                      className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-neon-mint mb-1.5 block">
                        ✓ Correct Answer
                      </label>
                      <input
                        type="text"
                        value={q.correctAnswer}
                        onChange={(e) => updateQuestion(q.id, { correctAnswer: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-lg bg-surface border border-neon-mint/20 text-sm focus:outline-none focus:border-neon-mint/40"
                      />
                    </div>
                    {q.type === "multiple_choice" &&
                      q.distractors.map((d, di) => (
                        <div key={di}>
                          <label className="text-xs font-medium text-text-muted mb-1.5 block">
                            Wrong answer {di + 1}
                          </label>
                          <input
                            type="text"
                            value={d}
                            onChange={(e) => {
                              const next = [...q.distractors];
                              next[di] = e.target.value;
                              updateQuestion(q.id, { distractors: next });
                            }}
                            className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                          />
                        </div>
                      ))}
                  </div>

                  <div className="flex flex-wrap gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1.5 block">
                        Answer Type
                      </label>
                      <select
                        value={q.type}
                        onChange={(e) =>
                          updateQuestion(q.id, { type: e.target.value as Question["type"] })
                        }
                        className="px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                      >
                        <option value="multiple_choice">Multiple choice</option>
                        <option value="short_answer">Short answer (typed)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1.5 block">
                        Difficulty
                      </label>
                      <select
                        value={q.difficulty}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            difficulty: e.target.value as Question["difficulty"],
                          })
                        }
                        className="px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1.5 block">
                        Time Limit (sec)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={q.timeLimit}
                        onChange={(e) =>
                          updateQuestion(q.id, { timeLimit: parseInt(e.target.value) || 15 })
                        }
                        className="w-24 px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1.5 block">
                        Concept Tag
                      </label>
                      <input
                        type="text"
                        value={q.conceptTag || ""}
                        onChange={(e) => updateQuestion(q.id, { conceptTag: e.target.value })}
                        className="w-40 px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {questions.length > 0 && (
        <button
          onClick={addQuestion}
          className="w-full mt-4 p-4 rounded-xl border-2 border-dashed border-border-subtle text-text-muted hover:border-neon-mint/30 hover:text-neon-mint transition-colors text-sm font-medium flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Question
        </button>
      )}
    </div>
  );
}
