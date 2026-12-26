// What the stories and tests of the floating surfaces read of an open surface that Base UI renders in a portal: what
// could clip it, the shadow it casts (components::REQ-001/AC-03), and what stands in front (components::REQ-001/AC-06).

import { looks, paneGround, themes } from '../theming-token-values'
import { computed } from './computed'

// The ground, the edge and the shadow of an open pane: a popup or a toast draws its ground itself, a drawer or a dialog
// on a layer behind its content
export function paneLook(surface: Element, kind: 'popup' | 'panel') {
  const style = getComputedStyle(surface)
  return {
    ground: getComputedStyle(surface, kind === 'panel' ? '::before' : null).backgroundImage,
    border: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth],
    shadow: castShadows(style.boxShadow),
  }
}

// The same as selection-look::REQ-009/AC-03 and selection-look::REQ-009/AC-04 give them, in the root's present state
export function paneIn(kind: 'popup' | 'panel') {
  const root = document.documentElement
  const theme = themes.find((name) => name === root.getAttribute('data-theme')) ?? 'purple'
  const look = looks.find((name) => name === root.getAttribute('data-look')) ?? 'glass'
  return {
    ground: computed('background-image', paneGround(kind, theme, root.classList.contains('dark') ? 'dark' : 'light', look)),
    border: ['0px', '0px', '0px', '0px'],
    shadow: castShadows(computed('box-shadow', 'var(--shadow-pop)')),
  }
}

// The ancestors of a popup's positioner that would set up a box clipping it: any with a transform, a filter or a
// perspective, which would also become the box it is placed in
export function positionerAncestorsWith(surface: HTMLElement): string[] {
  const found: string[] = []
  for (let node = surface.parentElement?.parentElement; node; node = node.parentElement) {
    const style = getComputedStyle(node)
    if (style.transform !== 'none' || style.filter !== 'none' || style.perspective !== 'none') found.push(node.tagName)
  }
  return found
}

// The layers of a computed `box-shadow` that cast a shadow: Tailwind writes a shadow utility after empty layers for its
// rings and inset shadows, which the browser computes as transparent layers of no size
export function castShadows(value: string): string[] {
  return value.split(/,(?![^(]*\))/).map((layer) => layer.trim()).filter((layer) => !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(layer))
}

// Whether `surface` is what the pointer meets at the point (`x`, `y`) of the window: the element there is it or inside it
export function inFront(surface: Element, x: number, y: number): boolean {
  const hit = document.elementFromPoint(x, y)
  return hit !== null && surface.contains(hit)
}
