import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Patterned grounds, lifted from the board (BRAND_GUIDE.md §2.4 — "pattern
 * instead of empty space"): polka dots, squiggles, ticking stripe, scattered
 * stars, the concentric coil.
 *
 * Rules that keep these from becoming noise:
 *
 *  - **One pattern per screen.** Two competing tiles read as a broken layout.
 *  - **Quiet moments only** (§8). A patterned ground never sits behind a live
 *    question or a dense table — a student at the back of the room reading a
 *    question over a texture gets it wrong for the wrong reason.
 *  - **Low contrast, always.** Painted in `currentColor` at a low opacity, so
 *    it tints toward whatever ground it is on and inverts with the theme free.
 *  - **Decorative.** `aria-hidden`, and it never carries meaning.
 *
 * Usage: the parent needs `relative isolate`. The `isolate` is load-bearing —
 * it gives the parent its own stacking context, which is what keeps this
 * `-z-10` layer *above* the parent's own background instead of behind it, while
 * still sitting under the content. Without it the pattern renders invisibly.
 *
 * Implemented as a repeating CSS **mask** over a `currentColor` fill rather than
 * an inline SVG `<pattern>`. Both work; the mask is one element instead of four
 * and needs no generated id per instance, and `bg-current` keeps the tinting
 * that lets a single component sit on either ground.
 */

type PatternVariant = "dots" | "squiggle" | "ticking" | "stars" | "coil"

/** One tile each, as an SVG document. Sized in the same units as `size`. */
const TILES: Record<PatternVariant, { size: number; svg: string }> = {
  /* Green polka dot, from the ladybug pin. */
  dots: {
    size: 28,
    svg: `<circle cx="14" cy="14" r="3.2" fill="#000"/>`,
  },
  /* The lime squiggle pin — a wandering line. */
  squiggle: {
    size: 48,
    svg: `<path d="M-4 24 q12 -16 24 0 q12 16 24 0 q12 -16 24 0" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/>`,
  },
  /* Ticking stripe, from the cowboy-duck fabric. */
  ticking: {
    size: 16,
    svg: `<path d="M4 -2 v20 M12 -2 v20" stroke="#000" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  /* Five-point stars scattered over grass. */
  stars: {
    size: 64,
    svg: `<path d="M17.0 5.5 L19.4 12.8 L27.0 12.8 L20.8 17.2 L23.2 24.5 L17.0 20.0 L10.8 24.5 L13.2 17.2 L7.0 12.8 L14.6 12.8 Z" fill="#000"/><path d="M47.0 37.5 L48.7 42.7 L54.1 42.7 L49.7 45.9 L51.4 51.1 L47.0 47.9 L42.6 51.1 L44.3 45.9 L39.9 42.7 L45.3 42.7 Z" fill="#000"/>`,
  },
  /* The coil off the turtle's shell and the green spiral pin. */
  coil: {
    size: 56,
    svg: `<path d="M28 10 q18 0 18 18 q0 14 -14 14 q-11 0 -11 -11 q0 -8 8 -8 q6 0 6 6" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>`,
  },
}

function tileUrl(variant: PatternVariant): string {
  const { size, svg } = TILES[variant]
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${svg}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(doc)}")`
}

function PatternGround({
  variant = "dots",
  className,
  style,
  ...props
}: React.ComponentProps<"div"> & { variant?: PatternVariant }) {
  const { size } = TILES[variant]
  const mask = tileUrl(variant)

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 bg-current",
        className
      )}
      style={{
        maskImage: mask,
        WebkitMaskImage: mask,
        maskRepeat: "repeat",
        WebkitMaskRepeat: "repeat",
        maskSize: `${size}px ${size}px`,
        WebkitMaskSize: `${size}px ${size}px`,
        ...style,
      }}
      {...props}
    />
  )
}

export { PatternGround }
export type { PatternVariant }
