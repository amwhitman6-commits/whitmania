"use client";

import Link from "next/link";
import { Plus, Search, Gamepad2, MoreHorizontal } from "lucide-react";
import { listGames } from "@/lib/db";
import type { Game } from "@/types";
import { useEffect, useState } from "react";

const statusColors: Record<string, string> = {
  draft: "bg-text-muted/20 text-text-muted",
  review: "bg-neon-amber/20 text-neon-amber",
  ready: "bg-neon-mint/20 text-neon-mint",
  live: "bg-neon-red/20 text-neon-red",
  completed: "bg-neon-blue/20 text-neon-blue",
  archived: "bg-text-muted/20 text-text-muted",
};

const statusLabels: Record<string, string> = {
  draft: "Draft",
  review: "In Review",
  ready: "Ready",
  live: "Live",
  completed: "Completed",
  archived: "Archived",
};

export default function GamesListPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    listGames()
      .then(setGames)
      .catch((err) => setLoadError(err.message ?? "Failed to load games"))
      .finally(() => setLoading(false));
  }, []);

  const filteredGames = games.filter((game) => {
    const matchesSearch =
      game.title.toLowerCase().includes(search.toLowerCase()) ||
      game.conceptTags.some((t) =>
        t.toLowerCase().includes(search.toLowerCase())
      );
    const matchesStatus =
      statusFilter === "all" || game.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Games</h1>
          <p className="text-text-secondary text-sm mt-1">
            {loading ? "Loading…" : `${games.length} games total`}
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

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            placeholder="Search games or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm placeholder:text-text-muted focus:outline-none focus:border-neon-mint/40 transition-colors"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["all", "draft", "ready", "live", "completed"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === status
                  ? "bg-neon-mint/10 text-neon-mint border border-neon-mint/20"
                  : "bg-surface border border-border-subtle text-text-secondary hover:text-text-primary"
              }`}
            >
              {status === "all" ? "All" : statusLabels[status]}
            </button>
          ))}
        </div>
      </div>

      {/* Games Grid */}
      {loadError ? (
        <div className="text-center py-20">
          <h3 className="text-lg font-medium mb-2">Couldn&apos;t load games</h3>
          <p className="text-text-secondary text-sm">{loadError}</p>
        </div>
      ) : loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-surface rounded-xl p-5 h-40 animate-pulse" />
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="text-center py-20">
          <Gamepad2 className="w-12 h-12 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No games found</h3>
          <p className="text-text-secondary text-sm mb-6">
            {search
              ? "Try a different search term."
              : "Create your first game to get started!"}
          </p>
          <Link
            href="/dashboard/games/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon-mint text-base-dark font-semibold text-sm"
          >
            <Plus className="w-4 h-4" />
            Create Game
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGames.map((game) => (
            <Link
              key={game.id}
              href={`/dashboard/games/${game.id}`}
              className="card-hover bg-surface rounded-xl p-5 flex flex-col"
            >
              <div className="flex items-start justify-between mb-3">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    statusColors[game.status] || ""
                  }`}
                >
                  {statusLabels[game.status]}
                </span>
                <button
                  className="text-text-muted hover:text-text-primary p-1"
                  onClick={(e) => e.preventDefault()}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              <h3 className="font-semibold mb-1">{game.title}</h3>
              {game.description && (
                <p className="text-text-secondary text-xs mb-3 line-clamp-2">
                  {game.description}
                </p>
              )}

              <div className="mt-auto pt-3 border-t border-border-subtle flex items-center justify-between">
                <div className="flex gap-3">
                  <span className="text-xs text-text-muted">
                    {game.questionCount} Q&apos;s
                  </span>
                  {game.playCount > 0 && (
                    <span className="text-xs text-text-muted">
                      {game.playCount} plays
                    </span>
                  )}
                </div>
                {game.avgAccuracy && (
                  <span className="text-xs font-mono text-neon-mint">
                    {game.avgAccuracy}%
                  </span>
                )}
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                {game.conceptTags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md bg-elevated text-text-muted text-xs"
                  >
                    {tag}
                  </span>
                ))}
                {game.conceptTags.length > 3 && (
                  <span className="px-2 py-0.5 rounded-md bg-elevated text-text-muted text-xs">
                    +{game.conceptTags.length - 3}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
