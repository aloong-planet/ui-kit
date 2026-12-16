import { useEffect, type RefObject } from "react"

// How long the page stays without a scroll once the browser's scroll that brings a focused trigger into view has
// stopped; a smooth scroll fires one every frame while it runs
const focusScrollSettle = 100

// Whether all of `element` shows in the window and inside every ancestor that clips it, where the browser does not
// scroll to bring it into view as it takes focus
function wholeInView(element: Element): boolean {
  const box = element.getBoundingClientRect()
  const root = document.documentElement
  const inside = (area: { top: number; left: number; bottom: number; right: number }) =>
    box.top >= area.top && box.left >= area.left && box.bottom <= area.bottom && box.right <= area.right
  for (let area = element.parentElement; area && area !== root; area = area.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(area)
    if ((overflowX !== "visible" || overflowY !== "visible") && !inside(area.getBoundingClientRect())) return false
  }
  return inside({ top: 0, left: 0, bottom: root.clientHeight, right: root.clientWidth })
}

// components::REQ-014/AC-01, components::REQ-014/AC-02, charts::REQ-005/AC-06. A tooltip does not scroll itself, so every
// scroll is one outside it. Only a tooltip opened by keyboard focus meets the scroll the browser makes to bring its
// trigger into view. An instant one has already moved the page when the tooltip opens, and the browser fires its event
// in the next frame, before the frame's animation callbacks, so a scroll before the first of them is taken as the
// focus's. A smooth one has not started yet, and the trigger is still not wholly in view; it then fires frame after
// frame. After either, scrolls are taken as the focus's until none has come for `focusScrollSettle`.
// `setOpen` is a state setter or another function that keeps its identity, so the listeners stay while it is open.
export function useCloseTooltipOnScroll(open: boolean, triggerRef: RefObject<HTMLElement | null>, setOpen: (open: false) => void) {
  useEffect(() => {
    if (!open) return undefined
    const close = () => setOpen(false)
    const trigger = triggerRef.current
    const focused = trigger?.matches(":focus-visible") === true
    let phase: "opening" | "focus-scroll" | "open" = focused ? "opening" : "open"
    let settle: ReturnType<typeof setTimeout> | undefined
    const following = () => {
      phase = "focus-scroll"
      clearTimeout(settle)
      settle = setTimeout(() => (phase = "open"), focusScrollSettle)
    }
    if (focused && trigger && !wholeInView(trigger)) following()
    const scrolled = () => {
      if (phase === "open") close()
      else following()
    }
    const opened = requestAnimationFrame(() => {
      if (phase === "opening") phase = "open"
    })
    window.addEventListener("resize", close)
    document.addEventListener("scroll", scrolled, true)
    return () => {
      cancelAnimationFrame(opened)
      clearTimeout(settle)
      window.removeEventListener("resize", close)
      document.removeEventListener("scroll", scrolled, true)
    }
  }, [open, triggerRef, setOpen])
}
