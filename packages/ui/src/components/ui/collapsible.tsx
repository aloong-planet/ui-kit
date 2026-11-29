import { Collapsible as Primitive } from "@base-ui/react/collapsible"
import { cn } from "cn"
import { ChevronRight } from "lucide-react"
import { Component, createRef, type ReactNode } from "react"

export type CollapsibleProps = {
  label: string
  children: ReactNode
  className?: string
  disabled?: boolean
  onOpenChange?: (open: boolean) => void
} & ({ open: boolean; defaultOpen?: never } | { defaultOpen?: boolean; open?: never })

const triggerClass = cn(
  "flex min-h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-left text-sm text-foreground outline-none hover:bg-accent",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
  "disabled:pointer-events-none disabled:opacity-45 aria-expanded:[&>svg]:rotate-90",
)
const chevronClass = "shrink-0"
const labelClass = "min-w-0 wrap-anywhere whitespace-normal"
const panelClass = "wrap-anywhere text-sm text-foreground"

class Disclosure extends Component<CollapsibleProps> {
  private trigger = createRef<HTMLButtonElement>()
  private panel = createRef<HTMLDivElement>()

  // The caller can remove the focused child in the same commit that closes the panel.
  getSnapshotBeforeUpdate(previous: CollapsibleProps) {
    return previous.open === true && this.props.open === false && !this.props.disabled &&
      this.panel.current?.matches(":focus-within") === true
  }

  componentDidUpdate(_previous: CollapsibleProps, _state: unknown, restoreFocus: boolean) {
    if (restoreFocus) this.trigger.current?.focus()
  }

  render() {
    const { label, children, className, onOpenChange, ...state } = this.props
    return (
      <Primitive.Root className={cn("min-w-0", className)} {...state} onOpenChange={(nextOpen) => onOpenChange?.(nextOpen)}>
        <Primitive.Trigger ref={this.trigger} className={triggerClass}>
          <ChevronRight aria-hidden size={14} className={chevronClass} />
          <span className={labelClass}>{label}</span>
        </Primitive.Trigger>
        <Primitive.Panel ref={this.panel} className={panelClass}>{children}</Primitive.Panel>
      </Primitive.Root>
    )
  }
}

export function Collapsible(props: CollapsibleProps) {
  return <Disclosure {...props} />
}
