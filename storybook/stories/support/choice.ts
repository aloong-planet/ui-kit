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

type BoxLook = ReturnType<typeof boxLook>

/** A ground, a border and a shadow, by the names of their tokens, as an element on the page or in `scope` reads them */
export function tokenLook(ground: string, border: string, shadow: string, scope?: Element): BoxLook {
  return {
    ground: computed('color', `var(${ground})`, scope),
    border: ['1px', computed('color', `var(${border})`, scope)],
    shadow: cast(computed('box-shadow', `var(${shadow})`, scope)),
  }
}

/**
 * A choice's look in the look in force: at rest, under the pointer or chosen. With keyboard focus (`focused`) the glow
 * comes before its own shadow (selection-look::REQ-007, and keyboard focus on a chosen choice); `focus` is an unchosen
 * choice with keyboard focus and no pointer on it, which has the ground it has under the pointer and the border it has
 * at rest (selection-look::REQ-003/AC-02).
 */
export function choiceIn(state: 'rest' | 'hover' | 'focus' | 'chosen', focused = state === 'focus'): BoxLook {
  const drawn = {
    rest: () => tokenLook('--choice', '--choice-border', '--shadow-choice'),
    hover: () => tokenLook('--choice-hover', '--choice-hover-border', '--shadow-choice'),
    focus: () => tokenLook('--choice-hover', '--choice-border', '--shadow-choice'),
    chosen: () => tokenLook('--chosen', '--chosen-border', '--shadow-chosen'),
  }[state]()
  return focused ? { ...drawn, shadow: [...cast(computed('box-shadow', 'var(--shadow-focus)')), ...drawn.shadow] } : drawn
}

/** Secondary text on a choice, a step lighter on dark glass (selection-look::REQ-009/AC-02) */
export function mutedOnChoice(): string {
  const root = document.documentElement
  const darkGlass = root.classList.contains('dark') && root.getAttribute('data-look') !== 'lifted'
  return computed('color', darkGlass ? 'color-mix(in srgb, #ffffff 20%, var(--muted-foreground))' : 'var(--muted-foreground)')
}

/** A segment's or a page tab's look at rest, under the pointer or chosen (selection-look::REQ-004) */
export function segmentIn(state: 'rest' | 'hover' | 'chosen', hover: '--segment-hover' | '--tab-hover' = '--segment-hover'): BoxLook {
  if (state === 'chosen') return tokenLook('--segment-chosen', '--chosen-border', '--shadow-chosen')
  const none = computed('color', 'transparent')
  return { ground: state === 'hover' ? computed('color', `var(${hover})`) : none, border: ['1px', none], shadow: [] }
}

/** A trigger's look at rest, under the pointer or open, in the look in force */
export function triggerIn(state: 'rest' | 'hover' | 'open'): BoxLook {
  return {
    rest: () => tokenLook('--trigger', '--trigger-border', '--shadow-trigger'),
    hover: () => tokenLook('--trigger-hover', '--trigger-hover-border', '--shadow-trigger'),
    open: () => tokenLook('--trigger-open', '--trigger-open-border', '--shadow-trigger-open'),
  }[state]()
}

/** A date picker dropdown's look, a trigger's on the popup `surface` with a choice's shadow (date-picker::REQ-006/AC-03) */
export function dropdownIn(state: 'rest' | 'hover', surface: Element): BoxLook {
  return state === 'rest'
    ? tokenLook('--trigger', '--trigger-border', '--shadow-choice', surface)
    : tokenLook('--trigger-hover', '--trigger-hover-border', '--shadow-choice', surface)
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

