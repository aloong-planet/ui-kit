import { cva } from "class-variance-authority"
import { cn } from "cn"
import type { ComponentProps, ReactNode } from "react"

// components::REQ-007, components::REQ-001/AC-04, components::CON-003: a small label that takes no pointer or keyboard
// input of its own, so it is a plain `<span>` without Mira's `render` prop or link looks. Every variant has a 1px
// border, transparent where its variant shows none. Its text is inline content of the box
// (components::REQ-001/AC-05); the line height fills the box inside its border, which centres the text, and a leading
// icon sits on its middle. A caller's classes come last (components::REQ-007/AC-03) and leave its size and border
// style.
const badgeVariants = cva(
  "inline-block h-4.5 max-w-full min-w-0 truncate rounded-sm border border-transparent px-1.5 align-middle text-xs leading-4 font-medium [&>svg]:pointer-events-none [&>svg]:me-0.75 [&>svg]:inline-block [&>svg]:size-2.5 [&>svg]:align-middle",
  {
    variants: {
      variant: {
        neutral: "border-border-strong text-muted-foreground",
        dashed: "border-dashed border-border-dashed text-muted-foreground",
        muted: "bg-neutral text-neutral-foreground",
        primary: "bg-badge text-accent-foreground",
        "primary-outline": "border-badge-outline text-accent-foreground",
        success: "bg-success text-success-foreground",
        warning: "bg-warning text-warning-foreground",
        note: "bg-note text-note-foreground",
        risk: "border-dashed border-risk text-risk-foreground",
        // A number: its ends fully rounded, since the largest radius step is more than half its height, and at least
        // as wide as it is tall, its digits all of one width
        count: "min-w-4.5 rounded-xl bg-badge text-center font-semibold text-accent-foreground tabular-nums",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

// components::CON-001
export type BadgeProps = Omit<ComponentProps<"span">, "children" | "className"> & {
  // components::REQ-007/AC-03. Also sets the badge's place in the layout
  className?: string
  variant?:
    | "neutral"
    | "dashed"
    | "muted"
    | "primary"
    | "primary-outline"
    | "success"
    | "warning"
    | "note"
    | "risk"
    | "count"
  children: ReactNode
}

function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge }
