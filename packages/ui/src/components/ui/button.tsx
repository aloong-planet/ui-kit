import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import type { ReactNode } from "react"
import { focusOnFillClass, focusVisibleClass } from "../../lib/focus"

// components::REQ-002, restyled from shadcn/ui's Mira button to the kit's look and scale (components::CON-003).
// Shared by every variant: keyboard focus (components::REQ-001/AC-01, lib/focus.ts), in the label's colour on the tonal
// buttons; a disabled button is muted and lets the pointer through (components::REQ-001/AC-02); and no colour changes
// with a transition (components::REQ-001/AC-04). The tonal buttons, `primary` and `danger`, take their ground, border
// and shadow from the look in force (selection-look::REQ-008).
const buttonVariants = cva(
  [
    "max-w-full min-w-0 cursor-pointer border whitespace-nowrap outline-none select-none disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none",
    focusVisibleClass,
  ],
  {
    variants: {
      variant: {
        default: "border-border-strong bg-background text-foreground hover:border-primary hover:bg-accent",
        primary: [
          "border-tonal-primary-border bg-tonal-primary text-primary-strong shadow-tonal-primary hover:border-tonal-primary-hover-border hover:bg-tonal-primary-hover hover:shadow-tonal-primary-hover",
          focusOnFillClass,
        ],
        danger: [
          "border-tonal-danger-border bg-tonal-danger text-error-foreground shadow-tonal-danger hover:border-tonal-danger-hover-border hover:bg-tonal-danger-hover hover:shadow-tonal-danger-hover",
          focusOnFillClass,
        ],
        ghost: "border-transparent bg-transparent text-muted-foreground hover:bg-accent hover:text-primary",
        // Inline text: no box of its own, so it takes the font of the text around it. Like any button it cannot wrap
        // with its sentence, so a label longer than the line is cut with an ellipsis (components::REQ-001/AC-05). It
        // clips rather than hides its overflow: an inline block that hides its overflow sits on its bottom edge
        // instead of on the baseline of its text, which takes it off the line of the text around it when it renders
        // as an element other than a `<button>`.
        link: "inline-block overflow-clip rounded-sm border-0 bg-transparent text-ellipsis text-inherit underline decoration-border-strong underline-offset-2 hover:text-foreground hover:decoration-current",
      },
      size: {
        default: "",
        sm: "",
        lg: "",
        icon: "",
        "icon-sm": "",
      },
    },
    // A size sets the box, so it applies to every variant but `link`. A text button, like a link, is a line of inline
    // content that its box cuts with an ellipsis, whatever shape the label is passed in (components::REQ-001/AC-05);
    // the line height fills the box inside its border, which centres the label, and an icon before the label sits on
    // its middle. An icon-only button is a fixed square with its icon centred.
    compoundVariants: [
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: ["default", "sm", "lg"],
        class: "inline-block truncate text-center align-middle [&>svg]:inline-block [&>svg]:align-middle",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "default",
        class: "h-7 rounded-md px-3.5 text-sm leading-6.5 [&>svg]:me-1.25 [&_svg:not([class*='size-'])]:size-3.5",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "sm",
        class: "h-5.5 rounded-md px-2.5 text-xs leading-5 [&>svg]:me-1 [&_svg:not([class*='size-'])]:size-3",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "lg",
        class: "h-11 min-w-11 rounded-md px-4 text-lg leading-10.5 [&>svg]:me-1.5 [&_svg:not([class*='size-'])]:size-4",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: ["icon", "icon-sm"],
        class: "inline-grid shrink-0 place-items-center",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "icon",
        class: "size-7 rounded-md [&_svg:not([class*='size-'])]:size-4",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "icon-sm",
        class: "size-5.5 rounded-sm [&_svg:not([class*='size-'])]:size-3.5",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type BaseProps = Omit<ButtonPrimitive.Props, "aria-label" | "children" | "className"> & {
  className?: string
}
type BoxVariant = { variant?: "default" | "primary" | "danger" | "ghost" }

// components::CON-001: a button writes no text of its own. A text button's label is its children; an icon-only
// button's accessible name is `aria-label`, which its sizes require, so a missing one fails the type check.
type TextButtonProps = BaseProps &
  BoxVariant & {
    size?: "default" | "sm" | "lg"
    children: ReactNode
    "aria-label"?: string
  }
type IconButtonProps = BaseProps &
  BoxVariant & {
    size: "icon" | "icon-sm"
    children: ReactNode
    "aria-label": string
  }
// A link is inline text in the size of the text around it, so it takes no size (components::REQ-002)
type LinkButtonProps = BaseProps & {
  variant: "link"
  size?: never
  children: ReactNode
  "aria-label"?: string
}

export type ButtonProps = TextButtonProps | IconButtonProps | LinkButtonProps

const iconClass = "inline-flex"

function Button({ className, variant = "default", size = "default", children, ...props }: ButtonProps) {
  const iconOnly = size === "icon" || size === "icon-sm"
  return (
    <ButtonPrimitive className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {iconOnly ? (
        // components::REQ-002/AC-03: the name comes from `aria-label`; the icon is hidden from screen readers
        <span aria-hidden className={iconClass}>
          {children}
        </span>
      ) : (
        children
      )}
    </ButtonPrimitive>
  )
}

export { Button }
