"use client";

import {
  BarChart3,
  Users,
  Target,
  TrendingUp,
  AlertTriangle,
  BookOpen,
} from "lucide-react";
import { DEMO_ANALYTICS, DEMO_PLAYERS, DEMO_QUESTIONS, DEMO_GAMES } from "@/lib/demo-data";

export default function AnalyticsPage() {
  const analytics = DEMO_ANALYTICS;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-muted text-sm mt-1">
          Class performance insights across all games.
        </p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total Students",
            value: analytics.totalStudents,
            icon: Users,
            color: "text-sky-deep",
            bg: "bg-sky/12",
          },
          {
            label: "Avg Accuracy",
            value: `${analytics.avgAccuracy}%`,
            icon: Target,
            color: "text-leaf-deep",
            bg: "bg-leaf/12",
          },
          {
            label: "Avg Score",
            value: analytics.avgScore.toLocaleString(),
            icon: TrendingUp,
            color: "text-ink",
            bg: "bg-gold/18",
          },
          {
            label: "Games Played",
            value: DEMO_GAMES.reduce((s, g) => s + g.playCount, 0),
            icon: BarChart3,
            color: "text-sky-deep",
            bg: "bg-sky/12",
          },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div
            key={label}
            className="bg-card border border-rule rounded-[2px] p-5"
          >
            <div className={`w-10 h-10 rounded-[2px] ${bg} flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Concept Accuracy Breakdown */}
        <div className="bg-card border border-rule rounded-[2px] p-6">
          <h2 className="font-semibold mb-5 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-deep" />
            Concept Mastery
          </h2>
          <div className="space-y-4">
            {analytics.conceptBreakdown
              .sort((a, b) => a.accuracy - b.accuracy)
              .map((c) => (
                <div key={c.concept}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium">{c.concept}</span>
                    <span
                      className="text-sm font-mono font-bold"
                      style={{ color: "var(--ink)" }}
                    >
                      {c.accuracy}%
                    </span>
                  </div>
                  <div className="h-3 bg-fill rounded-[2px] overflow-hidden">
                    <div
                      className="h-full rounded-[2px] transition-all"
                      style={{
                        width: `${c.accuracy}%`,
                        backgroundColor:
                          c.accuracy < 60
                            ? "var(--brick)"
                            : c.accuracy < 75
                            ? "var(--gold)"
                            : "var(--leaf)",
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Score Distribution */}
        <div className="bg-card border border-rule rounded-[2px] p-6">
          <h2 className="font-semibold mb-5 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-deep" />
            Score Distribution
          </h2>
          <div className="flex items-end gap-3 h-48">
            {analytics.scoreDistribution.map((bucket) => {
              const maxCount = Math.max(
                ...analytics.scoreDistribution.map((b) => b.count)
              );
              const height = maxCount > 0 ? (bucket.count / maxCount) * 100 : 0;
              return (
                <div key={bucket.range} className="flex-1 flex flex-col items-center gap-2">
                  <span className="text-xs font-mono text-muted">
                    {bucket.count}
                  </span>
                  <div className="w-full flex items-end" style={{ height: "140px" }}>
                    <div
                      className="w-full rounded-t-[2px] bg-sky/12 border border-sky/40 transition-all"
                      style={{ height: `${Math.max(height, 4)}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted text-center leading-tight">
                    {bucket.range.split("-").map((n) =>
                      parseInt(n) >= 1000 ? `${parseInt(n) / 1000}k` : n
                    ).join("-")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Most Missed Questions */}
        <div className="bg-card border border-rule rounded-[2px] p-6">
          <h2 className="font-semibold mb-5 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-brick-deep" />
            Most Missed Questions
          </h2>
          <div className="space-y-4">
            {analytics.mostMissedQuestions.map(({ question, missRate }, i) => (
              <div
                key={question.id}
                className="p-4 rounded-[2px] bg-fill border border-rule"
              >
                <div className="flex items-start gap-3">
                  <span className="text-xs font-mono text-muted mt-0.5">
                    #{i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm mb-2">{question.questionText}</p>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-leaf-deep">
                        ✓ {question.correctAnswer}
                      </span>
                      <span className="text-xs text-muted">·</span>
                      <span className="text-xs text-muted">
                        {question.conceptTag}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-lg font-bold text-brick-deep font-mono">
                      {missRate}%
                    </span>
                    <p className="text-xs text-muted">missed</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Student Performance */}
        <div className="bg-card border border-rule rounded-[2px] p-6">
          <h2 className="font-semibold mb-5 flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-deep" />
            Student Performance
          </h2>
          <div className="space-y-3">
            {DEMO_PLAYERS.sort((a, b) => b.accuracy - a.accuracy).map(
              (player, i) => (
                <div
                  key={player.studentId}
                  className="flex items-center gap-3 p-3 rounded-[2px] hover:bg-fill transition-colors"
                >
                  <span className="text-xs font-mono text-muted w-5">
                    {i + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-on-leaf shrink-0"
                    style={{ backgroundColor: player.avatarColor }}
                  >
                    {player.displayName
                      .split(" ")
                      .map((w) => w[0])
                      .join("")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {player.displayName}
                    </p>
                    <div className="mt-1 h-1.5 bg-fill rounded-[2px] overflow-hidden">
                      <div
                        className="h-full rounded-[2px]"
                        style={{
                          width: `${player.accuracy}%`,
                          backgroundColor:
                            player.accuracy >= 80
                              ? "var(--leaf)"
                              : player.accuracy >= 60
                              ? "var(--gold)"
                              : "var(--brick)",
                        }}
                      />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className="text-sm font-mono font-bold"
                      style={{ color: "var(--ink)" }}
                    >
                      {player.accuracy}%
                    </span>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
