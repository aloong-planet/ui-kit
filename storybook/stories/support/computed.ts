// What the browser computes for `value` as `property`, so that one colour written two ways (`#fff`,
// `rgb(255, 255, 255)`) compares equal; `var(--token)` gives the token as an element on the page reads it, or as one in
// `scope` does: a pane and a card set some tokens anew for what stands on them (selection-look::REQ-009/AC-02)
export function computed(property: 'color' | 'box-shadow' | 'background-image' | 'font-family', value: string, scope: Element = document.body): string {
  const probe = scope.appendChild(document.createElement('div'))
  probe.style.setProperty(property, value)
  const result = getComputedStyle(probe).getPropertyValue(property)
  probe.remove()
  return result
}

// A colour token as an element on the page, or in `scope`, reads it
export const colour = (token: string, scope?: Element): string => computed('color', `var(${token})`, scope)

// The stack theming::REQ-008 gives `font-sans`, as this browser writes it back: Chromium turns `BlinkMacSystemFont` into
// `system-ui` on a Mac and leaves it as it is on Linux
export const fontSans = (): string =>
  computed('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif')

// Whether nothing `element` draws moves by a transition or an animation, as components::REQ-001/AC-04 asks while the
// system asks for reduced motion, which the tests run with (vite.config.ts)
export function still(element: Element): boolean {
  const style = getComputedStyle(element)
  const moves = style.transitionProperty !== 'none' && style.transitionDuration.split(',').some((time) => parseFloat(time) > 0)
  return !moves && style.animationName === 'none'
}

// A radius token as an element on the page reads it, in pixels
export function radius(token: string): string {
  const probe = document.body.appendChild(document.createElement('div'))
  probe.style.borderRadius = `var(${token})`
  const read = getComputedStyle(probe).borderTopLeftRadius
  probe.remove()
  return read
}
