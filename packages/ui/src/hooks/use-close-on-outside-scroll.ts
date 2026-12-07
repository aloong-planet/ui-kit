import { useEffect, type RefObject } from "react"

// components::REQ-014/AC-01, for the select's popup and the date picker's
const resizeScrollWindow = 150

// `setOpen` is a state setter, which keeps its identity, so the listeners stay for as long as the popup is open and a
// resize is remembered across renders
export function useCloseOnOutsideScroll(open: boolean, popup: RefObject<HTMLElement | null>, setOpen: (open: boolean) => void) {
  useEffect(() => {
    if (!open) return undefined
    let resizedAt = Number.NEGATIVE_INFINITY
    const onResize = () => {
      resizedAt = performance.now()
    }
    const onScroll = (event: Event) => {
      if (performance.now() - resizedAt < resizeScrollWindow) return
      if (event.target instanceof Node && popup.current?.contains(event.target)) return
      setOpen(false)
    }
    window.addEventListener("resize", onResize)
    document.addEventListener("scroll", onScroll, true)
    return () => {
      window.removeEventListener("resize", onResize)
      document.removeEventListener("scroll", onScroll, true)
    }
  }, [open, popup, setOpen])
}
