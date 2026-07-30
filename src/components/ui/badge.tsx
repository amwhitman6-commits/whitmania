import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

/**
 * Variants are named for the role they carry, not the colour they happen to be.
 *
 * Each one is a tinted fill plus a hairline in the accent, with the label in
 * ink. Accent-coloured text on an accent-tinted fill measures around 3.7:1 at
 * this size — the hue reads through fill and border instead, and the word
 * itself stays legible. Colour is never the only signal: the label always says
 * what the state is.
 */
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-rule bg-fill text-muted",
        /* Named for the role, per the note above — not for the paint. */
        ready: "border-grass/40 bg-grass/15 text-ink",
        review: "border-marigold/50 bg-marigold/22 text-ink",
        live: "border-tomato/40 bg-tomato/12 text-ink",
        done: "border-cobalt/40 bg-cobalt/15 text-ink",
        outline: "border-rule bg-transparent text-ink",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
