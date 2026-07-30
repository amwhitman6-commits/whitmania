import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Turtle } from "@/components/ui/turtle"

/**
 * Empty states tell the truth. Before a class has played, a screen says so
 * plainly and points at the one action that changes it — it never fills the
 * space with invented numbers.
 *
 * An empty state is one of the quiet moments where the mascot is allowed
 * (BRAND_GUIDE.md §8): it makes an honest emptiness friendlier without making
 * it look fuller than it is. Pass an `icon` instead where the screen needs a
 * specific glyph, or `mascot={false}` to keep it bare.
 */
function EmptyState({
  icon: Icon,
  mascot = true,
  title,
  description,
  action,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  icon?: LucideIcon
  /** Show the turtle. Ignored when `icon` is given. */
  mascot?: boolean
  title: string
  description?: string
  /** The single affordance that resolves the emptiness. */
  action?: React.ReactNode
}) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center justify-center px-6 py-16 text-center",
        className
      )}
      {...props}
    >
      {Icon ? (
        <Icon className="mb-4 size-8 text-muted" strokeWidth={1.5} aria-hidden />
      ) : mascot ? (
        <Turtle mood="waiting" className="mb-5 w-28 opacity-90" />
      ) : null}
      <p className="text-base font-semibold text-ink">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}

export { EmptyState }
