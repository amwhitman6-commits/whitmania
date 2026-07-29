import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

/**
 * Themed against the Daylight/Dusk tokens — no hex, no shadow, 2px corners.
 * Filled variants darken on hover rather than fading toward the page ground,
 * which is what keeps a label above 4.5:1 while the pointer is on it.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[2px] border border-transparent text-sm font-semibold whitespace-nowrap transition-colors outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-deep disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-leaf-deep text-on-leaf hover:bg-leaf-hover",
        secondary: "bg-sky-deep text-on-sky hover:bg-sky-hover",
        outline: "border-rule bg-card text-ink hover:bg-fill",
        ghost: "text-muted hover:bg-fill hover:text-ink",
        /* Delete and other destructive work: a brick hairline, never a filled
           red block — the weight should match the risk, not shout. */
        destructive:
          "border-brick bg-card text-brick-deep hover:bg-brick-hover hover:text-on-brick hover:border-brick-hover",
        link: "text-leaf-deep underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3 text-[0.8125rem]",
        /* 44px — a control a teacher hits without looking away from the room. */
        lg: "h-11 px-6 text-base",
        icon: "size-9",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
