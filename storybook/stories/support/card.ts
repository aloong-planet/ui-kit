// The parts of a Card that the Card's stories and tests read, and the looks they compare a card with
import { computed } from './computed'
import { castShadows } from './floating'

// The card a story marks with `data-card="<name>"`, and a part inside it marked with `data-part="<name>"`
export function card(canvas: HTMLElement, name: string): HTMLElement {
  const element = canvas.querySelector<HTMLElement>(`[data-card="${name}"]`)
  if (!element) throw new Error(`no ${name} card`)
  return element
}

export function part(scope: Element, name: string): HTMLElement {
  const element = scope.querySelector<HTMLElement>(`[data-part="${name}"]`)
  if (!element) throw new Error(`no ${name}`)
  return element
}

// The box inside a card's border, unrounded: the parts' text makes a card's height fractional, which `clientHeight`
// rounds
export function inside(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  const style = getComputedStyle(element)
  const [top, right, bottom, left] = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].map(parseFloat)
  return { top: rect.top + top, right: rect.right - right, bottom: rect.bottom - bottom, left: rect.left + left, width: rect.width - left - right }
}

// The look of a card and of its title and description: its ground, its border, its text colour and the shadows it
// casts
export function look(element: HTMLElement) {
  const style = getComputedStyle(element)
  return {
    ground: style.backgroundColor,
    border: [style.borderTopWidth, style.borderTopStyle, style.borderTopColor],
    text: style.color,
    shadow: castShadows(style.boxShadow).filter((shadow) => shadow !== 'none'),
    title: getComputedStyle(part(element, 'title')).color,
    description: getComputedStyle(part(element, 'description')).color,
  }
}

// A `default` card, which an unpressed `selectable` card looks like at rest
export const defaultLook = () => ({
  ground: computed('color', 'var(--card)'),
  border: ['1px', 'solid', computed('color', 'var(--border)')],
  text: computed('color', 'var(--card-foreground)'),
  shadow: [],
  title: computed('color', 'var(--card-foreground)'),
  description: computed('color', 'var(--muted-foreground)'),
})

// An unpressed `selectable` card at rest, a choice at rest in the look in force (selection-look::REQ-001/AC-01,
// selection-look::REQ-002/AC-01)
export const restLook = () => ({
  ...defaultLook(),
  ground: computed('color', 'var(--choice)'),
  border: ['1px', 'solid', computed('color', 'var(--choice-border)')],
})

// An unpressed `selectable` card under the pointer or with keyboard focus (selection-look::REQ-001/AC-02,
// selection-look::REQ-002/AC-02, selection-look::REQ-003/AC-02)
export const hoveredLook = () => ({ ...restLook(), ground: computed('color', 'var(--choice-hover)') })

// A pressed `selectable` card, under the pointer as well: chosen; its description is not changed by being chosen
// (selection-look::REQ-001/AC-03, selection-look::REQ-002/AC-03, selection-look::REQ-003/AC-01)
export const pressedLook = () => ({
  ...restLook(),
  ground: computed('color', 'var(--chosen)'),
  border: ['1px', 'solid', computed('color', 'var(--chosen-border)')],
  shadow: castShadows(computed('box-shadow', 'var(--shadow-chosen)')),
  title: computed('color', 'var(--primary-strong)'),
})
