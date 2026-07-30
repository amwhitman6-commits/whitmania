"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  PlayCircle,
  Send,
  Edit3,
  BarChart3,
  Users,
  Target,
  Zap,
  Loader2,
} from "lucide-react";
import { getGame, listQuestionsByGame, getGameAnalytics, GameAnalytics } from "@/lib/db";
import type { Game, Question } from "@/types";
import { ShareGame } from "@/components/share-game";
import { useEffect, useState } from "react";
import { conceptPaint } from "@/lib/utils";

export default function GameDetailPage() {
  const params = useParams<{ id: string }>();
  const gameId = params.id;

  const [game, setGame] = useState<Game | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [analytics, setAnalytics] = useState<GameAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [g, qs, a] = await Promise.all([
          getGame(gameId),
          listQuestionsByGame(gameId),
          getGameAnalytics(gameId).catch(() => null),
        ]);
        if (cancelled) return;
        setGame(g);
        setQuestions(qs);
        setAnalytics(a);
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

  if (loading) {
    return (
      <div className="p-6 lg:p-8 max-w-5xl mx-auto flex items-center gap-3 text-muted">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading game...</span>
      </div>
    );
  }

  if (error || !game) {
    return (
      <div className="p-6 lg:p-8 max-w-5xl mx-auto text-center py-20">
        <h1 className="font-display text-xl font-bold mb-2">Game not found</h1>
        <p className="text-muted text-sm mb-6">
          {error ?? "This game may have been deleted."}
        </p>
        <Link
          href="/dashboard/games"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-grass text-on-grass font-semibold text-sm"
        >
          Back to My Games
        </Link>
      </div>
    );
  }

  const hasPlayData = (analytics?.totalAnswers ?? 0) > 0;

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link
          href="/dashboard/games"
          className="p-2 rounded-md hover:bg-fill text-muted hover:text-ink transition-colors mt-1"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="font-display text-2xl font-bold">{game.title}</h1>
            <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-grass/12 text-ink">
              {game.status}
            </span>
          </div>
          {game.description && (
            <p className="text-muted text-sm">{game.description}</p>
          )}
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap gap-3">
        <Link
          href={`/dashboard/games/${game.id}/live`}
          className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-grass text-on-grass font-semibold text-sm hover:bg-grass-hover transition-all"
        >
          <PlayCircle className="w-4 h-4" />
          Host Live Game
        </Link>
        <button className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-cobalt/12 text-ink font-semibold text-sm border border-cobalt/40 hover:bg-cobalt/12 transition-all">
          <Send className="w-4 h-4" />
          Assign Async
        </button>
        <Link
          href={`/dashboard/games/${game.id}/edit`}
          className="flex items-center gap-2 px-5 py-2.5 rounded-md border border-rule text-muted text-sm font-medium hover:bg-fill transition-colors"
        >
          <Edit3 className="w-4 h-4" />
          Edit Questions
        </Link>
        <Link
          href={`/dashboard/games/${game.id}/gradebook`}
          className="flex items-center gap-2 px-5 py-2.5 rounded-md border border-rule text-muted text-sm font-medium hover:bg-fill transition-colors"
        >
          <BarChart3 className="w-4 h-4" />
          Gradebook
        </Link>
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-card border border-rule rounded-md p-5">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-ink" />
            <p className="text-xs text-muted">Questions</p>
          </div>
          <p className="text-2xl font-bold">{questions.length}</p>
        </div>

        <div className="bg-card border border-rule rounded-md p-5">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-4 h-4 text-cobalt" />
            <p className="text-xs text-muted">Times Played</p>
          </div>
          <p className="text-2xl font-bold">{game.playCount}</p>
        </div>

        <div className="bg-card border border-rule rounded-md p-5">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-grass" />
            <p className="text-xs text-muted">Avg Accuracy</p>
          </div>
          <p className="text-2xl font-bold">
            {analytics?.avgAccuracy != null ? `${analytics.avgAccuracy}%` : "—"}
          </p>
        </div>
      </div>

      {/* Two columns: Questions + Analytics */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Questions */}
        <div className="lg:col-span-3 bg-card border border-rule rounded-md">
          <div className="flex items-center justify-between p-5 border-b border-rule">
            <h2 className="font-display font-semibold">Questions</h2>
            <Link
              href={`/dashboard/games/${game.id}/edit`}
              className="text-xs text-grass hover:underline"
            >
              Edit all →
            </Link>
          </div>
          {questions.length === 0 ? (
            <p className="p-6 text-sm text-muted">
              This game has no questions yet.
            </p>
          ) : (
            <div className="divide-y divide-rule max-h-[500px] overflow-y-auto">
              {questions.map((q, i) => (
                <div key={q.id} className="p-4 hover:bg-fill transition-colors">
                  <div className="flex items-start gap-3">
                    <span className="text-xs font-mono text-muted mt-0.5 w-6">{i + 1}.</span>
                    <div className="flex-1">
                      <p className="text-sm mb-2">{q.questionText}</p>
                      {q.distractors.length > 0 ? (
                        <div className="grid grid-cols-2 gap-1.5">
                          {[q.correctAnswer, ...q.distractors].map((opt) => (
                            <div
                              key={opt}
                              className={`text-xs px-2.5 py-1.5 rounded-md ${
                                opt === q.correctAnswer
                                  ? "bg-grass/12 text-ink border border-grass/40"
                                  : "bg-fill text-muted"
                              }`}
                            >
                              {opt === q.correctAnswer && "✓ "}
                              {opt}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs px-2.5 py-1.5 rounded-md bg-grass/12 text-ink border border-grass/40 inline-block">
                          ✓ {q.correctAnswer}
                          <span className="text-muted ml-2">(typed answer)</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Analytics Sidebar */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-rule rounded-md p-5">
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cobalt" />
              Concept Accuracy
            </h3>
            {!hasPlayData ? (
              <p className="text-xs text-muted">
                No results yet. Host this game with your class and accuracy per concept will show up
                here.
              </p>
            ) : (
              <div className="space-y-3">
                {analytics!.conceptBreakdown.map((c) => (
                  <div key={c.concept}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted">{c.concept}</span>
                      <span
                        className="text-xs font-mono font-medium"
                        style={{ color: "var(--ink)" }}
                      >
                        {c.accuracy}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-fill rounded-md overflow-hidden">
                      <div
                        className="h-full rounded-md transition-all"
                        style={{
                          width: `${c.accuracy}%`,
                          backgroundColor:
                            c.accuracy < 60 ? "var(--tomato)" : c.accuracy < 75 ? "var(--marigold)" : "var(--grass)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-card border border-rule rounded-md p-5">
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
              <Target className="w-4 h-4 text-tomato" />
              Most Missed
            </h3>
            {!hasPlayData ? (
              <p className="text-xs text-muted">
                The questions your students struggle with most will appear here after a game.
              </p>
            ) : (
              <div className="space-y-3">
                {analytics!.mostMissed.map((m) => (
                  <div
                    key={m.questionText}
                    className="p-3 rounded-md bg-fill border border-rule"
                  >
                    <p className="text-xs mb-1.5 line-clamp-2">{m.questionText}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1 bg-fill rounded-md overflow-hidden">
                        <div
                          className="h-full bg-tomato rounded-md"
                          style={{ width: `${m.missRate}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-tomato">{m.missRate}% missed</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {game.conceptTags.length > 0 && (
            <div className="bg-card border border-rule rounded-md p-5">
              <h3 className="font-display font-semibold mb-3">Concept Tags</h3>
              <div className="flex flex-wrap gap-2">
                {game.conceptTags.map((tag) => (
                  <span
                    key={tag}
                    className={`border px-3 py-1 rounded-md text-xs font-medium ${conceptPaint(tag)}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <ShareGame gameId={game.id} />
        </div>
      </div>
    </div>
  );
}
