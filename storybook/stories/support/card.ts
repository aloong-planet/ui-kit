// The parts of a Card that the Card's stories and tests read, and the looks they compare a card with
import { mutedOnChoice } from './choice'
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

// The shadows of a shadow token, none where the look in force draws none
const shadows = (token: string) => castShadows(computed('box-shadow', `var(${token})`))

// A `default` card (selection-look::REQ-011)
export const defaultLook = () => ({
  ground: computed('color', 'var(--card)'),
  border: ['0px', 'solid', computed('color', 'var(--card-foreground)')],
  text: computed('color', 'var(--card-foreground)'),
  shadow: shadows('--shadow-card'),
  title: computed('color', 'var(--card-foreground)'),
  description: computed('color', 'var(--muted-foreground)'),
})

// An unpressed `selectable` card at rest, a choice at rest in the look in force (selection-look::REQ-001/AC-01,
// selection-look::REQ-002/AC-01)
export const restLook = () => ({
  ...defaultLook(),
  ground: computed('color', 'var(--choice)'),
  border: ['1px', 'solid', computed('color', 'var(--choice-border)')],
  shadow: shadows('--shadow-choice'),
  description: mutedOnChoice(),
})

// An unpressed `selectable` card under the pointer (selection-look::REQ-001/AC-02, selection-look::REQ-002/AC-02)
export const hoveredLook = () => ({
  ...restLook(),
  ground: computed('color', 'var(--choice-hover)'),
  border: ['1px', 'solid', computed('color', 'var(--choice-hover-border)')],
})

// An unpressed `selectable` card with keyboard focus and no pointer on it: the ground it has under the pointer
// (selection-look::REQ-003/AC-02), and the glow (selection-look::REQ-007)
export const focusedLook = () => ({
  ...restLook(),
  ground: computed('color', 'var(--choice-hover)'),
  shadow: [...shadows('--shadow-focus'), ...shadows('--shadow-choice')],
})

// A pressed `selectable` card, under the pointer as well: chosen; its description is not changed by being chosen
// (selection-look::REQ-001/AC-03, selection-look::REQ-002/AC-03, selection-look::REQ-003/AC-01)
export const pressedLook = () => ({
  ...restLook(),
  ground: computed('color', 'var(--chosen)'),
  border: ['1px', 'solid', computed('color', 'var(--chosen-border)')],
  shadow: shadows('--shadow-chosen'),
  title: computed('color', 'var(--primary-strong)'),
})
