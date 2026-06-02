"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Gamepad2, ArrowRight } from "lucide-react";
import { generateDisplayName } from "@/lib/utils";

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState<string[]>(["", "", "", "", "", ""]);
  const [displayName, setDisplayName] = useState(generateDisplayName());
  const [error, setError] = useState("");

  const handleCodeInput = (index: number, value: string) => {
    const char = value.toUpperCase().slice(-1);
    const newCode = [...code];
    newCode[index] = char;
    setCode(newCode);
    setError("");

    // Auto-focus next input
    if (char && index < 5) {
      const next = document.getElementById(`code-${index + 1}`);
      next?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      const prev = document.getElementById(`code-${index - 1}`);
      prev?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").toUpperCase().slice(0, 6);
    const newCode = [...code];
    for (let i = 0; i < pasted.length; i++) {
      newCode[i] = pasted[i];
    }
    setCode(newCode);
  };

  const handleJoin = () => {
    const gameCode = code.join("");
    if (gameCode.length !== 6) {
      setError("Please enter a 6-character game code.");
      return;
    }
    // In demo mode, always route to the demo game
    router.push(`/play/${gameCode}`);
  };

  const handleRandomName = () => {
    setDisplayName(generateDisplayName());
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <Gamepad2 className="w-10 h-10 text-neon-mint" />
            <span className="text-2xl font-bold tracking-tight">
              <span className="text-neon-mint text-glow-mint">Mastery</span>
              <span className="text-text-secondary ml-1">Arcade</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold mt-4 mb-2">Join a Game</h1>
          <p className="text-text-secondary text-sm">
            Enter the game code from your teacher to get started.
          </p>
        </div>

        {/* Join Card */}
        <div className="bg-surface border border-border-subtle rounded-2xl p-8">
          {/* Game Code Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">Game Code</label>
            <div className="flex gap-2 justify-center" onPaste={handlePaste}>
              {code.map((char, i) => (
                <input
                  key={i}
                  id={`code-${i}`}
                  type="text"
                  maxLength={1}
                  value={char}
                  onChange={(e) => handleCodeInput(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="w-12 h-14 rounded-lg bg-elevated border border-border-subtle text-center text-2xl font-bold text-neon-cyan focus:outline-none focus:border-neon-cyan/40 transition-colors uppercase"
                />
              ))}
            </div>
            {error && (
              <p className="text-neon-red text-xs mt-2 text-center">{error}</p>
            )}
          </div>

          {/* Display Name */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">
              Your Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-lg bg-elevated border border-border-subtle text-sm focus:outline-none focus:border-neon-mint/40 transition-colors"
                readOnly
              />
              <button
                onClick={handleRandomName}
                className="px-3 py-2.5 rounded-lg bg-elevated border border-border-subtle text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
                title="Get a new random name"
              >
                🎲
              </button>
            </div>
            <p className="text-xs text-text-muted mt-1.5">
              Auto-generated safe display name
            </p>
          </div>

          {/* Join Button */}
          <button
            onClick={handleJoin}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-neon-mint text-base-dark font-bold text-base hover:bg-neon-mint/90 transition-all glow-mint"
          >
            Join Game
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Demo hint */}
        <div className="mt-6 bg-neon-purple/5 border border-neon-purple/20 rounded-xl p-4 text-center">
          <p className="text-xs text-text-secondary">
            <span className="text-neon-purple font-medium">Demo:</span> Try code{" "}
            <span className="font-mono text-neon-cyan">NARR42</span> to join a
            sample game.
          </p>
        </div>

        {/* Bottom link */}
        <p className="text-center text-sm text-text-muted mt-6">
          Teacher?{" "}
          <Link href="/login" className="text-neon-mint hover:underline">
            Sign in to create games →
          </Link>
        </p>
      </div>
    </div>
  );
}
