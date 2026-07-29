"use client";

import Link from "next/link";
import {
  Zap,
  Target,
  BookOpen,
  BarChart3,
  Upload,
  Gamepad2,
  BrainCircuit,
  Shield,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* ───────────── NAV ───────────── */}
      <nav className="fixed top-0 w-full z-50 border-b border-rule bg-paper/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Gamepad2 className="w-7 h-7 text-leaf-deep" />
            <span className="text-xl font-bold tracking-tight">
              <span className="text-leaf-deep">Mastery</span>
              <span className="text-muted ml-1">Arcade</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/join"
              className="px-4 py-2 text-sm font-medium text-muted hover:text-ink transition-colors"
            >
              Join Game
            </Link>
            <Link
              href="/login"
              className="px-5 py-2 text-sm font-semibold rounded-[2px] bg-leaf/12 text-ink border border-leaf/40 hover:bg-leaf/20 transition-all"
            >
              Teacher Login
            </Link>
          </div>
        </div>
      </nav>

      {/* ───────────── HERO ───────────── */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-[2px] bg-sky/12 border border-sky/40 text-ink text-sm font-medium mb-8">
          <Sparkles className="w-4 h-4" />
          Accuracy-first classroom games
        </div>

        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-tight max-w-4xl mx-auto">
          <span className="text-ink">Where learning</span>
          <br />
          <span className="text-leaf-deep">meets mastery</span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-muted max-w-2xl mx-auto leading-relaxed">
          Upload your lesson materials. Get a playable game in minutes.
          Competitive gameplay that rewards accuracy over speed — with
          personalized study plans for every student.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/login"
            className="group flex items-center gap-2 px-8 py-3.5 rounded-[2px] bg-leaf-deep text-on-leaf font-bold text-base hover:bg-leaf-hover transition-all"
          >
            Get Started Free
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            href="/join"
            className="flex items-center gap-2 px-8 py-3.5 rounded-[2px] border border-rule text-ink font-semibold text-base hover:border-leaf/40 hover:bg-card transition-all"
          >
            <Gamepad2 className="w-4 h-4" />
            Join a Game
          </Link>
        </div>

        {/* Quick visual: game code entry hint */}
        <div className="mt-16 relative max-w-xl mx-auto">
          <div className="bg-card border border-rule rounded-[2px] p-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 rounded-full bg-brick" />
              <div className="w-3 h-3 rounded-full bg-gold" />
              <div className="w-3 h-3 rounded-full bg-leaf" />
            </div>
            <p className="text-muted text-sm mb-3 text-left">Enter your game code to join</p>
            <div className="flex gap-2">
              {["N", "A", "R", "R", "4", "2"].map((char, i) => (
                <div
                  key={i}
                  className="w-12 h-14 rounded-[2px] bg-fill border border-rule flex items-center justify-center text-2xl font-bold text-sky-deep"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  {char}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── HOW IT WORKS ───────────── */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-4">
          How it works
        </h2>
        <p className="text-muted text-center mb-16 max-w-lg mx-auto">
          From lesson materials to interactive gameplay in three simple steps.
        </p>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: "01",
              icon: Upload,
              title: "Upload your materials",
              desc: "Drop in a PDF, PowerPoint, or just paste your notes. Any format, any subject.",
              // Full class strings, not interpolated fragments — Tailwind scans
              // source text, so `bg-${color}/10` never produced any CSS at all.
              tile: "bg-leaf/12",
              glyph: "text-leaf-deep",
            },
            {
              step: "02",
              icon: BrainCircuit,
              title: "AI builds your game",
              desc: "Questions, answers, and smart distractors — generated automatically. You review and tweak.",
              tile: "bg-sky/12",
              glyph: "text-sky-deep",
            },
            {
              step: "03",
              icon: Gamepad2,
              title: "Students play & learn",
              desc: "Live or async gameplay with accuracy-first scoring. Personalized study plans after every session.",
              tile: "bg-gold/18",
              glyph: "text-ink",
            },
          ].map(({ step, icon: Icon, title, desc, tile, glyph }) => (
            <div
              key={step}
              className="border border-rule transition-colors hover:border-leaf rounded-[2px] bg-card p-8 text-center"
            >
              <div className="label-key figures text-muted mb-4">
                STEP {step}
              </div>
              <div
                className={`w-14 h-14 rounded-[2px] ${tile} flex items-center justify-center mx-auto mb-5`}
              >
                <Icon className={`w-7 h-7 ${glyph}`} />
              </div>
              <h3 className="text-lg font-bold mb-2">{title}</h3>
              <p className="text-muted text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────── FEATURES ───────────── */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-4">
          Built for real classrooms
        </h2>
        <p className="text-muted text-center mb-16 max-w-lg mx-auto">
          Every feature designed with teachers and students in mind.
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Target,
              title: "Accuracy Over Speed",
              desc: "Scoring rewards correctness first. Speed is a bonus — not the goal.",
              color: "text-leaf-deep",
            },
            {
              icon: Upload,
              title: "Smart Upload",
              desc: "Upload vocab lists, slides, PDFs, or notes — the system extracts concepts and builds games.",
              color: "text-sky-deep",
            },
            {
              icon: BookOpen,
              title: "7 Study Modes",
              desc: "Flashcards, matching, fill-in-the-blank, crossword, connections, jeopardy, and retry quiz.",
              color: "text-sky-deep",
            },
            {
              icon: Zap,
              title: "Strategic Powerups",
              desc: "Earn powerups through performance — steal points, deploy shields, activate multipliers.",
              color: "text-ink",
            },
            {
              icon: BarChart3,
              title: "Teacher Analytics",
              desc: "See exactly what your class missed, which concepts need reteaching, and who needs help.",
              color: "text-sky-deep",
            },
            {
              icon: Shield,
              title: "District-Safe",
              desc: "FERPA-aligned, COPPA-conscious, minimal data collection. Auto-generated safe names for students.",
              color: "text-sky-deep",
            },
          ].map(({ icon: Icon, title, desc, color }) => (
            <div
              key={title}
              className="flex gap-4 p-6 rounded-[2px] bg-card border border-rule hover:border-rule transition-colors"
            >
              <Icon className={`w-6 h-6 ${color} shrink-0 mt-0.5`} />
              <div>
                <h3 className="font-semibold mb-1">{title}</h3>
                <p className="text-muted text-sm leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────── CTA ───────────── */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto bg-card border border-rule rounded-[2px] p-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Ready to turn your lessons into games?
          </h2>
          <p className="text-muted mb-8 max-w-lg mx-auto">
            Create your first game in under 5 minutes. Free to start, no credit
            card required.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-[2px] bg-leaf-deep text-on-leaf font-bold hover:bg-leaf-hover transition-all"
          >
            Start Building
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ───────────── FOOTER ───────────── */}
      <footer className="border-t border-rule py-8 px-4 sm:px-6 lg:px-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-leaf-deep" />
            <span className="text-sm font-semibold text-muted">
              Mastery Arcade
            </span>
          </div>
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} Mastery Arcade. Built for teachers, by
            teachers.
          </p>
        </div>
      </footer>
    </div>
  );
}
