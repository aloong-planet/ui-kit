import { cn } from "cn"
import type { AccessibleNameProps } from "../../lib/props"

export type AlertProps = AccessibleNameProps & {
  messages: readonly { id: string; text: string }[]
  className?: string
}

const messageClass =
  "min-w-0 rounded-md border border-error-foreground bg-error px-3.5 py-2.5 text-sm whitespace-pre-wrap wrap-anywhere text-error-foreground"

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
      {messages.map(({ id, text }) => <div key={id} className={messageClass}>{text}</div>)}
    </div>
  )
}
