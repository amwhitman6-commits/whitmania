import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The Mastery Arcade mascot.
 *
 * Chosen from Amanda's Pinterest board (docs/BRAND_GUIDE.md §9): steady,
 * unhurried, gets there — the only candidate whose personality is also the
 * product's argument. Drawn rather than traced: thick uneven outline, flat
 * poster-paint fills, no gradient and no shadow, per §8.
 *
 * It reacts; it does not narrate. It belongs on empty states, the lobby,
 * loading beats and results — never on a live question screen, where thirty
 * feet of legibility beats decoration.
 *
 * Colours come from tokens, so it inverts with the theme and sits correctly on
 * a Dusk ground without a second copy.
 */

type TurtleMood = "idle" | "correct" | "missed" | "celebrating" | "waiting"

function Turtle({
  mood = "idle",
  className,
  title,
  ...props
}: React.ComponentProps<"svg"> & {
  mood?: TurtleMood
  /** Give it a title only when the drawing carries meaning of its own. */
  title?: string
}) {
  const reactive = mood !== "idle"

  return (
    <svg
      viewBox="0 0 240 190"
      className={cn("w-40 h-auto", className)}
      role={title ? "img" : "presentation"}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-mood={mood}
      {...props}
    >
      <defs>
        {/* A marker line has weight variation; a mechanical hairline doesn't.
            Cheap displacement gets most of the way there. */}
        <filter id="ma-turtle-rough" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.045"
            numOctaves="3"
            seed="7"
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale="2.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>

      <g
        filter="url(#ma-turtle-rough)"
        stroke="var(--ink)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {/* feet */}
        <path
          d="M78 138 q-13 4 -14 14 q0 8 12 7 q11 -1 14 -9"
          fill="var(--chartreuse)"
        />
        <path
          d="M150 140 q13 3 15 13 q1 8 -11 8 q-11 -1 -15 -9"
          fill="var(--chartreuse)"
        />
        {/* tail */}
        <path d="M182 122 q14 3 20 12 q-11 3 -22 -2" fill="var(--chartreuse)" />
        {/* neck + head */}
        <path
          d="M72 122 q-26 -2 -40 -20 q-14 -20 4 -34 q20 -14 38 2 q12 11 12 28"
          fill="var(--chartreuse)"
        />
        {/* shell */}
        <path
          d="M56 132 q-4 -56 44 -70 q30 -9 56 3 q34 15 30 67 q-33 11 -66 10 q-38 -1 -64 -10 z"
          fill="var(--grass)"
        />
        {/* shell pattern — the concentric coil from the board */}
        <g strokeWidth="3.5">
          <path d="M84 112 q-3 -22 8 -32 q11 -9 24 -3 q11 6 8 21 q-3 12 -14 12 q-9 0 -8 -9 q1 -6 7 -5" />
          <path d="M140 116 q-2 -20 9 -27 q12 -7 20 3 q7 9 1 20 q-5 8 -12 5 q-5 -3 -2 -8" />
        </g>

        {/* eye */}
        <circle cx="52" cy="84" r="11" fill="var(--card)" />
        {mood === "celebrating" ? (
          /* happy squint */
          <path d="M45 86 q7 -8 14 0" strokeWidth="4" />
        ) : (
          <circle
            cx={mood === "waiting" ? 55 : 49}
            cy={mood === "missed" ? 88 : 86}
            r="5"
            fill="var(--ink)"
            stroke="none"
          />
        )}

        {/* brow — the unhurried part */}
        <path
          d={
            mood === "missed"
              ? "M40 68 q12 2 24 -4"
              : mood === "celebrating"
                ? "M40 64 q12 -8 24 -2"
                : "M40 70 q12 -6 24 -1"
          }
          strokeWidth="4"
        />

        {/* mouth */}
        <path
          d={
            mood === "missed"
              ? "M36 108 q13 -7 26 -1"
              : mood === "celebrating"
                ? "M34 100 q15 18 30 2"
                : "M36 104 q13 11 26 1"
          }
          strokeWidth="4.5"
        />

        {/* One mark for the reaction, never a second animation. */}
        {mood === "correct" || mood === "celebrating" ? (
          <path
            d="M196 46 l6 -18 l6 18 l18 6 l-18 6 l-6 18 l-6 -18 l-18 -6 z"
            fill="var(--marigold)"
            strokeWidth="3.5"
          />
        ) : null}
      </g>

      {reactive && title ? <title>{title}</title> : null}
    </svg>
  )
}

export { Turtle }
export type { TurtleMood }
