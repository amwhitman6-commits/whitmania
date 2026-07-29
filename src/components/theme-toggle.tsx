"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

const STORAGE_KEY = "ma-theme";
const CHANGE_EVENT = "ma-theme-change";

/**
 * The theme lives on <html data-theme>, written by the inline script in the
 * root layout before first paint. That makes the DOM the source of truth rather
 * than React state, so this reads it through useSyncExternalStore: no
 * setState-in-effect, and `getServerSnapshot` keeps the hydrated markup stable
 * before the real value is known.
 */
function subscribe(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function getSnapshot(): Theme {
  const pinned = document.documentElement.dataset.theme;
  if (pinned === "light" || pinned === "dark") return pinned;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/** Light on the server: the markup has to match before the DOM is readable. */
const getServerSnapshot = (): Theme => "light";

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isDark = theme === "dark";

  const toggle = () => {
    const next: Theme = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private browsing — the choice just won't survive a reload.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return (
    <button
      onClick={toggle}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      className="flex w-full items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm font-medium transition-colors"
    >
      {isDark ? (
        <Sun className="h-5 w-5" aria-hidden />
      ) : (
        <Moon className="h-5 w-5" aria-hidden />
      )}
      {/* The word, not just the icon — rule 1 applies to controls too. */}
      {isDark ? "Light theme" : "Dark theme"}
    </button>
  );
}
