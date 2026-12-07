// Choices and triggers as the components draw them in either look (selection-look::REQ-001, selection-look::REQ-002,
// selection-look::REQ-003, selection-look::REQ-004, selection-look::REQ-005), read the same way in every component's
// stories and tests. The expected values come from the look tokens in force, whose values the tokens story checks
// (theming-tokens.stories.tsx).
import { computed } from './computed'
import { castShadows } from './floating'


/** The shadows a computed `box-shadow` casts, none for `none` */
export function cast(shadow: string): string[] {
  return shadow === 'none' ? [] : castShadows(shadow)
}

/** The ground, border and shadows of a choice or a trigger */
export function boxLook(element: Element): { ground: string; border: string[]; shadow: string[] } {
  const style = getComputedStyle(element)
  return { ground: style.backgroundColor, border: [style.borderTopWidth, style.borderTopColor], shadow: cast(style.boxShadow) }
}

/**
 * A choice's look at rest, under the pointer or chosen, in the look in force; `focused`, with keyboard focus, whose glow
 * comes before a chosen choice's shadow (selection-look::REQ-007, and keyboard focus on a chosen choice)
 */
export function choiceIn(state: 'rest' | 'hover' | 'chosen', focused = false): { ground: string; border: string[]; shadow: string[] } {
  const ground = { rest: 'var(--choice)', hover: 'var(--choice-hover)', chosen: 'var(--chosen)' }[state]
  const border = state === 'chosen' ? 'var(--chosen-border)' : 'var(--choice-border)'
  return {
    ground: computed('color', ground),
    border: ['1px', computed('color', border)],
    shadow: [
      ...(focused ? cast(computed('box-shadow', 'var(--shadow-focus)')) : []),
      ...(state === 'chosen' ? cast(computed('box-shadow', 'var(--shadow-chosen)')) : []),
    ],
  }
}

/** A trigger's look at rest, under the pointer or open, in the look in force */
export function triggerIn(state: 'rest' | 'hover' | 'open'): { ground: string; border: string[]; shadow: string[] } {
  const token = { rest: '--trigger', hover: '--trigger-hover', open: '--trigger-open' }[state]
  return {
    ground: computed('color', `var(${token})`),
    border: ['1px', computed('color', `var(${token}-border)`)],
    shadow: state === 'open' ? cast(computed('box-shadow', 'var(--shadow-trigger-open)')) : [],
  }
}

/** What `read` gives in the lifted and in the glass look; the root's look is put back afterwards */
export function inEachLook<T>(read: () => T): { lifted: T; glass: T } {
  const root = document.documentElement
  const before = root.getAttribute('data-look')
  try {
    root.setAttribute('data-look', 'lifted')
    const lifted = read()
    root.setAttribute('data-look', 'glass')
    return { lifted, glass: read() }
  } finally {
    if (before === null) root.removeAttribute('data-look')
    else root.setAttribute('data-look', before)
  }
}

