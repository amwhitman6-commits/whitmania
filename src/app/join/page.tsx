"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Gamepad2, ArrowRight, Loader2 } from "lucide-react";
import { generateDisplayName } from "@/lib/utils";
import { findSessionByCode } from "@/lib/live";
import { useClientValue } from "@/lib/use-client-value";

// Cached at module scope so every read returns the same name — a fresh random
// string on each call would re-render this page forever.
let suggestedName: string | null = null;
function readSuggestedName(): string {
  suggestedName ??= localStorage.getItem("ma:name") || generateDisplayName();
  return suggestedName;
}

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState<string[]>(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  // The name can't be picked during SSR — it's random, and it may come from
  // this browser's storage — so it arrives just after hydration instead.
  const suggested = useClientValue(readSuggestedName, "");
  const [rerolled, setRerolled] = useState<string | null>(null);
  const displayName = rerolled ?? suggested;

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

  const handleJoin = async () => {
    const gameCode = code.join("");
    if (gameCode.length !== 6) {
      setError("Please enter a 6-character game code.");
      return;
    }

    // Check the code here so a typo says so on this screen, rather than
    // dropping a student on a broken game page.
    setChecking(true);
    try {
      const session = await findSessionByCode(gameCode);
      if (!session) {
        setError("No live game with that code. Check the board and try again.");
        return;
      }
      localStorage.setItem("ma:name", displayName);
      router.push(`/play/${gameCode}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Couldn't reach the game.");
    } finally {
      setChecking(false);
    }
  };

  const handleRandomName = () => {
    setRerolled(generateDisplayName());
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-ground text-chalk">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <Gamepad2 className="w-10 h-10 text-correct" />
            <span className="text-2xl font-bold tracking-tight">
              <span className="text-correct">Mastery</span>
              <span className="text-dim ml-1">Arcade</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold mt-4 mb-2">Join a Game</h1>
          <p className="text-dim text-sm">
            Enter the game code from your teacher to get started.
          </p>
        </div>

        {/* Join Card */}
        <div className="bg-surface border border-raised rounded-[2px] p-8">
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
                  className="w-12 h-14 rounded-[2px] bg-raised border border-dim/30 text-center text-2xl font-bold text-chalk focus:outline-none focus:border-correct transition-colors uppercase"
                />
              ))}
            </div>
            {error && (
              <p className="text-missed text-xs mt-2 text-center">{error}</p>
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
                className="flex-1 px-4 py-2.5 rounded-[2px] bg-raised border border-dim/30 text-sm focus:outline-none focus:border-correct/40 transition-colors"
                readOnly
              />
              <button
                onClick={handleRandomName}
                className="px-3 py-2.5 rounded-[2px] bg-raised border border-dim/30 text-xs font-medium text-dim hover:text-chalk transition-colors"
                title="Get a new random name"
              >
                🎲
              </button>
            </div>
            <p className="text-xs text-dim mt-1.5">
              Auto-generated safe display name
            </p>
          </div>

          {/* Join Button */}
          <button
            onClick={handleJoin}
            disabled={checking}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-[2px] bg-correct text-on-dusk font-bold text-base hover:bg-correct/15 transition-all disabled:opacity-40"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Checking…
              </>
            ) : (
              <>
                Join Game
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-dim">
          Your teacher will put the code on the board when the game is ready.
        </p>

        {/* Bottom link */}
        <p className="text-center text-sm text-dim mt-6">
          Teacher?{" "}
          <Link href="/login" className="text-correct hover:underline">
            Sign in to create games →
          </Link>
        </p>
      </div>
    </div>
  );
}
