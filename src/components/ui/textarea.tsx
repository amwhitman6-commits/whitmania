import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field-sizing-content flex min-h-16 w-full rounded-md border border-rule bg-card px-3 py-2 text-base text-ink transition-colors outline-none",
        "placeholder:text-muted",
        "focus-visible:border-grass focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-grass",
        "disabled:cursor-not-allowed disabled:bg-fill disabled:opacity-60",
        "aria-invalid:border-tomato aria-invalid:focus-visible:outline-tomato",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
