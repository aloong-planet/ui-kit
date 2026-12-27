import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import type { ReactNode } from "react"
import { focusOnFillClass, focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"

// components::REQ-002, components::CON-003. Shared by every variant: components::REQ-001/AC-01 (lib/focus.ts),
// components::REQ-001/AC-02, where a disabled button lets the pointer through, and components::REQ-001/AC-04. The
// tonal buttons, `primary` and `danger`: selection-look::REQ-008.
const buttonVariants = cva(
  [
    "max-w-full min-w-0 cursor-pointer border font-medium whitespace-nowrap outline-none select-none disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none",
    stateTransitionClass,
    focusVisibleClass,
  ],
  {
    variants: {
      variant: {
        default: "sheen border-control-border bg-control text-foreground shadow-control hover:border-control-hover-border hover:bg-control-hover active:bg-control-active active:shadow-none",
        primary: [
          "border-tonal-primary-border bg-tonal-primary text-tonal-primary-foreground shadow-tonal-primary hover:border-tonal-primary-hover-border hover:bg-tonal-primary-hover hover:shadow-tonal-primary-hover active:shadow-none",
          focusOnFillClass,
        ],
        danger: [
          "border-tonal-danger-border bg-tonal-danger text-tonal-danger-foreground shadow-tonal-danger hover:border-tonal-danger-hover-border hover:bg-tonal-danger-hover hover:shadow-tonal-danger-hover active:shadow-none",
          focusOnFillClass,
        ],
        ghost: "border-transparent bg-transparent text-muted-foreground hover:bg-ghost-hover hover:text-primary-strong",
        // Inline text: no box of its own, so it takes the font of the text around it. Like any button it cannot wrap
        // with its sentence (components::REQ-001/AC-05). It clips rather than hides its overflow: an inline block that
        // hides its overflow sits on its bottom edge instead of on the baseline of its text, which takes it off the
        // line of the text around it when it renders as an element other than a `<button>`.
        link: "inline-block overflow-clip rounded-xs border-0 bg-transparent text-ellipsis text-inherit underline decoration-border-strong underline-offset-2 hover:text-foreground hover:decoration-current",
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
    // content in its box, whatever shape the label is passed in (components::REQ-001/AC-05); the line height fills the
    // box inside its border, which centres the label, and an icon before the label sits on its middle. An icon-only
    // button is a fixed square with its icon centred.
    compoundVariants: [
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: ["default", "sm", "lg"],
        class: "inline-block truncate text-center align-middle [&>svg]:inline-block [&>svg]:align-middle",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "default",
        class: "h-7 rounded-xl px-3 text-sm leading-6.5 [&>svg]:me-1.25 [&_svg:not([class*='size-'])]:size-3.5",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "sm",
        class: "h-5.5 rounded-md px-2 text-xs leading-5 [&>svg]:me-1 [&_svg:not([class*='size-'])]:size-3",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "lg",
        class: "h-11 min-w-11 rounded-3xl px-5 text-lg leading-10.5 [&>svg]:me-1.5 [&_svg:not([class*='size-'])]:size-4",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: ["icon", "icon-sm"],
        class: "inline-grid shrink-0 place-items-center",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "icon",
        class: "size-7 rounded-xl [&_svg:not([class*='size-'])]:size-4",
      },
      {
        variant: ["default", "primary", "danger", "ghost"],
        size: "icon-sm",
        class: "size-5.5 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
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

// components::CON-001. A text button's label is its children; an icon-only button's accessible name is `aria-label`.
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
// The link button (components::REQ-002)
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
        // components::REQ-002/AC-03: the name comes from `aria-label`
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
