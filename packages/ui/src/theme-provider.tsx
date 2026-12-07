// The ThemeProvider (theming::REQ-006, theming::CON-001)
import { useLayoutEffect, type ReactNode } from 'react'
import { applyTheme, darkSchemeQuery, knownMode, type Look, type Mode, type Theme } from './theming'

export interface ThemeProviderProps {
  theme: Theme
  mode: Mode
  /** `lifted` when not given */
  look?: Look
  children?: ReactNode
}

// theming::CON-002
/** Keeps the document's root element on `theme`, `mode` and `look`. A document has at most one. */
export function ThemeProvider({ theme, mode, look, children }: ThemeProviderProps): ReactNode {
  // A layout effect runs before the browser paints, so the first frame after mounting already shows the props
  useLayoutEffect(() => {
    applyTheme(theme, mode, look)
    if (knownMode(mode) !== 'system') return
    const system = window.matchMedia(darkSchemeQuery)
    const follow = () => applyTheme(theme, mode, look)
    system.addEventListener('change', follow)
    return () => system.removeEventListener('change', follow)
  }, [theme, mode, look])
  return children
}
