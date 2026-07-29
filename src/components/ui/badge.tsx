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
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-[2px] border px-2 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-rule bg-fill text-muted",
        leaf: "border-leaf/40 bg-leaf/12 text-ink",
        gold: "border-gold/50 bg-gold/18 text-ink",
        brick: "border-brick/40 bg-brick/10 text-ink",
        sky: "border-sky/40 bg-sky/12 text-ink",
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
