// Keyboard focus as the components show it (components::REQ-001/AC-01, selection-look::REQ-007), read the same way in
// every component's tests
import { computed } from '../../stories/support/computed'
import { castShadows } from '../../stories/support/floating'
import { userEvent } from 'vitest/browser'

const root = document.documentElement

// The glow of the glass look, as the browser computes it on the page
function glassGlow(): string[] {
  root.setAttribute('data-look', 'glass')
  return castShadows(computed('box-shadow', 'var(--shadow-focus)'))
}

/**
 * Whether the glass look's glow is among the shadows `element` draws, in each look, read while it has the focus. The
 * root's look is put back afterwards.
 */
export function focusGlow(element: Element): { lifted: boolean; glass: boolean } {
  const before = root.getAttribute('data-look')
  try {
    const glow = glassGlow()
    const glowsIn = (look: 'lifted' | 'glass') => {
      root.setAttribute('data-look', look)
      const drawn = castShadows(getComputedStyle(element).boxShadow)
      return glow.length > 0 && glow.every((layer) => drawn.includes(layer))
    }
    return { lifted: glowsIn('lifted'), glass: glowsIn('glass') }
  } finally {
    if (before === null) root.removeAttribute('data-look')
    else root.setAttribute('data-look', before)
  }
}

/** The glow as it must show while an element has the focus: in the glass look only */
export const shownGlow = { lifted: false, glass: true }

/**
 * What keyboard focus shows on `element`, read while it has the focus: its outline (style, width, colour, offset) and
 * whether the glow is among its shadows in each look
 */
export function keyboardFocus(element: Element): { outline: string[]; glow: { lifted: boolean; glass: boolean } } {
  const style = getComputedStyle(element)
  const outline = [style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset]
  return { outline, glow: focusGlow(element) }
}

/**
 * Keyboard focus as it must show: a solid 2px outline inside the element's edge in `colour`, `--ring` but on a solid
 * fill, and the glow in the glass look only. On a checkbox and a switch the outline stands 2px outside: `offset` is
 * '2px'.
 */
export function shownFocus(colour = computed('color', 'var(--ring)'), offset = '-2px') {
  return { outline: ['solid', '2px', colour, offset], glow: shownGlow }
}

/**
 * What a field, a box of chips or a slot of a one-time code must show while it has the focus, beside its size: its
 * border, the shadows it draws, and whether the glow in the theme's colour is among them (text-field::REQ-003/AC-02);
 * invalid, the error's own border and glow (text-field::REQ-003/AC-03)
 */
export function shownFieldFocus(validity: 'valid' | 'invalid') {
  const invalid = validity === 'invalid'
  return {
    border: ['1px', computed('color', invalid ? 'var(--error-border)' : 'var(--ring)')],
    shadow: castShadows(computed('box-shadow', invalid ? 'var(--shadow-field-invalid)' : 'var(--shadow-field-focus)')),
    outline: 'none',
    glow: invalid ? { lifted: false, glass: false } : shownGlow,
  }
}

/** The same, read from `element` */
export function fieldFocus(element: Element) {
  const style = getComputedStyle(element)
  return {
    border: [style.borderTopWidth, style.borderTopColor],
    shadow: castShadows(style.boxShadow),
    outline: style.outlineStyle,
    glow: focusGlow(element),
  }
}

/** Moves the focus onto a field the way a person does: by Tab from the keyboard, or by a click from the pointer */
export const focusFrom = {
  keyboard: () => userEvent.tab(),
  pointer: (element: HTMLElement) => userEvent.click(element),
}
