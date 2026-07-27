"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Upload,
  FileText,
  X,
  Loader2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Edit3,
  Trash2,
  GripVertical,
} from "lucide-react";
import { parseFile, ACCEPTED_EXTENSIONS } from "@/lib/file-parsers";
import { saveGeneratedGame } from "@/lib/db";
import type {
  GeneratedConcept,
  GeneratedQuestion,
  GenerateResponse,
  QuestionFormat,
} from "@/lib/generation-types";

type Step = "upload" | "settings" | "processing" | "review";

const STEPS: { key: Step; label: string }[] = [
  { key: "upload", label: "Content" },
  { key: "settings", label: "Settings" },
  { key: "processing", label: "Generate" },
  { key: "review", label: "Review" },
];

const COUNT_PRESETS = [5, 10, 15, 20, 25, 30];

const FORMAT_OPTIONS: { value: QuestionFormat; label: string; hint: string }[] = [
  { value: "multiple_choice", label: "Multiple Choice", hint: "Students pick from 4 options" },
  { value: "short_answer", label: "Short Answer", hint: "Students type the answer" },
  { value: "mix", label: "Mix of Both", hint: "Alternates for variety" },
];

export default function CreateGamePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [gameTitle, setGameTitle] = useState("");
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const [questionCount, setQuestionCount] = useState(10);
  const [format, setFormat] = useState<QuestionFormat>("multiple_choice");
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const [concepts, setConcepts] = useState<GeneratedConcept[]>([]);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);
  const [generationSource, setGenerationSource] = useState<"ai" | "local" | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/generate")
      .then((r) => r.json())
      .then((d) => setAiConfigured(Boolean(d.configured)))
      .catch(() => setAiConfigured(false));
  }, []);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setWarning(null);
    setParsing(true);
    try {
      const { text, warning: w } = await parseFile(file);
      setFileName(file.name);
      setContent(text);
      if (w) setWarning(w);
      if (!gameTitle) setGameTitle(file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read that file.");
      setFileName(null);
      setContent("");
    } finally {
      setParsing(false);
    }
    // gameTitle intentionally omitted: we only auto-fill an empty title
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleGenerate = async () => {
    setStep("processing");
    setError(null);
    setGenerationNotice(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, questionCount, format, title: gameTitle }),
      });
      const data: GenerateResponse & { error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed.");
      if (!data.questions.length) {
        throw new Error(
          "Couldn't build questions from this content. Try adding more detail, or use a document with vocabulary terms and definitions."
        );
      }
      setConcepts(data.concepts);
      setQuestions(data.questions);
      setGenerationSource(data.source);
      setGenerationNotice(data.notice ?? null);
      setStep("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
      setStep("settings");
    }
  };

  const updateQuestion = (index: number, patch: Partial<GeneratedQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const gameId = await saveGeneratedGame({
        title: gameTitle.trim() || "Untitled Game",
        concepts,
        questions,
        sourceContent: content,
        sourceFileName: fileName ?? undefined,
      });
      router.push(`/dashboard/games/${gameId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the game.");
      setSaving(false);
    }
  };

  const currentStepIndex = STEPS.findIndex((s) => s.key === step);
  const canContinue = content.trim().length >= 40;

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <Link
          href="/dashboard/games"
          className="p-2 rounded-lg hover:bg-elevated text-text-muted hover:text-text-primary transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Create New Game</h1>
          <p className="text-text-secondary text-sm mt-0.5">
            {step === "upload" && "Upload a file or paste your lesson content."}
            {step === "settings" && "Choose how many questions and what kind."}
            {step === "processing" && "Reading your content and writing questions..."}
            {step === "review" && "Review and edit before saving."}
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2 flex-1">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                step === s.key
                  ? "bg-neon-mint text-base-dark"
                  : currentStepIndex > i
                  ? "bg-neon-mint/20 text-neon-mint"
                  : "bg-elevated text-text-muted"
              }`}
              title={s.label}
            >
              {currentStepIndex > i ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`flex-1 h-0.5 rounded-full ${
                  currentStepIndex > i ? "bg-neon-mint/40" : "bg-border-subtle"
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-6 flex items-start gap-3 bg-neon-red/5 border border-neon-red/20 rounded-xl p-4">
          <AlertTriangle className="w-5 h-5 text-neon-red shrink-0 mt-0.5" />
          <p className="text-sm text-text-secondary">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto text-text-muted">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ───── STEP 1: Content ───── */}
      {step === "upload" && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Game Title</label>
            <input
              type="text"
              placeholder="e.g., Narrative Writing Vocabulary"
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border-subtle text-sm placeholder:text-text-muted focus:outline-none focus:border-neon-mint/40 transition-colors"
            />
          </div>

          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="border-2 border-dashed border-border-subtle rounded-2xl p-10 text-center hover:border-neon-mint/30 transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = "";
              }}
            />
            {parsing ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 text-neon-mint animate-spin" />
                <p className="text-sm text-text-secondary">Reading your file...</p>
              </div>
            ) : fileName ? (
              <div className="flex items-center justify-center gap-3">
                <FileText className="w-8 h-8 text-neon-mint" />
                <div className="text-left">
                  <p className="font-medium">{fileName}</p>
                  <p className="text-xs text-text-muted">
                    {content.length.toLocaleString()} characters of text found
                  </p>
                </div>
                <button
                  onClick={() => {
                    setFileName(null);
                    setContent("");
                    setWarning(null);
                  }}
                  className="ml-4 p-1 rounded-lg hover:bg-elevated text-text-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="w-10 h-10 text-text-muted mx-auto mb-4" />
                <p className="text-sm font-medium mb-1">Drag &amp; drop your file here</p>
                <p className="text-xs text-text-muted mb-4">
                  PowerPoint (.pptx), Word (.docx), PDF, TXT, or CSV — up to 20 MB
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-lg bg-elevated hover:bg-elevated/80 text-sm font-medium transition-colors"
                >
                  Browse files
                </button>
              </>
            )}
          </div>

          {warning && (
            <div className="flex items-start gap-3 bg-neon-amber/5 border border-neon-amber/20 rounded-xl p-4">
              <AlertTriangle className="w-5 h-5 text-neon-amber shrink-0 mt-0.5" />
              <p className="text-sm text-text-secondary">{warning}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">
              {fileName ? "Content from your file (edit if needed)" : "Or paste your content"}
            </label>
            <textarea
              placeholder="Paste vocabulary lists, notes, lesson content..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border-subtle text-sm placeholder:text-text-muted focus:outline-none focus:border-neon-mint/40 transition-colors resize-y font-mono"
            />
            <p className="text-xs text-text-muted mt-2">
              {content.trim().length < 40
                ? "Add at least a few sentences of content to continue."
                : `${content.length.toLocaleString()} characters ready`}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setStep("settings")}
              disabled={!canContinue}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neon-mint/90 transition-all"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ───── STEP 2: Settings ───── */}
      {step === "settings" && (
        <div className="space-y-8">
          {aiConfigured !== null && (
            <div
              className={`flex items-center gap-3 rounded-xl p-4 border ${
                aiConfigured
                  ? "bg-neon-mint/5 border-neon-mint/20"
                  : "bg-elevated/50 border-border-subtle"
              }`}
            >
              <Sparkles
                className={`w-5 h-5 ${aiConfigured ? "text-neon-mint" : "text-text-muted"}`}
              />
              <div>
                <p className="text-sm font-medium">
                  {aiConfigured ? "AI-Powered Generation Active" : "Offline Generation"}
                </p>
                <p className="text-xs text-text-muted">
                  {aiConfigured
                    ? "Questions will be written by AI from your content."
                    : "No AI key configured — questions will be built by the built-in text parser."}
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">How many questions?</label>
            <p className="text-xs text-text-muted mb-3">
              Pick a number that fits your class period — you can always edit or delete questions
              afterward.
            </p>
            <div className="flex flex-wrap gap-2 mb-3">
              {COUNT_PRESETS.map((n) => (
                <button
                  key={n}
                  onClick={() => setQuestionCount(n)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    questionCount === n
                      ? "bg-neon-mint/10 text-neon-mint border border-neon-mint/30"
                      : "bg-surface border border-border-subtle text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-text-muted">Or enter a number:</label>
              <input
                type="number"
                min={1}
                max={50}
                value={questionCount}
                onChange={(e) =>
                  setQuestionCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))
                }
                className="w-24 px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
              />
              <span className="text-xs text-text-muted">max 50</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Question format</label>
            <p className="text-xs text-text-muted mb-3">
              Short answer makes students recall the word themselves instead of recognizing it.
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setFormat(opt.value)}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    format === opt.value
                      ? "bg-neon-mint/5 border-neon-mint/30"
                      : "bg-surface border-border-subtle hover:border-border-subtle/80"
                  }`}
                >
                  <p
                    className={`text-sm font-medium mb-1 ${
                      format === opt.value ? "text-neon-mint" : ""
                    }`}
                  >
                    {opt.label}
                  </p>
                  <p className="text-xs text-text-muted">{opt.hint}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <button
              onClick={() => setStep("upload")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border-subtle text-text-secondary text-sm font-medium hover:bg-elevated transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <button
              onClick={handleGenerate}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm hover:bg-neon-mint/90 transition-all glow-mint"
            >
              <Sparkles className="w-4 h-4" />
              Generate {questionCount} Questions
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ───── STEP 3: Processing ───── */}
      {step === "processing" && (
        <div className="text-center py-16">
          <div className="w-20 h-20 rounded-2xl bg-neon-mint/10 flex items-center justify-center mx-auto mb-6 glow-mint">
            <Loader2 className="w-10 h-10 text-neon-mint animate-spin" />
          </div>
          <h2 className="text-xl font-bold mb-2">Writing your questions...</h2>
          <p className="text-text-secondary text-sm max-w-md mx-auto">
            Reading your content, pulling out the key concepts, and writing {questionCount}{" "}
            questions with plausible wrong answers. This usually takes 10–30 seconds.
          </p>
        </div>
      )}

      {/* ───── STEP 4: Review ───── */}
      {step === "review" && (
        <div className="space-y-6">
          <div className="bg-surface border border-border-subtle rounded-xl p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-neon-mint/10 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-neon-mint" />
            </div>
            <div>
              <p className="text-sm font-medium">
                {questions.length} questions ready
                {generationSource === "ai" ? " (written by AI)" : " (built offline)"}
              </p>
              <p className="text-xs text-text-muted">
                {concepts.length} concepts found · nothing is saved until you click Create Game
              </p>
            </div>
          </div>

          {generationNotice && (
            <div className="flex items-start gap-3 bg-neon-amber/5 border border-neon-amber/20 rounded-xl p-4">
              <AlertTriangle className="w-5 h-5 text-neon-amber shrink-0 mt-0.5" />
              <p className="text-sm text-text-secondary">{generationNotice}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">Game Title</label>
            <input
              type="text"
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40 transition-colors"
            />
          </div>

          {concepts.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-neon-purple/10 flex items-center justify-center text-xs text-neon-purple">
                  {concepts.length}
                </span>
                Concepts Found
              </h3>
              <div className="flex flex-wrap gap-2">
                {concepts.map((c) => (
                  <div
                    key={c.term}
                    className="px-3 py-1.5 rounded-lg bg-surface border border-border-subtle text-xs"
                    title={c.definition}
                  >
                    <span className="font-medium text-neon-purple">{c.term}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-neon-mint/10 flex items-center justify-center text-xs text-neon-mint">
                {questions.length}
              </span>
              Questions
            </h3>

            <div className="space-y-3">
              {questions.map((q, index) => (
                <div
                  key={index}
                  className="bg-surface border border-border-subtle rounded-xl overflow-hidden"
                >
                  <div
                    className="flex items-center gap-3 p-4 cursor-pointer hover:bg-elevated/30 transition-colors"
                    onClick={() => setEditingIndex(editingIndex === index ? null : index)}
                  >
                    <GripVertical className="w-4 h-4 text-text-muted shrink-0" />
                    <span className="text-xs font-mono text-text-muted w-6">{index + 1}.</span>
                    <p className="text-sm flex-1">{q.questionText}</p>
                    <span className="px-2 py-0.5 rounded text-xs bg-elevated text-text-muted">
                      {q.type === "short_answer" ? "typed" : "choice"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        q.difficulty === "easy"
                          ? "bg-neon-mint/10 text-neon-mint"
                          : q.difficulty === "medium"
                          ? "bg-neon-amber/10 text-neon-amber"
                          : "bg-neon-red/10 text-neon-red"
                      }`}
                    >
                      {q.difficulty}
                    </span>
                    <div className="flex gap-1">
                      <button
                        className="p-1 rounded hover:bg-elevated text-text-muted"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingIndex(index);
                        }}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1 rounded hover:bg-elevated text-text-muted hover:text-neon-red"
                        onClick={(e) => {
                          e.stopPropagation();
                          setQuestions((prev) => prev.filter((_, i) => i !== index));
                          setEditingIndex(null);
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {editingIndex === index && (
                    <div className="border-t border-border-subtle p-4 bg-elevated/20 space-y-3">
                      <div>
                        <label className="text-xs text-text-muted mb-1 block">Question</label>
                        <input
                          type="text"
                          value={q.questionText}
                          onChange={(e) => updateQuestion(index, { questionText: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-neon-mint mb-1 block">
                            ✓ Correct Answer
                          </label>
                          <input
                            type="text"
                            value={q.correctAnswer}
                            onChange={(e) =>
                              updateQuestion(index, { correctAnswer: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-surface border border-neon-mint/20 text-sm focus:outline-none focus:border-neon-mint/40"
                          />
                        </div>
                        {q.distractors.map((d, di) => (
                          <div key={di}>
                            <label className="text-xs text-text-muted mb-1 block">
                              Wrong answer {di + 1}
                            </label>
                            <input
                              type="text"
                              value={d}
                              onChange={(e) => {
                                const next = [...q.distractors];
                                next[di] = e.target.value;
                                updateQuestion(index, { distractors: next });
                              }}
                              className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-3">
                        <div className="flex-1">
                          <label className="text-xs text-text-muted mb-1 block">Concept Tag</label>
                          <input
                            type="text"
                            value={q.conceptTag ?? ""}
                            onChange={(e) => updateQuestion(index, { conceptTag: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-text-muted mb-1 block">Difficulty</label>
                          <select
                            value={q.difficulty}
                            onChange={(e) =>
                              updateQuestion(index, {
                                difficulty: e.target.value as GeneratedQuestion["difficulty"],
                              })
                            }
                            className="px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                          >
                            <option value="easy">easy</option>
                            <option value="medium">medium</option>
                            <option value="hard">hard</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep("settings")}
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border-subtle text-text-secondary text-sm font-medium hover:bg-elevated transition-colors disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4" />
              Regenerate
            </button>
            <button
              onClick={handleSave}
              disabled={saving || questions.length === 0}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm hover:bg-neon-mint/90 transition-all glow-mint disabled:opacity-40"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Create Game
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
