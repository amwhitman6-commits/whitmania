"use client";

// Real gameplay only. This page used to render the hardcoded sample figures
// even against a live database, so every number on it was fiction, which is
// finding F6 in docs/DB_AUDIT.md. Nothing here
// is computed unless students have actually answered something; when they
// haven't, the page says so rather than showing convincing zeroes.

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Users,
  Target,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  Loader2,
  Clock,
} from "lucide-react";
import { getTeacherAnalytics, type TeacherAnalytics } from "@/lib/db";

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function accuracyColor(pct: number) {
  if (pct >= 80) return "var(--grass)";
  if (pct >= 60) return "var(--marigold)";
  return "var(--tomato)";
}

export default function AnalyticsPage() {
  const [data, setData] = useState<TeacherAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getTeacherAnalytics()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Couldn't load your analytics.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const header = (
    <div>
      <h1 className="font-display text-2xl font-bold">Analytics</h1>
      <p className="text-muted text-sm mt-1">
        Class performance across every game you have hosted.
      </p>
    </div>
  );

  if (loading) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        {header}
        <div className="flex items-center gap-3 text-muted">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Reading your games...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        {header}
        <div className="flex items-start gap-3 bg-tomato/10 border border-tomato/40 rounded-md p-4">
          <AlertTriangle className="w-5 h-5 text-tomato shrink-0 mt-0.5" />
          <p className="text-sm text-muted">{error ?? "Couldn't load your analytics."}</p>
        </div>
      </div>
    );
  }

  // Nothing has been played. Saying that plainly beats a wall of zeroes that
  // looks like a broken page.
  if (data.totalAnswers === 0) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        {header}
        <div className="text-center py-20 border-2 border-dashed border-rule rounded-md">
          <BarChart3 className="w-8 h-8 text-muted mx-auto mb-4" />
          <h2 className="font-display font-bold mb-2">No gameplay yet</h2>
          <p className="text-muted text-sm mb-6 max-w-md mx-auto">
            These charts fill in on their own once a class has played. Host a game
            and every answer your students give lands here.
          </p>
          <Link
            href="/dashboard/games"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-grass text-on-grass font-semibold text-sm"
          >
            Go to My Games
          </Link>
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: "Students",
      value: data.totalStudents.toLocaleString(),
      icon: Users,
      color: "text-cobalt",
      bg: "bg-cobalt/12",
    },
    {
      label: "Avg Accuracy",
      value: data.avgAccuracy === null ? "—" : `${data.avgAccuracy}%`,
      icon: Target,
      color: "text-grass",
      bg: "bg-grass/12",
    },
    {
      label: "Avg Score",
      value: data.avgScore.toLocaleString(),
      icon: TrendingUp,
      color: "text-ink",
      bg: "bg-marigold/18",
    },
    {
      label: "Games Played",
      value: data.gamesPlayed.toLocaleString(),
      icon: BarChart3,
      color: "text-cobalt",
      bg: "bg-cobalt/12",
    },
  ];

  const maxBucket = Math.max(...data.scoreDistribution.map((b) => b.count), 0);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {header}

      {/* Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-card border border-rule rounded-md p-5">
            <div className={`w-10 h-10 rounded-md ${bg} flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Time on task — recorded since the first live game, shown here first. */}
      <div className="bg-card border border-rule rounded-md p-5 flex flex-wrap items-center gap-x-10 gap-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-cobalt/12 flex items-center justify-center">
            <Clock className="w-5 h-5 text-cobalt" />
          </div>
          <div>
            <p className="text-sm font-semibold">Time on task</p>
            <p className="text-xs text-muted">Measured by the server, not the browser.</p>
          </div>
        </div>
        <div>
          <p className="text-2xl font-bold">
            {data.avgSecondsPerAnswer === null ? "—" : `${data.avgSecondsPerAnswer}s`}
          </p>
          <p className="text-xs text-muted mt-0.5">Average per answer</p>
        </div>
        <div>
          <p className="text-2xl font-bold">{data.totalMinutesOnTask.toLocaleString()}</p>
          <p className="text-xs text-muted mt-0.5">Total student minutes</p>
        </div>
        <div>
          <p className="text-2xl font-bold">{data.totalAnswers.toLocaleString()}</p>
          <p className="text-xs text-muted mt-0.5">Answers recorded</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Concept mastery */}
        <div className="bg-card border border-rule rounded-md p-6">
          <h2 className="font-display font-semibold mb-5 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-cobalt" />
            Concept Mastery
          </h2>
          {data.conceptBreakdown.length === 0 ? (
            <p className="text-sm text-muted">
              None of the questions answered so far carry a concept tag, so there is
              nothing to group by yet.
            </p>
          ) : (
            <div className="space-y-4">
              {data.conceptBreakdown.map((c) => (
                <div key={c.concept}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium">{c.concept}</span>
                    <span className="text-sm font-mono font-bold" style={{ color: "var(--ink)" }}>
                      {c.accuracy}%
                    </span>
                  </div>
                  <div className="h-3 bg-fill rounded-md overflow-hidden">
                    <div
                      className="h-full rounded-md transition-all"
                      style={{
                        width: `${c.accuracy}%`,
                        backgroundColor: accuracyColor(c.accuracy),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Score distribution */}
        <div className="bg-card border border-rule rounded-md p-6">
          <h2 className="font-display font-semibold mb-5 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-cobalt" />
            Score Distribution
          </h2>
          <div className="flex items-end gap-3 h-48">
            {data.scoreDistribution.map((bucket) => {
              const height = maxBucket > 0 ? (bucket.count / maxBucket) * 100 : 0;
              return (
                <div key={bucket.range} className="flex-1 flex flex-col items-center gap-2">
                  <span className="text-xs font-mono text-muted">{bucket.count}</span>
                  <div className="w-full flex items-end" style={{ height: "140px" }}>
                    <div
                      className="w-full rounded-t-md bg-cobalt/12 border border-cobalt/40 transition-all"
                      style={{ height: `${Math.max(height, 4)}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted text-center leading-tight">
                    {bucket.range
                      .split("-")
                      .map((n) => (parseInt(n) >= 1000 ? `${parseInt(n) / 1000}k` : n))
                      .join("-")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Most missed */}
        <div className="bg-card border border-rule rounded-md p-6">
          <h2 className="font-display font-semibold mb-5 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-tomato" />
            Most Missed Questions
          </h2>
          {data.mostMissed.length === 0 ? (
            <p className="text-sm text-muted">
              Every question answered so far has been answered correctly by everyone.
            </p>
          ) : (
            <div className="space-y-4">
              {data.mostMissed.map((m, i) => (
                <div key={m.questionId} className="p-4 rounded-md bg-fill border border-rule">
                  <div className="flex items-start gap-3">
                    <span className="text-xs font-mono text-muted mt-0.5">#{i + 1}</span>
                    <div className="flex-1">
                      <p className="text-sm mb-2">{m.questionText}</p>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-grass">✓ {m.correctAnswer}</span>
                        {m.conceptTag && (
                          <>
                            <span className="text-xs text-muted">·</span>
                            <span className="text-xs text-muted">{m.conceptTag}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-bold text-tomato font-mono">{m.missRate}%</span>
                      <p className="text-xs text-muted">missed</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Students */}
        <div className="bg-card border border-rule rounded-md p-6">
          <h2 className="font-display font-semibold mb-5 flex items-center gap-2">
            <Users className="w-4 h-4 text-cobalt" />
            Student Performance
          </h2>
          <div className="space-y-3">
            {data.students.map((player, i) => (
              <div
                key={player.key}
                className="flex items-center gap-3 p-3 rounded-md hover:bg-fill transition-colors"
              >
                <span className="text-xs font-mono text-muted w-5">{i + 1}</span>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-on-grass shrink-0"
                  style={{ backgroundColor: player.avatarColor }}
                >
                  {initials(player.displayName)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{player.displayName}</p>
                  <div className="mt-1 h-1.5 bg-fill rounded-md overflow-hidden">
                    <div
                      className="h-full rounded-md"
                      style={{
                        width: `${player.accuracy}%`,
                        backgroundColor: accuracyColor(player.accuracy),
                      }}
                    />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-mono font-bold" style={{ color: "var(--ink)" }}>
                    {player.accuracy}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
