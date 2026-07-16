"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Upload,
  FileText,
  FileSpreadsheet,
  Presentation,
  Type,
  X,
  Loader2,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Edit3,
  Trash2,
  Plus,
  GripVertical,
  HardDrive,
} from "lucide-react";
import { mockGenerateFromUpload, DEMO_CONCEPTS, DEMO_QUESTIONS } from "@/lib/demo-data";
import { useGoogleDrivePicker } from "@/hooks/useGoogleDrivePicker";
import type { DriveFileResult } from "@/hooks/useGoogleDrivePicker";
import type { Question, Concept } from "@/types";

type Step = "upload" | "processing" | "review" | "settings";

const FILE_TYPES = [
  { ext: "PDF", icon: FileText, color: "text-neon-red", accept: ".pdf" },
  { ext: "PPTX", icon: Presentation, color: "text-neon-amber", accept: ".pptx,.ppt" },
  { ext: "CSV", icon: FileSpreadsheet, color: "text-neon-mint", accept: ".csv" },
  { ext: "TXT", icon: Type, color: "text-neon-blue", accept: ".txt" },
];

export default function CreateGamePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("upload");
  const [uploadedFile, setUploadedFile] = useState<{ name: string; type: string } | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [gameTitle, setGameTitle] = useState("");
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editingQuestion, setEditingQuestion] = useState<string | null>(null);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [uploadedBlob, setUploadedBlob] = useState<Blob | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Simulated file upload
  const handleFileSelect = useCallback((fileName: string, fileType: string, blob?: Blob) => {
    setUploadedFile({ name: fileName, type: fileType });
    setGameTitle(fileName.replace(/\.[^.]+$/, ""));
    if (blob) setUploadedBlob(blob);
    setDriveError(null);
  }, []);

  // Google Drive picker
  const { openPicker: openGoogleDrive, isLoading: isDriveLoading, isConfigured: isDriveConfigured } =
    useGoogleDrivePicker({
      onFilePicked: (result: DriveFileResult) => {
        handleFileSelect(result.name, result.mimeType, result.blob);
      },
      onError: (err: Error) => {
        setDriveError(err.message);
      },
    });

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) {
        handleFileSelect(file.name, file.type, file);
      }
    },
    [handleFileSelect]
  );

  // Demo: use sample file
  const handleDemoUpload = () => {
    handleFileSelect("Narrative_Writing_Vocabulary.pdf", "application/pdf");
  };

  // Process upload (mock AI generation)
  const handleProcess = async () => {
    setStep("processing");
    setProcessingProgress(0);

    // Simulate progress
    const progressSteps = [10, 25, 45, 60, 75, 88, 95, 100];
    for (const p of progressSteps) {
      await new Promise((r) => setTimeout(r, 400));
      setProcessingProgress(p);
    }

    // Get mock generated content
    const result = await mockGenerateFromUpload(uploadedFile?.name || "");
    setConcepts(result.concepts);
    setQuestions(result.questions);
    if (!gameTitle) setGameTitle("Narrative Writing Vocabulary");
    setStep("review");
  };

  // Edit question inline
  const updateQuestion = (id: string, field: string, value: string | string[]) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, [field]: value } : q))
    );
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  // Finalize game
  const handleCreateGame = () => {
    // In demo mode, just redirect to the game detail page
    router.push("/dashboard/games/g1");
  };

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
            {step === "upload" && "Upload your materials or paste text to get started."}
            {step === "processing" && "Generating questions from your content..."}
            {step === "review" && "Review and edit the generated questions."}
            {step === "settings" && "Configure game settings."}
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-8">
        {(["upload", "processing", "review", "settings"] as Step[]).map(
          (s, i) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  step === s
                    ? "bg-neon-mint text-base-dark"
                    : (["upload", "processing", "review", "settings"] as Step[]).indexOf(step) > i
                    ? "bg-neon-mint/20 text-neon-mint"
                    : "bg-elevated text-text-muted"
                }`}
              >
                {(["upload", "processing", "review", "settings"] as Step[]).indexOf(step) > i ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  i + 1
                )}
              </div>
              {i < 3 && (
                <div
                  className={`flex-1 h-0.5 rounded-full ${
                    (["upload", "processing", "review", "settings"] as Step[]).indexOf(step) > i
                      ? "bg-neon-mint/40"
                      : "bg-border-subtle"
                  }`}
                />
              )}
            </div>
          )
        )}
      </div>

      {/* ───── STEP 1: Upload ───── */}
      {step === "upload" && (
        <div className="space-y-6">
          {/* Title input */}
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
            className="border-2 border-dashed border-border-subtle rounded-2xl p-12 text-center hover:border-neon-mint/30 transition-colors"
          >
            {uploadedFile ? (
              <div className="flex items-center justify-center gap-3">
                <FileText className="w-8 h-8 text-neon-mint" />
                <div className="text-left">
                  <p className="font-medium">{uploadedFile.name}</p>
                  <p className="text-xs text-text-muted">
                    Ready to process
                  </p>
                </div>
                <button
                  onClick={() => { setUploadedFile(null); setUploadedBlob(null); }}
                  className="ml-4 p-1 rounded-lg hover:bg-elevated text-text-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="w-10 h-10 text-text-muted mx-auto mb-4" />
                <p className="text-sm font-medium mb-1">
                  Drag & drop your file here
                </p>
                <p className="text-xs text-text-muted mb-4">
                  PDF, PowerPoint, CSV, or text file
                </p>
                <div className="flex justify-center gap-3 mb-4">
                  {FILE_TYPES.map(({ ext, icon: Icon, color }) => (
                    <div
                      key={ext}
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-elevated/50 hover:bg-elevated cursor-pointer transition-colors"
                      onClick={handleDemoUpload}
                    >
                      <Icon className={`w-5 h-5 ${color}`} />
                      <span className="text-xs text-text-muted">{ext}</span>
                    </div>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-elevated hover:bg-elevated/80 cursor-pointer text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">
                  <Upload className="w-4 h-4" />
                  Browse files
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.pptx,.ppt,.csv,.txt,.xlsx,.xls"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelect(file.name, file.type, file);
                    }}
                  />
                </label>
              </>
            )}
          </div>

          {/* Google Drive import */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border-subtle" />
            <span className="text-xs text-text-muted">or import from</span>
            <div className="flex-1 h-px bg-border-subtle" />
          </div>

          <button
            onClick={openGoogleDrive}
            disabled={isDriveLoading}
            className="w-full flex items-center justify-center gap-3 px-5 py-4 rounded-xl border border-border-subtle bg-surface hover:bg-elevated transition-colors group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDriveLoading ? (
              <Loader2 className="w-5 h-5 text-text-muted animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg">
                <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
                <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-20.4 35.3c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47"/>
                <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.5l5.85 13.15z" fill="#ea4335"/>
                <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>
                <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>
                <path d="m73.4 26.5-10.1-17.5c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 23.5h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
              </svg>
            )}
            <span className="text-sm font-medium text-text-secondary group-hover:text-text-primary transition-colors">
              {isDriveLoading ? "Connecting to Google Drive..." : "Google Drive"}
            </span>
          </button>

          {driveError && (
            <div className="bg-neon-red/5 border border-neon-red/20 rounded-xl p-3">
              <p className="text-xs text-neon-red">{driveError}</p>
            </div>
          )}

          {/* Or paste text */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Or paste your content
            </label>
            <textarea
              placeholder="Paste vocabulary lists, notes, lesson content..."
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={5}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border-subtle text-sm placeholder:text-text-muted focus:outline-none focus:border-neon-mint/40 transition-colors resize-none"
            />
          </div>

          {/* Demo hint */}
          <div className="bg-neon-purple/5 border border-neon-purple/20 rounded-xl p-4">
            <p className="text-sm text-neon-purple font-medium mb-1">
              🎮 Demo Mode
            </p>
            <p className="text-xs text-text-secondary">
              Click any file type icon above or the &quot;Generate&quot; button to see a
              demo with narrative writing vocabulary. In production, this will
              use AI to extract content from your actual uploads.
            </p>
          </div>

          {/* Action */}
          <div className="flex justify-end">
            <button
              onClick={handleProcess}
              disabled={!uploadedFile && !pastedText}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neon-mint/90 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              Generate Questions
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ───── STEP 2: Processing ───── */}
      {step === "processing" && (
        <div className="text-center py-16">
          <div className="w-20 h-20 rounded-2xl bg-neon-mint/10 flex items-center justify-center mx-auto mb-6 glow-mint">
            <Loader2 className="w-10 h-10 text-neon-mint animate-spin" />
          </div>
          <h2 className="text-xl font-bold mb-2">Analyzing your content...</h2>
          <p className="text-text-secondary text-sm mb-8 max-w-md mx-auto">
            Extracting concepts, generating questions, and creating smart
            distractors.
          </p>

          {/* Progress bar */}
          <div className="max-w-md mx-auto">
            <div className="h-2 bg-elevated rounded-full overflow-hidden">
              <div
                className="h-full bg-neon-mint rounded-full transition-all duration-500 ease-out"
                style={{ width: `${processingProgress}%` }}
              />
            </div>
            <div className="flex justify-between mt-3 text-xs text-text-muted">
              <span>
                {processingProgress < 30
                  ? "Parsing document..."
                  : processingProgress < 60
                  ? "Extracting concepts..."
                  : processingProgress < 90
                  ? "Generating questions..."
                  : "Finalizing..."}
              </span>
              <span>{processingProgress}%</span>
            </div>
          </div>
        </div>
      )}

      {/* ───── STEP 3: Review ───── */}
      {step === "review" && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-surface border border-border-subtle rounded-xl p-5 flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-neon-mint/10 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-neon-mint" />
              </div>
              <div>
                <p className="text-sm font-medium">Generation Complete</p>
                <p className="text-xs text-text-muted">
                  {concepts.length} concepts · {questions.length} questions
                </p>
              </div>
            </div>
          </div>

          {/* Title edit */}
          <div>
            <label className="block text-sm font-medium mb-2">Game Title</label>
            <input
              type="text"
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40 transition-colors"
            />
          </div>

          {/* Extracted Concepts */}
          <div>
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-neon-purple/10 flex items-center justify-center text-xs text-neon-purple">
                {concepts.length}
              </span>
              Extracted Concepts
            </h3>
            <div className="flex flex-wrap gap-2">
              {concepts.map((c) => (
                <div
                  key={c.id}
                  className="px-3 py-1.5 rounded-lg bg-surface border border-border-subtle text-xs"
                  title={c.definition}
                >
                  <span className="font-medium text-neon-purple">{c.term}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Questions List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-neon-mint/10 flex items-center justify-center text-xs text-neon-mint">
                  {questions.length}
                </span>
                Generated Questions
              </h3>
              <button className="text-xs text-neon-mint flex items-center gap-1 hover:underline">
                <Plus className="w-3 h-3" />
                Add Question
              </button>
            </div>

            <div className="space-y-3">
              {questions.map((q, index) => (
                <div
                  key={q.id}
                  className="bg-surface border border-border-subtle rounded-xl overflow-hidden"
                >
                  {/* Question header */}
                  <div
                    className="flex items-center gap-3 p-4 cursor-pointer hover:bg-elevated/30 transition-colors"
                    onClick={() =>
                      setEditingQuestion(
                        editingQuestion === q.id ? null : q.id
                      )
                    }
                  >
                    <GripVertical className="w-4 h-4 text-text-muted shrink-0" />
                    <span className="text-xs font-mono text-text-muted w-6">
                      {index + 1}.
                    </span>
                    <p className="text-sm flex-1">{q.questionText}</p>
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
                          setEditingQuestion(q.id);
                        }}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1 rounded hover:bg-elevated text-text-muted hover:text-neon-red"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteQuestion(q.id);
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded edit */}
                  {editingQuestion === q.id && (
                    <div className="border-t border-border-subtle p-4 bg-elevated/20 space-y-3">
                      <div>
                        <label className="text-xs text-text-muted mb-1 block">
                          Question
                        </label>
                        <input
                          type="text"
                          value={q.questionText}
                          onChange={(e) =>
                            updateQuestion(q.id, "questionText", e.target.value)
                          }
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
                              updateQuestion(
                                q.id,
                                "correctAnswer",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 rounded-lg bg-surface border border-neon-mint/20 text-sm focus:outline-none focus:border-neon-mint/40"
                          />
                        </div>
                        {q.distractors.map((d, di) => (
                          <div key={di}>
                            <label className="text-xs text-text-muted mb-1 block">
                              Distractor {di + 1}
                            </label>
                            <input
                              type="text"
                              value={d}
                              onChange={(e) => {
                                const newDistractors = [...q.distractors];
                                newDistractors[di] = e.target.value;
                                updateQuestion(
                                  q.id,
                                  "distractors",
                                  newDistractors
                                );
                              }}
                              className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-3">
                        <div className="flex-1">
                          <label className="text-xs text-text-muted mb-1 block">
                            Concept Tag
                          </label>
                          <input
                            type="text"
                            value={q.conceptTag || ""}
                            onChange={(e) =>
                              updateQuestion(
                                q.id,
                                "conceptTag",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-text-muted mb-1 block">
                            Time (sec)
                          </label>
                          <input
                            type="number"
                            value={q.timeLimit}
                            onChange={(e) =>
                              updateQuestion(
                                q.id,
                                "timeLimit",
                                e.target.value
                              )
                            }
                            className="w-20 px-3 py-2 rounded-lg bg-surface border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-between pt-4">
            <button
              onClick={() => {
                setStep("upload");
                setQuestions([]);
                setConcepts([]);
                setUploadedBlob(null);
                setUploadedFile(null);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border-subtle text-text-secondary text-sm font-medium hover:bg-elevated transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Start Over
            </button>
            <button
              onClick={handleCreateGame}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm hover:bg-neon-mint/90 transition-all glow-mint"
            >
              Create Game
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
