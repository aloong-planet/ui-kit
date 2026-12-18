import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { useId, useRef, useState, useSyncExternalStore, type ReactElement } from "react"
import { createPortal } from "react-dom"
import { useCloseTooltipOnScroll } from "../../hooks/use-close-tooltip-on-scroll"
import { tooltipClass, tooltipLayerClass } from "../../lib/tooltip-look"

// components::REQ-008, components::CON-003.
//
// components::REQ-008/AC-01, components::REQ-008/AC-03, components::REQ-008/AC-05, components::REQ-008/AC-06: the last
// follows from Base UI's hover listening only to the pointer entering and leaving the trigger.
const openDelay = 0
// Base UI closes the tooltip when the pointer leaves, even while keyboard focus on the trigger still holds it open, and
// when the keyboard focus leaves, even while the pointer on the trigger or on the tooltip still holds it open. A close
// for either reason is ignored while the other still holds, so the tooltip closes only when neither does. Once a close
// on the focus leaving has been ignored, Base UI no longer closes the tooltip when the pointer leaves it (it still does
// when the pointer leaves the trigger), so that close is made here.
const hoverClose = "trigger-hover"
const focusClose = "trigger-focus"

// It never moves to a side on the other axis; along its side it shifts to stay in the window
// (components::REQ-008/AC-02). Base UI renders it in a portal at the end of the page, out of any ancestor of the
// trigger that clips.
const sideOffset = 6
const collisionAvoidance = { side: "flip", align: "shift", fallbackAxisSide: "none" } as const
const warningClass = "mt-1 block text-tooltip-warning"

// Whether the component renders in a browser rather than on a server, which never changes while it is mounted
const subscribeToNothing = () => () => {}
const inBrowserSnapshot = () => true
const onServerSnapshot = () => false

export type TooltipProps = {
  // components::CON-001
  text: string
  // components::REQ-008/AC-04
  warning?: string
  side?: "top" | "bottom" | "left" | "right"
  // The trigger: one element that takes a ref and the props it is given, such as a kit Button
  children: ReactElement
}

function Tooltip({ text, warning, side = "bottom", children }: TooltipProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const heldByPointer = useRef(false)
  // components::REQ-008/AC-03. The description is read from an element that stays in the page while the tooltip is
  // closed, so the trigger is described from the moment it takes focus; Base UI's tooltip sets no description itself.
  // The element stands at the end of the page: not inside the trigger, where its text would join a text button's name,
  // and not beside it, where rules on the children of the trigger's container would count it. A render on a server has
  // no page to put it in, so it is put there once the page is in a browser.
  const descriptionId = useId()
  const description = warning === undefined ? text : `${text} ${warning}`
  const inBrowser = useSyncExternalStore(subscribeToNothing, inBrowserSnapshot, onServerSnapshot)

  useCloseTooltipOnScroll(open, triggerRef, setOpen)

  return (
    <TooltipPrimitive.Root
      open={open}
      onOpenChange={(next, { reason }) => {
        if (!next && reason === hoverClose && triggerRef.current?.matches(":focus-visible")) return
        if (!next && reason === focusClose && (triggerRef.current?.matches(":hover") || popupRef.current?.matches(":hover"))) {
          heldByPointer.current = true
          return
        }
        heldByPointer.current = false
        setOpen(next)
      }}
    >
      <TooltipPrimitive.Trigger ref={triggerRef} delay={openDelay} aria-describedby={descriptionId} render={children} />
      {inBrowser &&
        createPortal(
          <span id={descriptionId} hidden>
            {description}
          </span>,
          document.body,
        )}
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner
          side={side}
          sideOffset={sideOffset}
          collisionAvoidance={collisionAvoidance}
          className={tooltipLayerClass}
        >
          <TooltipPrimitive.Popup
            ref={popupRef}
            className={tooltipClass}
            // components::REQ-008/AC-03: Base UI makes its popup focusable (`tabindex="-1"`), so that a click on it
            // would take the focus off the trigger and onto it
            tabIndex={undefined}
            onMouseLeave={(event) => {
              if (!heldByPointer.current || triggerRef.current?.contains(event.relatedTarget as Node | null)) return
              heldByPointer.current = false
              setOpen(false)
            }}
          >
            {text}
            {warning !== undefined && <span className={warningClass}>{warning}</span>}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

export { Tooltip }
