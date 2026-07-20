"use client";

import Link from "next/link";
import {
  Gamepad2,
  Users,
  Target,
  TrendingUp,
  Plus,
  PlayCircle,
  Clock,
  ArrowRight,
} from "lucide-react";
import { listGames, getDashboardStats, DashboardStats } from "@/lib/db";
import type { Game } from "@/types";
import { useEffect, useState } from "react";

const statusColors: Record<string, string> = {
  draft: "bg-text-muted/20 text-text-muted",
  review: "bg-neon-amber/20 text-neon-amber",
  ready: "bg-neon-mint/20 text-neon-mint",
  live: "bg-neon-red/20 text-neon-red",
  completed: "bg-neon-blue/20 text-neon-blue",
};

export default function DashboardPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    listGames().then(setGames).catch(() => setGames([]));
    getDashboardStats().then(setStats).catch(() => setStats(null));
  }, []);

  const statCards = [
    {
      label: "Active Games",
      value: stats ? stats.activeGames : "—",
      icon: Gamepad2,
      color: "text-neon-mint",
      bgColor: "bg-neon-mint/10",
    },
    {
      label: "Total Students",
      value: stats ? stats.totalStudents : "—",
      icon: Users,
      color: "text-neon-blue",
      bgColor: "bg-neon-blue/10",
    },
    {
      label: "Avg Accuracy",
      value: stats?.avgAccuracy != null ? `${stats.avgAccuracy}%` : "—",
      icon: Target,
      color: "text-neon-purple",
      bgColor: "bg-neon-purple/10",
    },
    {
      label: "Games Played",
      value: stats ? stats.gamesPlayed : "—",
      icon: TrendingUp,
      color: "text-neon-amber",
      bgColor: "bg-neon-amber/10",
    },
  ];

  const recentGames = games.slice(0, 5);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome back! 👋</h1>
          <p className="text-text-secondary text-sm mt-1">
            Here&apos;s what&apos;s happening with your games.
          </p>
        </div>
        <Link
          href="/dashboard/games/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm hover:bg-neon-mint/90 transition-all glow-mint"
        >
          <Plus className="w-4 h-4" />
          Create Game
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bgColor }) => (
          <div
            key={label}
            className="bg-surface border border-border-subtle rounded-xl p-5"
          >
            <div className="flex items-center gap-3 mb-3">
              <div
                className={`w-10 h-10 rounded-lg ${bgColor} flex items-center justify-center`}
              >
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-text-muted mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Two columns: Recent Games + Quick Actions */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Games */}
        <div className="lg:col-span-2 bg-surface border border-border-subtle rounded-xl">
          <div className="flex items-center justify-between p-5 border-b border-border-subtle">
            <h2 className="font-semibold">Recent Games</h2>
            <Link
              href="/dashboard/games"
              className="text-xs text-neon-mint hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {recentGames.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-text-secondary">
                No games yet — create your first one!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {recentGames.map((game) => (
                <Link
                  key={game.id}
                  href={`/dashboard/games/${game.id}`}
                  className="flex items-center gap-4 p-5 hover:bg-elevated/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-elevated flex items-center justify-center text-lg">
                    {game.status === "live" ? "🔴" : game.status === "ready" ? "🟢" : "📝"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{game.title}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-text-muted">
                        {game.questionCount} questions
                      </span>
                      {game.playCount > 0 && (
                        <span className="text-xs text-text-muted">
                          {game.playCount} plays
                        </span>
                      )}
                      {game.avgAccuracy && (
                        <span className="text-xs text-text-muted">
                          {game.avgAccuracy}% avg accuracy
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      statusColors[game.status] || ""
                    }`}
                  >
                    {game.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          <div className="bg-surface border border-border-subtle rounded-xl p-5">
            <h2 className="font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link
                href="/dashboard/games/new"
                className="flex items-center gap-3 p-3 rounded-lg bg-elevated hover:bg-elevated/80 transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-neon-mint/10 flex items-center justify-center">
                  <Plus className="w-4 h-4 text-neon-mint" />
                </div>
                <div>
                  <p className="text-sm font-medium">New Game</p>
                  <p className="text-xs text-text-muted">Upload & generate</p>
                </div>
              </Link>

              {recentGames[0] && (
                <Link
                  href={`/dashboard/games/${recentGames[0].id}/live`}
                  className="flex items-center gap-3 p-3 rounded-lg bg-elevated hover:bg-elevated/80 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-neon-purple/10 flex items-center justify-center">
                    <PlayCircle className="w-4 h-4 text-neon-purple" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Host Live Game</p>
                    <p className="text-xs text-text-muted">Start a session now</p>
                  </div>
                </Link>
              )}

              <div className="flex items-center gap-3 p-3 rounded-lg bg-elevated/50">
                <div className="w-9 h-9 rounded-lg bg-neon-amber/10 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-neon-amber" />
                </div>
                <div>
                  <p className="text-sm font-medium">Assign Homework</p>
                  <p className="text-xs text-text-muted">Async game mode</p>
                </div>
              </div>
            </div>
          </div>

          {/* Top Concepts Needing Review */}
          <div className="bg-surface border border-border-subtle rounded-xl p-5">
            <h2 className="font-semibold mb-4">Concepts to Reteach</h2>
            {!stats || stats.conceptsToReteach.length === 0 ? (
              <p className="text-sm text-text-secondary">
                No data yet — insights appear after students play.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.conceptsToReteach
                  .sort((a, b) => a.accuracy - b.accuracy)
                  .map((concept) => (
                    <div key={concept.concept} className="flex items-center gap-3">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{concept.concept}</p>
                        <div className="mt-1 h-1.5 bg-elevated rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${concept.accuracy}%`,
                              backgroundColor:
                                concept.accuracy < 60
                                  ? "#fca5a5"
                                  : concept.accuracy < 75
                                  ? "#fbbf24"
                                  : "#6ee7b7",
                            }}
                          />
                        </div>
                      </div>
                      <span
                        className="text-sm font-mono font-medium"
                        style={{
                          color:
                            concept.accuracy < 60
                              ? "#fca5a5"
                              : concept.accuracy < 75
                              ? "#fbbf24"
                              : "#6ee7b7",
                        }}
                      >
                        {concept.accuracy}%
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
