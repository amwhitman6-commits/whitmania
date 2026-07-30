import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateGameCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function generateDisplayName(): string {
  const adjectives = [
    "Blue", "Cosmic", "Silver", "Golden", "Crystal", "Shadow", "Neon",
    "Stellar", "Thunder", "Mystic", "Brave", "Swift", "Clever", "Mighty",
    "Noble", "Radiant", "Turbo", "Ultra", "Vivid", "Zen",
  ];
  const animals = [
    "Fox", "Owl", "Tiger", "Hawk", "Wolf", "Bear", "Eagle", "Lynx",
    "Panda", "Falcon", "Phoenix", "Dragon", "Raven", "Shark", "Lion",
    "Dolphin", "Jaguar", "Cobra", "Otter", "Pegasus",
  ];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const animal = animals[Math.floor(Math.random() * animals.length)];
  return `${adj} ${animal}`;
}

export function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
}

export function calculateScore(
  isCorrect: boolean,
  timeMs: number,
  timeLimitMs: number,
  streak: number
): { points: number; speedBonus: number; streakBonus: number } {
  if (!isCorrect) return { points: 0, speedBonus: 0, streakBonus: 0 };

  const basePoints = 1000;
  const timeRatio = Math.max(0, 1 - timeMs / timeLimitMs);
  const speedBonus = Math.round(basePoints * 0.3 * timeRatio);
  const streakMultiplier = Math.min(streak * 0.1, 0.5);
  const streakBonus = Math.round(basePoints * streakMultiplier);

  return {
    points: basePoints + speedBonus + streakBonus,
    speedBonus,
    streakBonus,
  };
}

/**
 * Avatar paints, as token references rather than hexes.
 *
 * These used to be twelve hardcoded hexes rendered straight into inline styles
 * — the one standing violation of the system's own "never hardcode a hex" rule,
 * and the reason a lobby full of students looked like a different product from
 * the rest of the app. The values now live beside every other colour in
 * globals.css (`--avatar-0`…`--avatar-7`), drawn from the brand hues, and each
 * one is checked to carry a white label at AA in both themes.
 *
 * Storing `var(--avatar-N)` rather than an index means the value is usable
 * directly wherever it lands — an inline `backgroundColor`, an SVG `fill` — and
 * it re-resolves when the teacher flips the theme, which a stored hex could not
 * do. For a translucent wash of the same paint, use `avatarTint()` rather than
 * concatenating alpha onto the string.
 */
export const AVATAR_COLORS = [
  "var(--avatar-0)",
  "var(--avatar-1)",
  "var(--avatar-2)",
  "var(--avatar-3)",
  "var(--avatar-4)",
  "var(--avatar-5)",
  "var(--avatar-6)",
  "var(--avatar-7)",
];

export function getAvatarColor(index: number): string {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}

/** A wash of an avatar's own paint — for chip fills and hairlines. */
export function avatarTint(color: string, percent: number): string {
  return `color-mix(in oklab, ${color} ${percent}%, transparent)`;
}

/**
 * Concept tags, painted by name.
 *
 * Category coding, which is one of the two jobs the softer hues are allowed
 * (BRAND_GUIDE.md §5). Full class strings rather than interpolated fragments —
 * Tailwind scans source text, so `bg-${hue}/15` would never emit any CSS.
 *
 * The same concept keeps the same paint everywhere it appears, because the hash
 * is over the name rather than over its position in a list.
 */
const CONCEPT_PAINTS = [
  "border-grass/40 bg-grass/15 text-ink",
  "border-cobalt/40 bg-cobalt/15 text-ink",
  "border-teal/40 bg-teal/15 text-ink",
  "border-blossom/60 bg-blossom/25 text-ink",
  "border-marigold/50 bg-marigold/25 text-ink",
  "border-tomato/40 bg-tomato/12 text-ink",
];

export function conceptPaint(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return CONCEPT_PAINTS[Math.abs(h) % CONCEPT_PAINTS.length];
}
