"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Plus,
  GripVertical,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from "lucide-react";
import { DEMO_QUESTIONS } from "@/lib/demo-data";
import type { Question } from "@/types";

export default function EditQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>(DEMO_QUESTIONS);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const updateQuestion = (id: string, field: string, value: unknown) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, [field]: value } : q))
    );
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const addQuestion = () => {
    const newQ: Question = {
      id: `q_new_${Date.now()}`,
      gameId: "g1",
      type: "multiple_choice",
      questionText: "",
      correctAnswer: "",
      distractors: ["", "", ""],
      difficulty: "medium",
      timeLimit: 20,
      points: 1000,
      order: questions.length + 1,
    };
    setQuestions((prev) => [...prev, newQ]);
    setExpandedId(newQ.id);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/games/g1"
            className="p-2 rounded-lg hover:bg-elevated text-text-muted hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Edit Questions</h1>
            <p className="text-text-secondary text-sm mt-0.5">
              Narrative Writing Vocabulary · {questions.length} questions
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={addQuestion}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border-subtle text-text-secondary text-sm font-medium hover:bg-elevated transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Question
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm hover:bg-neon-mint/90 transition-all"
          >
            {saved ? (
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

      {/* Questions */}
      <div className="space-y-3">
        {questions.map((q, index) => (
          <div
            key={q.id}
            className="bg-surface border border-border-subtle rounded-xl overflow-hidden"
          >
            {/* Collapsed header */}
            <div
              className="flex items-center gap-3 p-4 cursor-pointer hover:bg-elevated/30 transition-colors"
              onClick={() =>
                setExpandedId(expandedId === q.id ? null : q.id)
              }
            >
              <GripVertical className="w-4 h-4 text-text-muted shrink-0 cursor-grab" />
              <span className="text-xs font-mono text-text-muted w-6 shrink-0">
                {index + 1}.
              </span>
              <p className="text-sm flex-1 truncate">
                {q.questionText || "New question..."}
              </p>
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
                {/* Question text */}
                <div>
                  <label className="text-xs font-medium text-text-secondary mb-1.5 block">
                    Question Text
                  </label>
                  <textarea
                    value={q.questionText}
                    onChange={(e) =>
                      updateQuestion(q.id, "questionText", e.target.value)
                    }
                    rows={2}
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40 resize-none"
                  />
                </div>

                {/* Answers grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-neon-mint mb-1.5 block">
                      ✓ Correct Answer
                    </label>
                    <input
                      type="text"
                      value={q.correctAnswer}
                      onChange={(e) =>
                        updateQuestion(q.id, "correctAnswer", e.target.value)
                      }
                      className="w-full px-3 py-2.5 rounded-lg bg-surface border border-neon-mint/20 text-sm focus:outline-none focus:border-neon-mint/40"
                    />
                  </div>
                  {q.distractors.map((d, di) => (
                    <div key={di}>
                      <label className="text-xs font-medium text-text-muted mb-1.5 block">
                        Distractor {di + 1}
                      </label>
                      <input
                        type="text"
                        value={d}
                        onChange={(e) => {
                          const newD = [...q.distractors];
                          newD[di] = e.target.value;
                          updateQuestion(q.id, "distractors", newD);
                        }}
                        className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                      />
                    </div>
                  ))}
                </div>

                {/* Settings row */}
                <div className="flex flex-wrap gap-4">
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1.5 block">
                      Difficulty
                    </label>
                    <select
                      value={q.difficulty}
                      onChange={(e) =>
                        updateQuestion(q.id, "difficulty", e.target.value)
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
                      value={q.timeLimit}
                      onChange={(e) =>
                        updateQuestion(q.id, "timeLimit", parseInt(e.target.value) || 20)
                      }
                      className="w-24 px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1.5 block">
                      Points
                    </label>
                    <input
                      type="number"
                      value={q.points}
                      onChange={(e) =>
                        updateQuestion(q.id, "points", parseInt(e.target.value) || 1000)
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
                      onChange={(e) =>
                        updateQuestion(q.id, "conceptTag", e.target.value)
                      }
                      className="w-40 px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add question button at bottom */}
      <button
        onClick={addQuestion}
        className="w-full mt-4 p-4 rounded-xl border-2 border-dashed border-border-subtle text-text-muted hover:border-neon-mint/30 hover:text-neon-mint transition-colors text-sm font-medium flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add Question
      </button>
    </div>
  );
}
