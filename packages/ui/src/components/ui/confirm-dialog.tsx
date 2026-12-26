import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"
import { cn } from "cn"
import { useRef, type ReactNode } from "react"

import { useReturnFocus } from "../../hooks/use-return-focus"
import { fadeTransitionClass } from "../../lib/motion"
import { Button } from "./button"

// components::REQ-010, components::REQ-001/AC-04, components::CON-003.
//
// The box (components::REQ-010/AC-05) is a floating surface (components::REQ-001/AC-03). Its two buttons are
// components::REQ-010/AC-01, its title and body components::REQ-001/AC-05, and its body's height
// components::REQ-010/AC-07. The box is centred by its margins rather than moved by a transform, so once
// it is open it sets up no box that would hold the fixed elements inside it.
//
// Base UI makes it a modal alert dialog (components::REQ-010/AC-02, components::REQ-010/AC-06), with the focus going to
// cancel as the least destructive choice (components::REQ-010/AC-03). When the element that had the focus is gone,
// `useReturnFocus` says where it returns. A button's own click handler runs before the one Base UI's close part adds,
// so `onConfirm` is called before `onOpenChange(false)` (components::REQ-010/AC-04). Rendered inside an open drawer, it
// is a dialog nested in the drawer's (components::REQ-010/AC-09); Base UI leaves out a nested dialog's scrim, which
// this one renders all the same (components::REQ-010/AC-08).
const scrimClass = cn("fixed inset-0 z-50 bg-overlay", fadeTransitionClass)

const boxClass =
  "fixed inset-x-0 top-[7vh] z-50 mx-auto flex max-h-[82vh] w-[min(520px,88vw)] flex-col rounded-3xl p-5 text-popover-foreground shadow-pop outline-none pane-panel on-card transition-[opacity,scale] duration-220 ease-ui data-starting-style:scale-97 data-starting-style:opacity-0 data-ending-style:transition-none motion-reduce:transition-none"

const titleClass = "shrink-0 text-lg font-semibold wrap-break-word"

// The body scrolls, and a scrolling element clips what its children draw outside it, so 4px of padding, taken back by as
// much negative margin, keeps in view, of a control at its edge, the focus outline of a checkbox or a switch
// (components::REQ-001/AC-01) and 4px of the focus glow (selection-look::REQ-007), without moving the text
const bodyClass =
  "-mx-1 mt-0.5 mb-4 min-h-0 overflow-y-auto p-1 text-sm leading-[1.65] wrap-break-word text-muted-foreground"

const buttonsClass = "flex shrink-0 justify-end gap-2"

// components::CON-001. The app opens and closes it as it does the drawer: it shows while `open` is set, and reports Esc
// and cancel through `onOpenChange(false)`; the confirming action is reported through `onConfirm`, once, before the
// dialog reports closing.
export type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  children: ReactNode
  cancelLabel: ReactNode
  confirmLabel: ReactNode
  destructive?: boolean
  onConfirm: () => void
}

function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  cancelLabel,
  confirmLabel,
  destructive = false,
  onConfirm,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const { initialFocus, finalFocus } = useReturnFocus(() => cancelRef.current)
  const confirmVariant = destructive ? "danger" : "primary"
  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Backdrop forceRender className={scrimClass} />
        <AlertDialogPrimitive.Popup initialFocus={initialFocus} finalFocus={finalFocus} className={boxClass}>
          <AlertDialogPrimitive.Title className={titleClass}>{title}</AlertDialogPrimitive.Title>
          <AlertDialogPrimitive.Description render={<div />} className={bodyClass}>
            {children}
          </AlertDialogPrimitive.Description>
          <div className={buttonsClass}>
            <AlertDialogPrimitive.Close ref={cancelRef} render={<Button>{cancelLabel}</Button>} />
            <AlertDialogPrimitive.Close
              render={
                <Button variant={confirmVariant} onClick={() => onConfirm()}>
                  {confirmLabel}
                </Button>
              }
            />
          </div>
        </AlertDialogPrimitive.Popup>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  )
}

export { ConfirmDialog }
