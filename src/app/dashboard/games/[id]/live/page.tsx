"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  PlayCircle,
  PauseCircle,
  SkipForward,
  Users,
  Trophy,
  Clock,
  CheckCircle2,
  XCircle,
  BarChart3,
} from "lucide-react";
import { DEMO_GAMES, DEMO_QUESTIONS, DEMO_PLAYERS } from "@/lib/demo-data";
import type { PlayerState, Question } from "@/types";

type GamePhase = "lobby" | "question" | "results" | "leaderboard" | "finished";

export default function LiveGamePage() {
  const game = DEMO_GAMES[0];
  const [phase, setPhase] = useState<GamePhase>("lobby");
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [showResults, setShowResults] = useState(false);

  // Simulate players joining in lobby
  useEffect(() => {
    if (phase !== "lobby") return;
    const interval = setInterval(() => {
      setPlayers((prev) => {
        if (prev.length >= DEMO_PLAYERS.length) {
          clearInterval(interval);
          return prev;
        }
        return [...prev, { ...DEMO_PLAYERS[prev.length], score: 0, correctCount: 0, totalAnswered: 0, streak: 0, accuracy: 0 }];
      });
    }, 800);
    return () => clearInterval(interval);
  }, [phase]);

  // Timer countdown
  useEffect(() => {
    if (phase !== "question" || timeLeft <= 0) return;
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, timeLeft]);

  // Simulate answers coming in
  useEffect(() => {
    if (phase !== "question") return;
    const interval = setInterval(() => {
      setAnsweredCount((prev) => {
        if (prev >= players.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 600);
    return () => clearInterval(interval);
  }, [phase, players.length]);

  const question = DEMO_QUESTIONS[currentQ];

  const startGame = () => {
    setPhase("question");
    setTimeLeft(question?.timeLimit || 20);
    setAnsweredCount(0);
  };

  const showQuestionResults = () => {
    setPhase("results");
    // Update player scores with demo data
    setPlayers(
      DEMO_PLAYERS.slice(0, players.length).map((p, i) => ({
        ...p,
        score: Math.round(p.score * ((currentQ + 1) / DEMO_QUESTIONS.length)),
        correctCount: Math.round(p.correctCount * ((currentQ + 1) / DEMO_QUESTIONS.length)),
        totalAnswered: currentQ + 1,
      }))
    );
  };

  const showLeaderboard = () => {
    setPhase("leaderboard");
  };

  const nextQuestion = () => {
    if (currentQ + 1 >= DEMO_QUESTIONS.length) {
      setPhase("finished");
      setPlayers(DEMO_PLAYERS.slice(0, players.length));
      return;
    }
    setCurrentQ((prev) => prev + 1);
    setPhase("question");
    setTimeLeft(DEMO_QUESTIONS[currentQ + 1]?.timeLimit || 20);
    setAnsweredCount(0);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <div className="h-14 border-b border-border-subtle flex items-center justify-between px-4 bg-surface/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/games/${game.id}`}
            className="p-1.5 rounded-lg hover:bg-elevated text-text-muted"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <p className="text-sm font-semibold">{game.title}</p>
            <p className="text-xs text-text-muted">
              Code: <span className="text-neon-cyan font-mono">{game.gameCode}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-sm text-text-secondary">
            <Users className="w-4 h-4" />
            {players.length}
          </div>
          <div className="text-xs text-text-muted">
            Q {currentQ + 1}/{DEMO_QUESTIONS.length}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-6">
        {/* ───── LOBBY ───── */}
        {phase === "lobby" && (
          <div className="text-center max-w-xl mx-auto w-full">
            <div className="bg-surface border border-border-subtle rounded-2xl p-8 glow-cyan mb-6">
              <p className="text-text-muted text-sm mb-2">Join at</p>
              <p className="text-lg text-text-secondary mb-3 font-medium">masteryarcade.com/join</p>
              <div className="flex justify-center gap-2 mb-6">
                {(game.gameCode || "").split("").map((char, i) => (
                  <div
                    key={i}
                    className="w-14 h-16 rounded-xl bg-elevated border border-border-subtle flex items-center justify-center text-3xl font-bold text-neon-cyan"
                  >
                    {char}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-2 text-sm text-text-secondary">
                <Users className="w-4 h-4" />
                {players.length} player{players.length !== 1 ? "s" : ""} joined
              </div>
            </div>

            {/* Player list */}
            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {players.map((p) => (
                <div
                  key={p.studentId}
                  className="px-3 py-1.5 rounded-full text-sm font-medium animate-pulse"
                  style={{
                    backgroundColor: p.avatarColor + "20",
                    color: p.avatarColor,
                    borderWidth: 1,
                    borderColor: p.avatarColor + "30",
                  }}
                >
                  {p.displayName}
                </div>
              ))}
            </div>

            <button
              onClick={startGame}
              disabled={players.length === 0}
              className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-neon-mint text-base-dark font-bold text-base mx-auto disabled:opacity-40 hover:bg-neon-mint/90 transition-all glow-mint"
            >
              <PlayCircle className="w-5 h-5" />
              Start Game
            </button>
          </div>
        )}

        {/* ───── QUESTION ───── */}
        {phase === "question" && question && (
          <div className="w-full max-w-3xl mx-auto">
            {/* Timer + progress */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Clock className={`w-5 h-5 ${timeLeft <= 5 ? "text-neon-red animate-pulse" : "text-neon-cyan"}`} />
                <span className={`text-2xl font-mono font-bold ${timeLeft <= 5 ? "text-neon-red" : "text-neon-cyan"}`}>
                  {timeLeft}s
                </span>
              </div>
              <div className="text-sm text-text-muted">
                {answeredCount}/{players.length} answered
              </div>
            </div>

            {/* Question */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-8 mb-6">
              <p className="text-xs text-text-muted mb-2">Question {currentQ + 1}</p>
              <h2 className="text-xl font-bold leading-relaxed">
                {question.questionText}
              </h2>
            </div>

            {/* Answer options */}
            <div className="grid grid-cols-2 gap-3 mb-8">
              {[question.correctAnswer, ...question.distractors]
                .sort(() => Math.random() - 0.5)
                .map((opt, i) => {
                  const colors = [
                    "border-neon-mint/30 bg-neon-mint/5",
                    "border-neon-blue/30 bg-neon-blue/5",
                    "border-neon-purple/30 bg-neon-purple/5",
                    "border-neon-amber/30 bg-neon-amber/5",
                  ];
                  return (
                    <div
                      key={opt}
                      className={`p-4 rounded-xl border ${colors[i]} text-center font-medium`}
                    >
                      {opt}
                    </div>
                  );
                })}
            </div>

            {/* Teacher controls */}
            <div className="flex justify-center gap-3">
              <button
                onClick={showQuestionResults}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm"
              >
                <SkipForward className="w-4 h-4" />
                Show Results
              </button>
            </div>
          </div>
        )}

        {/* ───── RESULTS ───── */}
        {phase === "results" && question && (
          <div className="w-full max-w-3xl mx-auto text-center">
            <h2 className="text-lg font-bold mb-6">
              {question.questionText}
            </h2>

            <div className="grid grid-cols-2 gap-3 mb-8">
              {[question.correctAnswer, ...question.distractors].map((opt) => (
                <div
                  key={opt}
                  className={`p-4 rounded-xl border text-center font-medium ${
                    opt === question.correctAnswer
                      ? "border-neon-mint bg-neon-mint/10 text-neon-mint"
                      : "border-border-subtle bg-elevated/50 text-text-muted"
                  }`}
                >
                  {opt === question.correctAnswer && (
                    <CheckCircle2 className="w-4 h-4 inline mr-2" />
                  )}
                  {opt !== question.correctAnswer && (
                    <XCircle className="w-4 h-4 inline mr-2 opacity-50" />
                  )}
                  {opt}
                </div>
              ))}
            </div>

            <div className="flex justify-center gap-3">
              <button
                onClick={showLeaderboard}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-purple/10 text-neon-purple border border-neon-purple/20 font-semibold text-sm"
              >
                <Trophy className="w-4 h-4" />
                Leaderboard
              </button>
              <button
                onClick={nextQuestion}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm"
              >
                <SkipForward className="w-4 h-4" />
                {currentQ + 1 >= DEMO_QUESTIONS.length ? "Finish" : "Next Question"}
              </button>
            </div>
          </div>
        )}

        {/* ───── LEADERBOARD ───── */}
        {phase === "leaderboard" && (
          <div className="w-full max-w-md mx-auto">
            <h2 className="text-xl font-bold text-center mb-6 flex items-center justify-center gap-2">
              <Trophy className="w-5 h-5 text-neon-amber" />
              Leaderboard
            </h2>
            <div className="space-y-2">
              {players
                .sort((a, b) => b.score - a.score)
                .map((p, i) => (
                  <div
                    key={p.studentId}
                    className={`flex items-center gap-3 p-3 rounded-xl ${
                      i === 0
                        ? "bg-neon-amber/10 border border-neon-amber/20"
                        : i === 1
                        ? "bg-text-secondary/5 border border-text-secondary/10"
                        : i === 2
                        ? "bg-neon-amber/5 border border-neon-amber/10"
                        : "bg-surface border border-border-subtle"
                    }`}
                  >
                    <span className="w-7 text-center font-bold text-sm">
                      {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}`}
                    </span>
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-base-dark"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.displayName.split(" ").map((w) => w[0]).join("")}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{p.displayName}</p>
                      <p className="text-xs text-text-muted">{p.accuracy}% accuracy</p>
                    </div>
                    <span className="text-sm font-mono font-bold text-neon-amber">
                      {p.score.toLocaleString()}
                    </span>
                  </div>
                ))}
            </div>
            <div className="mt-6 flex justify-center">
              <button
                onClick={nextQuestion}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm"
              >
                <SkipForward className="w-4 h-4" />
                {currentQ + 1 >= DEMO_QUESTIONS.length ? "Finish Game" : "Next Question"}
              </button>
            </div>
          </div>
        )}

        {/* ───── FINISHED ───── */}
        {phase === "finished" && (
          <div className="w-full max-w-lg mx-auto text-center">
            <div className="text-6xl mb-6">🏆</div>
            <h2 className="text-3xl font-bold mb-2">Game Over!</h2>
            <p className="text-text-secondary mb-8">
              Great game! Study plans have been generated for all students.
            </p>

            {/* Top 3 */}
            <div className="flex justify-center gap-4 mb-8">
              {players.slice(0, 3).map((p, i) => (
                <div key={p.studentId} className="text-center">
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center text-lg font-bold text-base-dark mx-auto mb-2 ${
                      i === 0 ? "ring-4 ring-neon-amber/30" : ""
                    }`}
                    style={{ backgroundColor: p.avatarColor }}
                  >
                    {p.displayName.split(" ").map((w) => w[0]).join("")}
                  </div>
                  <p className="text-sm font-medium">{p.displayName}</p>
                  <p className="text-xs font-mono text-neon-amber">
                    {p.score.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex justify-center gap-3">
              <Link
                href={`/dashboard/games/${game.id}`}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border-subtle text-text-secondary text-sm font-medium hover:bg-elevated"
              >
                <BarChart3 className="w-4 h-4" />
                View Analytics
              </Link>
              <Link
                href="/dashboard"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
