import { createChangeEventDetails } from "@base-ui/react/internals/createBaseUIEventDetails"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import { createContext, useContext, useId, type ComponentProps, type ReactNode } from "react"
import { focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"

// components::REQ-006, components::CON-003: a card and the parts it stacks. Mira passes the card's spacing to the parts
// in a CSS variable of its own; the kit's components read no variable but the tokens and Tailwind's
// (components::CON-004), so the parts read the size of the card they are in from React instead, which a card inside
// another card's content sets for its own parts.
type Size = "default" | "sm"
const CardSize = createContext<Size>("default")

const slot = {
  header: "card-header",
  title: "card-title",
  description: "card-description",
  action: "card-action",
  content: "card-content",
  footer: "card-footer",
}

// An image placed directly in the card (components::REQ-006/AC-05): the card clips it to its corners. A `selectable`
// card (components::REQ-006, selection-look::REQ-001, selection-look::REQ-002, selection-look::REQ-003): its border is
// the card's own, which lies outside the box its children fill, so an image at its edge does not cover it; the outline
// of keyboard focus (components::REQ-001/AC-01) is painted after the children. A disabled card lets the pointer through
// (components::REQ-001/AC-02). components::REQ-001/AC-04.
const cardVariants = cva(
  "group/card flex flex-col overflow-hidden rounded-3xl text-sm has-[>img:first-child]:pt-0 has-[>img:last-child]:pb-0",
  {
    variants: {
      variant: {
        default: "on-card bg-card text-card-foreground shadow-card",
        selectable:
          [
            "cursor-pointer rounded-lg border border-choice-border bg-choice sheen text-card-foreground shadow-choice outline-none select-none not-data-pressed:hover:border-choice-hover-border not-data-pressed:hover:bg-choice-hover not-data-pressed:focus-visible:bg-choice-hover data-pressed:border-chosen-border data-pressed:bg-chosen data-pressed:bg-none data-pressed:shadow-chosen data-disabled:pointer-events-none data-disabled:opacity-45",
            stateTransitionClass,
            focusVisibleClass,
          ],
        dashed: "border border-dashed border-border-dashed bg-transparent text-muted-foreground",
      },
      size: {
        default: "gap-3.5 py-3.5",
        sm: "gap-2.5 py-2.5",
      },
    },
  }
)

type CardBase = {
  // Sets the card's place in the layout
  className?: string
  size?: Size
}
type StaticCardProps = CardBase & Omit<ComponentProps<"div">, "className"> & { variant?: "default" | "dashed" }
// components::REQ-006/AC-02, components::CON-001. A `selectable` card renders a `<div>` with the button role, so the
// parts inside it stay valid markup and it takes the same place in a layout as a card of any other variant.
type SelectableCardProps = CardBase &
  Omit<TogglePrimitive.Props, "children" | "className" | "nativeButton" | "render" | "value"> & {
    variant: "selectable"
    children: ReactNode
  }

export type CardProps = StaticCardProps | SelectableCardProps

function SelectableCard({
  className, variant, size = "default", pressed, onPressedChange, style, ...toggleProps
}: SelectableCardProps) {
  const value = useId()
  // The primitive reads selection from its group. An explicit pressed prop belongs to the Card's caller.
  const controlledProps = pressed === undefined ? {} : {
    "aria-pressed": pressed,
    "data-pressed": pressed ? "" : undefined,
    style: typeof style === "function" ? (state: TogglePrimitive.State) => style({ ...state, pressed }) : style,
    onPressedChange: ((_, request) => {
      request.cancel()
      onPressedChange?.(!pressed, createChangeEventDetails(request.reason, request.event, request.trigger))
    }) satisfies NonNullable<TogglePrimitive.Props["onPressedChange"]>,
  }
  return (
    <CardSize.Provider value={size}>
      <TogglePrimitive
        value={value}
        className={cn(cardVariants({ variant, size }), className)}
        nativeButton={false}
        render={<div />}
        pressed={pressed}
        style={style}
        onPressedChange={onPressedChange}
        {...toggleProps}
        {...controlledProps}
      />
    </CardSize.Provider>
  )
}

function Card(props: CardProps) {
  if (props.variant === "selectable") return <SelectableCard {...props} />
  const { className, variant = "default", size = "default", ...divProps } = props
  return (
    <CardSize.Provider value={size}>
      <div className={cn(cardVariants({ variant, size }), className)} {...divProps} />
    </CardSize.Provider>
  )
}

// The spacing of the card's size from its side edges, and between the part's own text and a `border-b` the caller
// gives a header or a `border-t` it gives a footer, as shadcn/ui's card has it; a border given with another class gets
// none
const partVariants = cva("", {
  variants: {
    part: {
      header: "",
      content: "",
      footer: "",
    },
    size: {
      default: "px-3.5",
      sm: "px-2.5",
    },
  },
  compoundVariants: [
    { part: "header", size: "default", class: "[.border-b]:pb-3.5" },
    { part: "header", size: "sm", class: "[.border-b]:pb-2.5" },
    { part: "footer", size: "default", class: "[.border-t]:pt-3.5" },
    { part: "footer", size: "sm", class: "[.border-t]:pt-2.5" },
  ],
})

// The title and the description in column one, the action in column two beside both (components::REQ-006/AC-04)
function CardHeader({ className, ...props }: ComponentProps<"div">) {
  const size = useContext(CardSize)
  return (
    <div
      data-slot={slot.header}
      className={cn(
        "grid auto-rows-min items-start gap-x-3 gap-y-0.5 has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto]",
        partVariants({ part: "header", size }),
        className
      )}
      {...props}
    />
  )
}

const titleSizeClass: Record<Size, string> = { default: "text-md leading-5", sm: "text-base leading-5" }

// The title of a pressed `selectable` card (selection-look::REQ-003/AC-01)
function CardTitle({ className, ...props }: ComponentProps<"div">) {
  const size = useContext(CardSize)
  return (
    <div
      data-slot={slot.title}
      className={cn("font-semibold group-data-pressed/card:text-primary-strong", titleSizeClass[size], className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot={slot.description} className={cn("text-xs text-muted-foreground", className)} {...props} />
}

function CardAction({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot={slot.action}
      className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: ComponentProps<"div">) {
  const size = useContext(CardSize)
  return <div data-slot={slot.content} className={cn(partVariants({ part: "content", size }), className)} {...props} />
}

// Its items in a row
function CardFooter({ className, ...props }: ComponentProps<"div">) {
  const size = useContext(CardSize)
  return (
    <div
      data-slot={slot.footer}
      className={cn("flex items-center", partVariants({ part: "footer", size }), className)}
      {...props}
    />
  )
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle }
