import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"
import { X } from "lucide-react"
import type { ReactNode } from "react"

import { useReturnFocus } from "../../hooks/use-return-focus"
import { fadeTransitionClass } from "../../lib/motion"
import { Button } from "./button"

// components::REQ-009, components::REQ-001/AC-04, components::CON-003.
//
// The panel and its header (components::REQ-009/AC-04) are a floating surface (components::REQ-001/AC-03). Its body is
// components::REQ-009/AC-05; its title and body, components::REQ-001/AC-05.
//
// Base UI makes it a modal dialog (components::REQ-009/AC-01, components::REQ-009/AC-02), with the focus going onto the
// close button, the first element in it that takes focus. When the element that had the focus is gone,
// `useReturnFocus` says where it returns.
const scrimClass = cn("fixed inset-0 z-50 bg-overlay", fadeTransitionClass)

const panelClass =
  "fixed z-50 flex w-[min(720px,80vw)] flex-col overflow-hidden text-popover-foreground shadow-pop outline-none pane-panel pane-edge on-card transition-[opacity,translate] duration-220 ease-ui data-starting-style:translate-x-6 data-starting-style:opacity-0 data-ending-style:transition-none motion-reduce:transition-none"

const headerClass = "pt-3.5 pe-12 pb-3.75 ps-5"

const titleClass = "text-lg font-semibold wrap-break-word text-foreground"

const closeVariant = "ghost"
const closeSize = "icon"
const closeClass = "absolute top-2.75 right-3.5"

const bodyClass = "min-h-0 flex-1 overflow-y-auto px-5 py-4 wrap-break-word"

// components::CON-001. The app opens and closes it: it shows while `open` is set, and reports each way of closing it
// through `onOpenChange(false)`.
export type DrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  closeLabel: string
  children: ReactNode
}

// Focus moves onto the first element in the drawer that takes focus, Base UI's default
const firstFocusable = () => true as const

function Drawer({ open, onOpenChange, title, closeLabel, children }: DrawerProps) {
  const { initialFocus, finalFocus } = useReturnFocus(firstFocusable)
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className={scrimClass} />
        <DialogPrimitive.Popup initialFocus={initialFocus} finalFocus={finalFocus} className={panelClass}>
          <div className={headerClass}>
            <DialogPrimitive.Title className={titleClass}>{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close
              render={
                <Button variant={closeVariant} size={closeSize} aria-label={closeLabel} className={closeClass}>
                  <X />
                </Button>
              }
            />
          </div>
          <div className={bodyClass}>{children}</div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export { Drawer }
