import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { cn } from "cn"
import { CircleCheck, CircleX } from "lucide-react"
import { useEffect, useLayoutEffect, useRef } from "react"
import { focusVisibleClass } from "../../lib/focus"
import { fadeTransitionClass } from "../../lib/motion"

// components::REQ-011, components::CON-003.
//
// The `toast` call (components::REQ-011/AC-06) and the Toaster (components::CON-005). Base UI's manager hands a toast
// only to the Toasters mounted when it is raised, so one raised while none is mounted is held here
// (components::REQ-011/AC-09).
const manager = ToastPrimitive.createToastManager()
type Variant = "success" | "error"
type Raised = { title: string; type: Variant }
const held: Raised[] = []
let toasters = 0

function raise(raised: Raised) {
  if (toasters > 0) manager.add(raised)
  else held.push(raised)
}

// components::CON-001
export const toast = {
  success: (text: string) => raise({ title: text, type: "success" }),
  error: (text: string) => raise({ title: text, type: "error" }),
}

// The toast's timeout (components::REQ-011/AC-01), which Base UI pauses. Base UI's limit, three by default, only marks
// the toasts beyond it, so it is lifted (components::REQ-011/AC-08).
const timeout = 3200
const limit = Number.POSITIVE_INFINITY

// The column (components::REQ-011/AC-04) takes the pointer only where a toast is. Base UI lists the toasts newest first
// and sends Tab from the region to the newest, so they stay in that order in the page (components::REQ-011/AC-10), and
// the column is drawn from the bottom up. The column is the toasts' region (components::REQ-011/AC-03).
//
// More toasts than the window holds (components::REQ-011/AC-08). Drawn from the bottom up, the column starts at the
// newest. The padding above and below the toasts also leaves room for the toasts' shadows and the glow of their
// keyboard focus (selection-look::REQ-007), which the scrolling column clips. The browser's own scroll anchoring is
// off: Safari has none, so `Column` holds the toasts in view in place itself, the same way in every browser, Chromium
// included, where the tests run.
//
// The column's stacking order (components::REQ-001/AC-06): the select popup, the drawer and the confirm dialog open
// after the Toaster mounts and would otherwise cover it.
const viewportClass =
  "pointer-events-none fixed inset-x-4 bottom-0 z-60 flex max-h-dvh scroll-py-[18px] flex-col-reverse items-center gap-2 overflow-y-auto py-[18px] outline-none [overflow-anchor:none]"

// A floating surface (components::REQ-011/AC-05, components::REQ-001/AC-03, components::REQ-001/AC-05,
// components::REQ-011/AC-02). It follows the pointer while it is swiped, in Base UI's directions
// (components::REQ-011/AC-07). Base UI makes a toast focusable (components::REQ-001/AC-01).
const iconClass = "size-4 shrink-0"
const toastClass = cn(
  "pointer-events-auto max-w-[440px] translate-x-(--toast-swipe-movement-x) translate-y-(--toast-swipe-movement-y) flex items-center gap-2 rounded-2xl py-2 ps-3 pe-4 text-sm text-popover-foreground shadow-pop outline-none select-none pane-popover",
  fadeTransitionClass,
  focusVisibleClass,
)
const variantIcon = {
  success: <CircleCheck aria-hidden className={cn(iconClass, "text-success-mark")} />,
  error: <CircleX aria-hidden className={cn(iconClass, "text-error-mark")} />,
}

// The newest toast the column shows, and where it stands, while the column is scrolled up from the newest: a column
// drawn from the bottom up then has a negative scroll offset, and lists its toasts newest first, among Base UI's focus
// guards
function newestInView(column: HTMLElement, toasts: Set<Element>): { element: Element; top: number } | undefined {
  if (column.scrollTop >= 0) return undefined
  const bottom = column.getBoundingClientRect().bottom
  for (const element of column.children) {
    if (!toasts.has(element)) continue
    const top = element.getBoundingClientRect().top
    if (top < bottom) return { element, top }
  }
  return undefined
}

// The column and its toasts, newest first. While the column is scrolled up from the newest, a toast that arrives leaves
// the toasts in view where they stand: the newest toast in view is put back where it stood before. One that leaves
// lets the older toasts above it move down into its place, as in a column that fits the window: the newest toast in
// view is then one below it, or it is one the browser has scrolled 18px inside the column as it took the focus on a
// press, with the next newer one in view below it. Scrolled to the newest, the column stays there, and shows the toast
// that arrives. Each toast is drawn in front of the older ones above it, so that its shadow falls on them and theirs
// not on it, although it comes before them in the page.
function Column({ label }: { label: string }) {
  const { toasts } = ToastPrimitive.useToastManager()
  const column = useRef<HTMLDivElement>(null)
  const elements = useRef(new Set<Element>())
  const standing = useRef<{ element: Element; top: number } | undefined>(undefined)

  useLayoutEffect(() => {
    const view = column.current
    if (!view) return
    const noted = standing.current
    if (noted?.element.isConnected) view.scrollTop += noted.element.getBoundingClientRect().top - noted.top
    standing.current = newestInView(view, elements.current)
  }, [toasts])

  useEffect(() => {
    const view = column.current
    if (!view) return undefined
    const note = () => {
      standing.current = newestInView(view, elements.current)
    }
    view.addEventListener("scroll", note)
    return () => view.removeEventListener("scroll", note)
  }, [])

  return (
    <ToastPrimitive.Viewport ref={column} aria-label={label} className={viewportClass}>
      {toasts.map((item, index) => (
        <ToastPrimitive.Root
          key={item.id}
          style={{ zIndex: toasts.length - index }}
          ref={(element: HTMLDivElement | null) => {
            if (!element) return undefined
            elements.current.add(element)
            return () => {
              elements.current.delete(element)
            }
          }}
          toast={item}
          className={toastClass}
        >
          {variantIcon[item.type as Variant]}
          <ToastPrimitive.Title />
        </ToastPrimitive.Root>
      ))}
    </ToastPrimitive.Viewport>
  )
}

export type ToasterProps = {
  // components::CON-001: in place of Base UI's built-in English label
  "aria-label": string
}

function Toaster({ "aria-label": label }: ToasterProps) {
  // Base UI's provider, a child of this component, subscribes to the manager in its own effect, which runs before this
  // one: the toasts held until now are handed to it here
  useEffect(() => {
    toasters += 1
    for (const raised of held.splice(0)) manager.add(raised)
    return () => {
      toasters -= 1
    }
  }, [])

  return (
    <ToastPrimitive.Provider toastManager={manager} timeout={timeout} limit={limit}>
      <ToastPrimitive.Portal>
        <Column label={label} />
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  )
}

export { Toaster }
