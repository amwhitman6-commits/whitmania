import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The turtle reduced to a silhouette that still reads at 16px — shell, head,
 * one foot, one coil. This is the mark: header, favicon, anywhere the full
 * drawing would be too much. See docs/BRAND_GUIDE.md §12.
 */
function TurtleMark({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 48 40"
      className={cn("size-7", className)}
      aria-hidden
      {...props}
    >
      <g
        stroke="var(--ink)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 30 q-3 4 -3 6" fill="none" />
        <path d="M32 30 q3 4 3 6" fill="none" />
        <path
          d="M11 26 q-1 -14 12 -18 q13 -4 20 6 q6 9 3 18 q-9 3 -18 3 q-11 0 -17 -3 z"
          fill="var(--grass)"
        />
        <path
          d="M13 24 q-8 -1 -10 -8 q-1 -6 5 -7 q7 -1 9 6"
          fill="var(--chartreuse)"
        />
        <circle cx="8" cy="15" r="1.9" fill="var(--ink)" stroke="none" />
        <path
          d="M22 22 q-2 -8 4 -11 q7 -3 9 3 q2 6 -3 7 q-4 0 -3 -3"
          fill="none"
          strokeWidth="2"
        />
      </g>
    </svg>
  )
}

/**
 * Mark plus name. The display voice is the warm rounded face, sentence case —
 * the board has no all-caps corporate lockup anywhere on it.
 */
function Wordmark({
  size = "default",
  className,
  ...props
}: React.ComponentProps<"span"> & { size?: "sm" | "default" | "lg" }) {
  const type = {
    sm: "text-sm",
    default: "text-xl",
    lg: "text-2xl",
  }[size]
  const mark = {
    sm: "size-5",
    default: "size-7",
    lg: "size-9",
  }[size]

  return (
    <span
      className={cn("inline-flex items-center gap-2", className)}
      {...props}
    >
      <TurtleMark className={mark} />
      <span className={cn("font-display font-bold tracking-tight", type)}>
        <span className="text-grass">Mastery</span>
        <span className="text-muted ml-1">Arcade</span>
      </span>
    </span>
  )
}

export { Wordmark, TurtleMark }
