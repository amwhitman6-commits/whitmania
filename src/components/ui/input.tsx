import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Flat field on card, hairline rule, grass on focus. `text-base` at every
 * breakpoint on purpose: this runs on Chromebooks that a class shares, and
 * 16px is the smallest size that doesn't invite a zoom on touch.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-rule bg-card px-3 py-1 text-base text-ink transition-colors outline-none",
        "file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-ink",
        "placeholder:text-muted",
        "focus-visible:border-grass focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-grass",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-fill disabled:opacity-60",
        "aria-invalid:border-tomato aria-invalid:focus-visible:outline-tomato",
        className
      )}
      {...props}
    />
  )
}

export { Input }
