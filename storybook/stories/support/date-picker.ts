// The parts of an open DatePicker's popup that the date picker's stories and tests read. The popup is rendered in a
// portal, at the end of the page, so it is looked up in the document rather than in the story's canvas; Base UI takes
// it off the page once it has closed.
import { frame, settled } from './frames'

// The open popup: the dialog that holds a grid of days
function openSurface(): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].find((dialog) => dialog.querySelector('[role="grid"]') !== null)
}

// The open popup, once it is laid out and placed. Base UI places it in the frame after it opens, so it is read two
// frames after it first has a size.
export async function calendar(): Promise<HTMLElement> {
  for (let frames = 0; frames < 60; frames++) {
    const surface = openSurface()
    if (surface && surface.getBoundingClientRect().height > 0) {
      await frame()
      await frame()
      await settled(surface)
      return surface
    }
    await frame()
  }
  throw new Error('no open date picker popup')
}

// Whether a popup is open
export function isOpen(): boolean {
  return openSurface() !== undefined
}

// The buttons of the days in the popup's grid, row by row
export function days(surface: HTMLElement): HTMLButtonElement[] {
  return [...surface.querySelectorAll<HTMLButtonElement>('[role="grid"] [role="gridcell"] button')]
}

// The previous- or next-month button, by its accessible name
export function monthButton(surface: HTMLElement, name: string): HTMLButtonElement {
  const element = [...surface.querySelectorAll<HTMLButtonElement>('button')].find((button) => button.getAttribute('aria-label') === name)
  if (!element) throw new Error(`no button ${name}`)
  return element
}

// The grid's accessible name: the month it shows, written in the picker's language
export function shownMonth(surface: HTMLElement): string | null {
  return surface.querySelector('[role="grid"]')?.getAttribute('aria-label') ?? null
}
