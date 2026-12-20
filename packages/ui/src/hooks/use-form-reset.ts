import { useEffect, useLayoutEffect, useRef } from "react"
import { flushSync } from "react-dom"

// A form reset for a control whose value the kit keeps in React state, for a control left to itself (`enabled`):
// neither Base UI nor React listens for the reset of a form, so `reset` puts the control back to its `defaultValue`.
//
// The browser resets the form's inputs and selects, Base UI's hidden inputs among them, once the reset event has passed every
// listener and only if no listener cancelled it; each input goes back to its `value` attribute, which React keeps equal
// to the value it last rendered. So `reset` is committed before then and after the app's `onReset` has run, which React
// calls from its root container: from a listener on the form's root node, which the event reaches after the container.
// Then a form read right after `form.reset()` holds the control's `defaultValue`, as it holds the browser's own inputs'.
// An event the app keeps from reaching the root node, by stopping it, is applied in a task after it instead, once every
// listener has run.
export function useFormReset(findForm: () => HTMLFormElement | null | undefined, enabled: boolean, reset: () => void) {
  const latest = useRef(reset)
  useLayoutEffect(() => {
    latest.current = reset
  })
  useEffect(() => {
    const form = findForm()
    if (!enabled || !form) return
    const root = form.getRootNode()
    let pending: Event | null = null
    // Applied once, for this form's reset: the root node also hears the resets of other forms
    const apply = (event: Event) => {
      if (event !== pending) return
      pending = null
      if (!event.defaultPrevented) flushSync(() => { latest.current() })
    }
    const begun = (event: Event) => {
      pending = event
      setTimeout(() => { apply(event) })
    }
    form.addEventListener("reset", begun)
    root.addEventListener("reset", apply)
    return () => {
      form.removeEventListener("reset", begun)
      root.removeEventListener("reset", apply)
    }
  })
}
