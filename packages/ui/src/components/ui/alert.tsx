import { cn } from "cn"
import { CircleAlert } from "lucide-react"
import type { AccessibleNameProps } from "../../lib/props"

export type AlertProps = AccessibleNameProps & {
  messages: readonly { id: string; text: string }[]
  className?: string
}

const messageClass =
  "flex min-w-0 items-start gap-2 rounded-xl bg-notice px-3.25 py-2.25 text-sm whitespace-pre-wrap wrap-anywhere text-foreground"
const iconClass = "mt-0.5 size-4 shrink-0 text-error-mark"
const textClass = "min-w-0"

// Keep the log in the accessibility tree even when its parent lays out children with a gap.
export function Alert({ messages, className, "aria-label": label, "aria-labelledby": labelledBy }: AlertProps) {
  return (
    <div
      role={"log"}
      aria-live={"polite"}
      aria-relevant={"additions"}
      aria-atomic={false}
      aria-label={label}
      aria-labelledby={labelledBy}
      className={messages.length === 0 ? "absolute" : cn("grid min-w-0 gap-2", className)}
    >
      {messages.map(({ id, text }) => (
        <div key={id} className={messageClass}>
          <CircleAlert aria-hidden className={iconClass} />
          <span className={textClass}>{text}</span>
        </div>
      ))}
    </div>
  )
}
