"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Gamepad2,
  Clock,
  Zap,
  Trophy,
  Flame,
  Shield,
  Star,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { DEMO_QUESTIONS, DEMO_PLAYERS, AVAILABLE_POWERUPS } from "@/lib/demo-data";
import { calculateScore, generateDisplayName } from "@/lib/utils";
import type { Question, Powerup } from "@/types";

type Phase = "waiting" | "playing" | "answer_result" | "leaderboard" | "study_plan";

export default function PlayGamePage() {
  const [phase, setPhase] = useState<Phase>("waiting");
  const [playerName] = useState(generateDisplayName());
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [answers, setAnswers] = useState<{ questionId: string; correct: boolean }[]>([]);
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);
  const [powerups] = useState<Powerup[]>([AVAILABLE_POWERUPS[2]]); // Demo: give one powerup
  const [multiplierActive, setMultiplierActive] = useState(false);

  const question = DEMO_QUESTIONS[currentQ];
  const totalQuestions = DEMO_QUESTIONS.length;

  // Shuffle options when question changes
  useEffect(() => {
    if (!question) return;
    const opts = [question.correctAnswer, ...question.distractors];
    setShuffledOptions(opts.sort(() => Math.random() - 0.5));
  }, [currentQ, question]);

  // Auto-start after "waiting" for 3 seconds
  useEffect(() => {
    if (phase !== "waiting") return;
    const timer = setTimeout(() => {
      setPhase("playing");
      setTimeLeft(DEMO_QUESTIONS[0]?.timeLimit || 20);
    }, 2000);
    return () => clearTimeout(timer);
  }, [phase]);

  // Timer
  useEffect(() => {
    if (phase !== "playing" || timeLeft <= 0) return;
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, timeLeft]);

  // Auto-submit on timeout
  useEffect(() => {
    if (phase === "playing" && timeLeft === 0 && selectedAnswer === null) {
      handleAnswer("__timeout__");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  const handleAnswer = (answer: string) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(answer);

    const correct = answer === question.correctAnswer;
    setIsCorrect(correct);

    const timeTaken = ((question.timeLimit - timeLeft) * 1000);
    const scoreResult = calculateScore(
      correct,
      timeTaken,
      question.timeLimit * 1000,
      correct ? streak : 0
    );

    const earned = multiplierActive ? scoreResult.points * 2 : scoreResult.points;
    setPointsEarned(earned);
    setScore((prev) => prev + earned);
    setStreak(correct ? streak + 1 : 0);
    setAnswers((prev) => [...prev, { questionId: question.id, correct }]);
    setMultiplierActive(false);

    setTimeout(() => setPhase("answer_result"), 500);
  };

  const nextQuestion = () => {
    if (currentQ + 1 >= totalQuestions) {
      setPhase("study_plan");
      return;
    }
    setCurrentQ((prev) => prev + 1);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setPointsEarned(0);
    setPhase("playing");
    setTimeLeft(DEMO_QUESTIONS[currentQ + 1]?.timeLimit || 20);
  };

  const accuracy = answers.length > 0
    ? Math.round((answers.filter((a) => a.correct).length / answers.length) * 100)
    : 0;

  const optionColors = [
    { bg: "bg-neon-mint/10", border: "border-neon-mint/30", text: "text-neon-mint" },
    { bg: "bg-neon-blue/10", border: "border-neon-blue/30", text: "text-neon-blue" },
    { bg: "bg-neon-purple/10", border: "border-neon-purple/30", text: "text-neon-purple" },
    { bg: "bg-neon-amber/10", border: "border-neon-amber/30", text: "text-neon-amber" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-base-dark">
      {/* Top bar */}
      <div className="h-14 border-b border-border-subtle flex items-center justify-between px-4 bg-surface/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-neon-mint" />
          <span className="text-sm font-bold text-neon-mint">Mastery Arcade</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <Flame className={`w-4 h-4 ${streak > 0 ? "text-neon-amber" : "text-text-muted"}`} />
            <span className={streak > 0 ? "text-neon-amber font-bold" : "text-text-muted"}>
              {streak}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4 text-neon-cyan" />
            <span className="text-neon-cyan font-bold font-mono">
              {score.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center p-4">
        {/* ───── WAITING ───── */}
        {phase === "waiting" && (
          <div className="text-center">
            <div className="w-16 h-16 rounded-2xl bg-neon-mint/10 flex items-center justify-center mx-auto mb-6 animate-pulse">
              <Gamepad2 className="w-8 h-8 text-neon-mint" />
            </div>
            <h2 className="text-xl font-bold mb-2">Get Ready!</h2>
            <p className="text-text-secondary text-sm mb-2">
              Playing as <span className="text-neon-cyan font-medium">{playerName}</span>
            </p>
            <p className="text-text-muted text-xs">Game starting...</p>
          </div>
        )}

        {/* ───── PLAYING ───── */}
        {phase === "playing" && question && (
          <div className="w-full max-w-2xl mx-auto">
            {/* Timer bar */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Clock
                    className={`w-5 h-5 ${
                      timeLeft <= 5 ? "text-neon-red animate-pulse" : "text-neon-cyan"
                    }`}
                  />
                  <span
                    className={`text-xl font-mono font-bold ${
                      timeLeft <= 5 ? "text-neon-red" : "text-neon-cyan"
                    }`}
                  >
                    {timeLeft}
                  </span>
                </div>
                <span className="text-xs text-text-muted">
                  {currentQ + 1} / {totalQuestions}
                </span>
              </div>
              <div className="h-1 bg-elevated rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${
                    timeLeft <= 5 ? "bg-neon-red" : "bg-neon-cyan"
                  }`}
                  style={{
                    width: `${(timeLeft / question.timeLimit) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Question */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-6 mb-5 text-center">
              <h2 className="text-lg font-bold leading-relaxed">
                {question.questionText}
              </h2>
            </div>

            {/* Options */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              {shuffledOptions.map((opt, i) => {
                const colors = optionColors[i % optionColors.length];
                return (
                  <button
                    key={opt}
                    onClick={() => handleAnswer(opt)}
                    disabled={selectedAnswer !== null}
                    className={`p-5 rounded-xl border-2 ${colors.border} ${colors.bg} font-medium text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Powerups */}
            {powerups.length > 0 && (
              <div className="flex justify-center gap-2">
                {powerups.map((p) => (
                  <button
                    key={p.type}
                    onClick={() => {
                      if (p.type === "multiplier") setMultiplierActive(true);
                    }}
                    disabled={multiplierActive}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      multiplierActive
                        ? "bg-neon-amber/20 border-neon-amber/30 text-neon-amber"
                        : "bg-elevated border-border-subtle text-text-secondary hover:border-neon-amber/30"
                    }`}
                  >
                    <span>{p.icon}</span>
                    {p.name}
                    {multiplierActive && " (Active!)"}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ───── ANSWER RESULT ───── */}
        {phase === "answer_result" && (
          <div className="text-center w-full max-w-md mx-auto">
            <div
              className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 ${
                isCorrect ? "bg-neon-mint/10 glow-mint" : "bg-neon-red/10"
              }`}
            >
              <span className="text-4xl">{isCorrect ? "✅" : "❌"}</span>
            </div>
            <h2 className={`text-2xl font-bold mb-2 ${isCorrect ? "text-neon-mint" : "text-neon-red"}`}>
              {isCorrect ? "Correct!" : "Not quite!"}
            </h2>
            {!isCorrect && (
              <p className="text-text-secondary text-sm mb-2">
                The answer was:{" "}
                <span className="text-neon-mint font-medium">
                  {question?.correctAnswer}
                </span>
              </p>
            )}
            {pointsEarned > 0 && (
              <div className="flex items-center justify-center gap-2 mb-2">
                <Zap className="w-5 h-5 text-neon-amber" />
                <span className="text-xl font-bold text-neon-amber">
                  +{pointsEarned.toLocaleString()}
                </span>
              </div>
            )}
            {streak > 1 && (
              <p className="text-neon-amber text-sm flex items-center justify-center gap-1">
                <Flame className="w-4 h-4" />
                {streak} streak! 🔥
              </p>
            )}
            <button
              onClick={nextQuestion}
              className="mt-6 flex items-center gap-2 px-6 py-3 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm mx-auto hover:bg-neon-mint/90"
            >
              {currentQ + 1 >= totalQuestions ? "See Results" : "Next Question"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ───── STUDY PLAN ───── */}
        {phase === "study_plan" && (
          <div className="w-full max-w-lg mx-auto">
            <div className="text-center mb-8">
              <div className="text-5xl mb-4">🎯</div>
              <h2 className="text-2xl font-bold mb-2">Game Complete!</h2>
              <div className="flex items-center justify-center gap-6 mt-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-neon-cyan font-mono">
                    {score.toLocaleString()}
                  </p>
                  <p className="text-xs text-text-muted">Score</p>
                </div>
                <div className="w-px h-10 bg-border-subtle" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-neon-mint font-mono">
                    {accuracy}%
                  </p>
                  <p className="text-xs text-text-muted">Accuracy</p>
                </div>
                <div className="w-px h-10 bg-border-subtle" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-neon-amber font-mono">
                    {answers.filter((a) => a.correct).length}/{answers.length}
                  </p>
                  <p className="text-xs text-text-muted">Correct</p>
                </div>
              </div>
            </div>

            {/* Study Plan */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-6">
              <h3 className="font-semibold mb-1 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-neon-purple" />
                Your Study Plan
              </h3>
              <p className="text-xs text-text-muted mb-4">
                Practice the concepts you missed to build mastery.
              </p>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { mode: "Flashcards", icon: "🃏", desc: "Review key terms" },
                  { mode: "Matching", icon: "🔗", desc: "Match concepts & definitions" },
                  { mode: "Fill-in-the-Blank", icon: "✏️", desc: "Complete sentences" },
                  { mode: "Retry Quiz", icon: "🔄", desc: "Try missed questions again" },
                  { mode: "Connections", icon: "🧩", desc: "Group related concepts" },
                  { mode: "Crossword", icon: "📝", desc: "Vocabulary puzzle" },
                ].map(({ mode, icon, desc }) => (
                  <button
                    key={mode}
                    className="p-4 rounded-xl bg-elevated border border-border-subtle hover:border-neon-purple/30 transition-all text-left"
                  >
                    <span className="text-xl mb-2 block">{icon}</span>
                    <p className="text-sm font-medium">{mode}</p>
                    <p className="text-xs text-text-muted">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 text-center">
              <Link
                href="/join"
                className="text-sm text-text-muted hover:text-neon-mint transition-colors"
              >
                ← Back to Join
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
