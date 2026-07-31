"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { Loader2 } from "lucide-react";
import {
  DRIVE_CANCELLED,
  DriveProblemError,
  importFromDrive,
  isDriveConfigured,
} from "@/lib/google-drive";
import { getSupabase } from "@/lib/supabase/client";

/** The official Drive mark. Teachers look for the colours, not a generic icon. */
function DriveGlyph() {
  return (
    <svg viewBox="0 0 87.3 78" className="w-4 h-4" aria-hidden focusable="false">
      <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da" />
      <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47" />
      <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335" />
      <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d" />
      <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc" />
      <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00" />
    </svg>
  );
}

const SCRIPT_ERROR =
  "Couldn't reach Google. Check your internet connection, or upload the file from your computer instead.";

type Props = {
  /** Handed the downloaded file exactly as if it had been dragged in. */
  onImport: (file: File, warning?: string) => void;
  onError: (message: string) => void;
};

/**
 * "Google Drive" next to "Browse files" in the create-game wizard.
 *
 * Renders nothing at all when the Google env vars are missing (demo mode, or
 * before SETUP.md Step 8 has been done) — a permanently dead greyed-out button
 * would be worse than no button. The local upload paths are rendered by the
 * same JSX regardless, so they can't be broken by anything in here.
 */
export function DriveImportButton({ onImport, onError }: Props) {
  const [pickerReady, setPickerReady] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState<string | undefined>();

  // Fetched up front, never on click: the popup has to open in the same tick as
  // the click or the browser blocks it. Passed to Google as a hint so a teacher
  // on a shared classroom computer doesn't land in a personal account.
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let cancelled = false;
    sb.auth.getUser().then(({ data }) => {
      if (!cancelled) setEmail(data.user?.email ?? undefined);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!isDriveConfigured) return null;

  const ready = pickerReady && gisReady;

  const handleClick = async () => {
    setBusy(true);
    try {
      const picked = await importFromDrive(email);
      if (picked) onImport(picked.file, picked.warning);
    } catch (err) {
      // Closing the popup or the picker is a decision, not a failure.
      if (err !== DRIVE_CANCELLED) {
        onError(
          err instanceof DriveProblemError
            ? err.message
            : err instanceof Error
            ? err.message
            : "Couldn't import from Google Drive."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/*
        onReady, not onLoad: onLoad fires only the first time the tag is
        injected, so navigating away from the wizard and back would leave this
        button stuck on "Connecting to Google…" forever. Only "picker" is
        loaded — the Drive REST calls use plain fetch, so gapi.client is dead
        weight.
      */}
      <Script
        src="https://apis.google.com/js/api.js"
        strategy="lazyOnload"
        onReady={() => window.gapi?.load("picker", () => setPickerReady(true))}
        onError={() => onError(SCRIPT_ERROR)}
      />
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="lazyOnload"
        onReady={() => setGisReady(true)}
        onError={() => onError(SCRIPT_ERROR)}
      />

      <button
        onClick={handleClick}
        disabled={!ready || busy}
        className="flex items-center gap-2 px-4 py-2 rounded-md bg-fill text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <DriveGlyph />}
        {ready ? "Google Drive" : "Connecting to Google..."}
      </button>
    </>
  );
}
