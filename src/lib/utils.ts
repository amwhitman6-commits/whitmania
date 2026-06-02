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

export const AVATAR_COLORS = [
  "#6ee7b7", "#67e8f9", "#93c5fd", "#c084fc",
  "#f0abfc", "#fbbf24", "#fca5a5", "#fb923c",
  "#a3e635", "#5eead4", "#818cf8", "#e879f9",
];

export function getAvatarColor(index: number): string {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}
