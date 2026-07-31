"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Ticket } from "lucide-react";

/**
 * Where a share code from another teacher gets typed in.
 *
 * This exists because it was missing: sharing produced a code and a link, but
 * the only way to *redeem* one was to open the link. A teacher holding just the
 * code would naturally type it into the search box above — which filters their
 * own game titles and can never match a code — and conclude sharing was broken.
 *
 * Codes are generated from an unambiguous alphabet (no O/0, no I/1/l), so the
 * only normalisation needed is uppercasing and dropping the spaces or dashes
 * people add when reading one off a projector.
 */

const CODE_LENGTH = 8;

/** Keep only characters the generator can actually produce. */
function normalize(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, CODE_LENGTH);
}

export function RedeemShareCode() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [going, setGoing] = useState(false);

  const ready = code.length === CODE_LENGTH;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setGoing(true);
    // The lookup, the preview, and the "save a copy" button all already live at
    // /shared/[code]. This is only the door to it.
    router.push(`/shared/${code}`);
  };

  return (
    <form onSubmit={submit} className="flex flex-col sm:flex-row sm:items-end gap-3">
      <div className="flex-1">
        <label htmlFor="share-code" className="block text-sm font-medium mb-2">
          Got a code from another teacher?
        </label>
        <div className="relative">
          <Ticket
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted"
            aria-hidden
          />
          <input
            id="share-code"
            type="text"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="ABCD2345"
            value={code}
            onChange={(e) => setCode(normalize(e.target.value))}
            aria-describedby="share-code-hint"
            className="w-full pl-10 pr-4 py-2.5 rounded-md bg-card border border-rule text-sm tracking-[0.2em] font-semibold placeholder:font-normal placeholder:tracking-normal placeholder:text-muted focus:outline-none focus:border-grass/40 transition-colors"
          />
        </div>
        <p id="share-code-hint" className="text-xs text-muted mt-2">
          8 letters and numbers. You&apos;ll see the game first and choose
          whether to save your own copy.
        </p>
      </div>
      <button
        type="submit"
        disabled={!ready || going}
        className="flex items-center justify-center gap-2 px-5 py-2.5 mb-7 rounded-md bg-grass text-on-grass font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-grass-hover transition-all"
      >
        {going && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
        Find game
      </button>
    </form>
  );
}
