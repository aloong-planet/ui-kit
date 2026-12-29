// The rules for the document's root element (theming::REQ-003), in one place: the apply function writes them, and the
// ThemeProvider writes through the apply function (theming::REQ-007). Nothing here loads React
// (package::REQ-001/AC-02).

// theming::REQ-001
/** One of the kit's four palettes. */
export type Theme = 'purple' | 'blue' | 'amber' | 'green'

// theming::REQ-002
/** The light/dark preference: `system` follows the system appearance. */
export type Mode = 'system' | 'light' | 'dark'

// theming::REQ-003
/** What the components are made of: `glass` panes over the page's light, or sheets `lifted` off a grey ground. */
export type Look = 'glass' | 'lifted'

const themes: readonly string[] = ['purple', 'blue', 'amber', 'green'] satisfies Theme[]
const modes: readonly string[] = ['system', 'light', 'dark'] satisfies Mode[]
const looks: readonly string[] = ['glass', 'lifted'] satisfies Look[]

/** The media query whose match is the system appearance being dark. */
export const darkSchemeQuery = '(prefers-color-scheme: dark)'

/** The mode in force for `mode`: an unknown value is taken as `system`. */
export function knownMode(mode: Mode): Mode {
  return modes.includes(mode) ? mode : 'system'
}

/**
 * Writes `theme`, the effective light/dark of `mode` and `look` on the root element, resolving `system` against the
 * system appearance at the moment of the call. An unknown theme is taken as `purple`, an unknown mode as `system` and
 * a missing or unknown look as `glass`, so a value read from damaged storage still gives a working page.
 *
 * Called before the document has a root element, as an Electron preload script is, it writes them as soon as the
 * parser creates the root element: the mutation is delivered as a microtask, before the parser runs the page's first
 * script and before anything is painted.
 */
export function applyTheme(theme: Theme, mode: Mode, look?: Look): void {
  const inForce = knownMode(mode)
  const dark = inForce === 'system' ? window.matchMedia(darkSchemeQuery).matches : inForce === 'dark'
  const write = (root: Element) => {
    // theming::REQ-003/AC-03: the components transition the colours the pointer changes, and would fade from the old
    // theme to the new. theme.css turns every transition off while the root has this attribute, and reading a style
    // has the browser take the new theme in before they are back on.
    root.setAttribute('data-theme-switching', '')
    root.setAttribute('data-theme', themes.includes(theme) ? theme : 'purple')
    root.setAttribute('data-look', look !== undefined && looks.includes(look) ? look : 'glass')
    root.classList.toggle('dark', dark)
    void window.getComputedStyle(root).color
    root.removeAttribute('data-theme-switching')
  }
  const root = document.documentElement as Element | null
  if (root) return write(root)
  const observer = new MutationObserver(() => {
    const created = document.documentElement as Element | null
    if (!created) return
    observer.disconnect()
    write(created)
  })
  observer.observe(document, { childList: true })
}
