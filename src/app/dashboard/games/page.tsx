"use client";

import Link from "next/link";
import { Plus, Search, MoreHorizontal, Pencil, Share2, Archive, RotateCcw } from "lucide-react";
import { archiveGame, listGames, restoreGame } from "@/lib/db";
import type { Game } from "@/types";
import { useEffect, useState } from "react";
import { Turtle } from "@/components/ui/turtle";
import { RedeemShareCode } from "@/components/redeem-share-code";
import { conceptPaint } from "@/lib/utils";

const statusColors: Record<string, string> = {
  draft: "border border-rule bg-fill text-muted",
  review: "border border-marigold/50 bg-marigold/18 text-ink",
  ready: "border border-grass/40 bg-grass/12 text-ink",
  live: "border border-tomato/40 bg-tomato/10 text-ink",
  completed: "border border-cobalt/40 bg-cobalt/12 text-ink",
  archived: "border border-rule bg-fill text-muted",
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
  const [menuFor, setMenuFor] = useState<string | null>(null);

  // Archived games are fetched only when their filter is selected, so the
  // normal list stays exactly what it was.
  const showingArchived = statusFilter === "archived";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const g = await listGames({ includeArchived: showingArchived });
        if (!cancelled) setGames(g);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Failed to load games");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showingArchived]);

  // Close the ⋯ menu on any outside click.
  useEffect(() => {
    if (!menuFor) return;
    const close = () => setMenuFor(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menuFor]);

  async function onArchive(game: Game) {
    setMenuFor(null);
    // Drop it from view immediately, then confirm with the server.
    setGames((prev) => prev.filter((g) => g.id !== game.id));
    try {
      await archiveGame(game.id);
    } catch (err) {
      setGames((prev) => [game, ...prev]);
      setLoadError(err instanceof Error ? err.message : "Couldn't archive that game.");
    }
  }

  async function onRestore(game: Game) {
    setMenuFor(null);
    setGames((prev) => prev.filter((g) => g.id !== game.id));
    try {
      await restoreGame(game.id);
    } catch (err) {
      setGames((prev) => [game, ...prev]);
      setLoadError(err instanceof Error ? err.message : "Couldn't restore that game.");
    }
  }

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
          <h1 className="font-display text-2xl font-bold">My Games</h1>
          <p className="text-muted text-sm mt-1">
            {loading ? "Loading…" : `${games.length} games total`}
          </p>
        </div>
        <Link
          href="/dashboard/games/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-grass text-on-grass font-semibold text-sm hover:bg-grass-hover transition-all"
        >
          <Plus className="w-4 h-4" />
          Create Game
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search my games or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-md bg-card border border-rule text-sm placeholder:text-muted focus:outline-none focus:border-grass/40 transition-colors"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["all", "draft", "ready", "live", "completed", "archived"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                statusFilter === status
                  ? "bg-grass/12 text-ink border border-grass/40"
                  : "bg-card border border-rule text-muted hover:text-ink"
              }`}
            >
              {status === "all" ? "All" : statusLabels[status]}
            </button>
          ))}
        </div>
      </div>

      {/* Redeeming someone else's code, which the search box above can't do */}
      <div className="border border-rule bg-card rounded-md p-4">
        <RedeemShareCode />
      </div>

      {/* Games Grid */}
      {loadError ? (
        <div className="text-center py-20">
          <h3 className="font-display text-lg font-medium mb-2">Couldn&apos;t load games</h3>
          <p className="text-muted text-sm">{loadError}</p>
        </div>
      ) : loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-card rounded-md p-5 h-40 animate-pulse" />
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="text-center py-20">
          <Turtle mood="waiting" className="w-28 mx-auto mb-4" />
          <h3 className="font-display text-lg font-medium mb-2">No games found</h3>
          <p className="text-muted text-sm mb-6">
            {search
              ? "Try a different search term."
              : "Create your first game to get started!"}
          </p>
          <Link
            href="/dashboard/games/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-grass text-on-grass font-semibold text-sm"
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
              className="border border-rule transition-colors hover:border-grass bg-card rounded-md p-5 flex flex-col"
            >
              <div className="flex items-start justify-between mb-3">
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                    statusColors[game.status] || ""
                  }`}
                >
                  {statusLabels[game.status]}
                </span>
                {/*
                  Was a no-op button (DB_AUDIT F7/F9). The card is a Link, so
                  every item here has to stop the click bubbling up to it.
                */}
                <div className="relative">
                  <button
                    aria-label="Game options"
                    className="text-muted hover:text-ink p-1"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setMenuFor(menuFor === game.id ? null : game.id);
                    }}
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  {menuFor === game.id && (
                    <div
                      className="absolute right-0 top-7 z-20 w-40 bg-card border border-rule rounded-md shadow-lg overflow-hidden"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                    >
                      {showingArchived ? (
                        <button
                          onClick={() => onRestore(game)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-fill"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Restore
                        </button>
                      ) : (
                        <>
                          <Link
                            href={`/dashboard/games/${game.id}/edit`}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-fill"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit questions
                          </Link>
                          <Link
                            href={`/dashboard/games/${game.id}`}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-fill"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            Share
                          </Link>
                          <button
                            onClick={() => onArchive(game)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-fill border-t border-rule"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            Archive
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <h3 className="font-display font-semibold mb-1">{game.title}</h3>
              {game.description && (
                <p className="text-muted text-xs mb-3 line-clamp-2">
                  {game.description}
                </p>
              )}

              <div className="mt-auto pt-3 border-t border-rule flex items-center justify-between">
                <div className="flex gap-3">
                  <span className="text-xs text-muted">
                    {game.questionCount} Q&apos;s
                  </span>
                  {game.playCount > 0 && (
                    <span className="text-xs text-muted">
                      {game.playCount} plays
                    </span>
                  )}
                </div>
                {game.avgAccuracy && (
                  <span className="text-xs font-mono text-grass">
                    {game.avgAccuracy}%
                  </span>
                )}
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                {game.conceptTags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className={`border px-2 py-0.5 rounded-md text-xs ${conceptPaint(tag)}`}
                  >
                    {tag}
                  </span>
                ))}
                {game.conceptTags.length > 3 && (
                  <span className="px-2 py-0.5 rounded-md bg-fill text-muted text-xs">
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
