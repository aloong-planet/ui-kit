// theming::QR-001. The first tests run every component and chart story as Storybook runs it, inside the toolbar's ThemeProvider
// and with its play function, which leaves the component open, chosen or with keyboard focus where the story shows
// that, at the 1200 by 900 viewport Storybook's own test run gives a story. With the story shown, the root is put into
// each theme, light/dark and look in turn, and every text on the page is measured against the ground behind it; then
// each element whose look changes under the pointer is hovered with Playwright's pointer, which the browser treats as
// the user's, and the texts inside it are measured again in each state. The last test reads the token pairs an app
// draws text with.
// Excluded: the badge's `AppColours` story, which draws an app's own colours (theming.md, Out of Scope); and
// components-storybook, which shows no kit component. Exempt: text in `--primary` on the grounds
// theming::QR-001/AC-04 names, in purple light's lifted look; on any other ground it is measured as every other text is.
// Gap: a measured text carries only the colours drawn, not the tokens they came from, so a ground drawn in the same
// colour as one of those three is exempt with them, though theming::QR-001/AC-04 holds it to the bar.
// Last, keyboard focus is walked from the start of the story with Playwright's Tab key, and the texts inside each
// element it reaches are measured again in each state, which reaches an unchosen item a group gives the focus to when
// its value is none of its options.
// Not driven: a text over a ground that is not one of its ancestors (the ground is worked out from the text's own
// ancestors), such as the scrim and the page behind a drawer's or a dialog's translucent pane; a state a story's play function does not leave and that neither the pointer nor the Tab key reaches,
// such as an item highlighted by the arrow keys in a list the story leaves closed.
import { composeStories } from '@storybook/react-vite'
import { userEvent as storyUserEvent, within } from 'storybook/test'
import { beforeAll, expect, test } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import { computed } from '../stories/support/computed'
import { contrast, hex, over, paint, textContrasts, type RGB, type TextContrast } from './support/contrast'

const root = document.documentElement
const themes = ['purple', 'blue', 'amber', 'green'] as const
const looks = ['glass', 'lifted'] as const
const rootStates = themes.flatMap((theme) => [false, true].flatMap((dark) => looks.map((look) => ({ theme, dark, look }))))

const files = import.meta.glob<Record<string, unknown>>('../stories/{components,charts}-*.stories.tsx', { eager: true })
const storyFiles = Object.entries(files)
  .map(([path, module]) => ({ name: path.replace(/^.*\/(components-)?|\.stories\.tsx$/g, ''), module }))
  .filter(({ name }) => name !== 'storybook')
const excluded = new Set(['badge:AppColours'])
// The skeleton is a placeholder block (components::REQ-012): its stories draw no text, so none is measured there
const drawNoText = new Set(['skeleton'])
// The skeleton and the badge, a label (components::REQ-007), take no keyboard focus, so no stop is reached there
const takeNoFocus = new Set(['skeleton', 'badge'])

type Run = { run: (context?: unknown) => Promise<void> }

beforeAll(async () => {
  await page.viewport(1200, 900)
})

// Ends the transitions and other animations the last change started, so that what is read is what the page settles
// on; an animation that repeats for ever (the skeleton's pulse) is left running
function settle() {
  for (const animation of document.getAnimations()) {
    if (animation.effect?.getComputedTiming().endTime !== Infinity) animation.finish()
  }
}

// theming::QR-001/AC-04: the grounds on which `--primary`, as text, is exempt in purple light's lifted look
const primaryExemptGrounds = ['--background', '--muted', '--accent']

type RootState = (typeof rootStates)[number]

// Whether theming::QR-001/AC-04's exemption holds in a state of the root: in purple light's lifted look only
function exemptionHolds({ theme, dark, look }: RootState): boolean {
  return theme === 'purple' && !dark && look === 'lifted'
}

// Whether `text` is exempt by theming::QR-001/AC-04 in `state`, which the root is in: drawn in `--primary`, unfaded, on
// one of the grounds that requirement names
function exempt(text: TextContrast, state: RootState): boolean {
  if (!exemptionHolds(state)) return false
  return text.colour === hex(drawn('--primary')) && primaryExemptGrounds.some((ground) => text.ground === hex(drawn(ground)))
}

// The texts under the bar in `scope`, in each theme, light/dark and look, as lines naming where each was found
function underTheBar(scope: Element, where: string): string[] {
  const lines: string[] = []
  for (const rootState of rootStates) {
    const { theme, dark, look } = rootState
    root.setAttribute('data-theme', theme)
    root.classList.toggle('dark', dark)
    root.setAttribute('data-look', look)
    settle()
    const state = `${theme} ${dark ? 'dark' : 'light'} ${look}`
    const failing = (text: TextContrast) =>
      !text.disabled && (text.ratio === null || text.ratio < text.required) && !exempt(text, rootState)
    for (const text of textContrasts(scope).filter(failing)) {
      const ratio = text.ratio === null ? 'ground not worked out' : `${text.ratio.toFixed(2)} < ${text.required}`
      lines.push(`${where}, ${state}: "${text.text.slice(0, 30)}" ${ratio} (${text.colour} on ${text.ground})`)
    }
  }
  return lines
}

// Elements whose look changes under the pointer, as the components mark them: a `hover:` style, or a style for the
// item the pointer highlights in a list. A disabled one is left: it does not respond to the pointer.
function pointerTargets(): Element[] {
  return [...document.body.querySelectorAll('[class]')].filter((element) => {
    const classes = element.getAttribute('class') ?? ''
    if (!/(^|\s|:)hover:|data-highlighted:/.test(classes)) return false
    const box = element.getBoundingClientRect()
    return box.width > 0 && box.height > 0 && !element.closest('[disabled], [data-disabled]')
  })
}

// The most Tab presses a story's walk takes before it counts as not ending
const mostTabStops = 100

// Walks keyboard focus from the start of `container`, one Tab press at a time with Playwright's keyboard, which the
// browser treats as the user's, and calls `reached` with each element the focus lands on while it shows its keyboard
// focus. The walk ends when the focus comes back to an element it has reached, as in a dialog that keeps the focus, or
// leaves the page; it returns how many elements it reached, and whether it ended before `mostTabStops` presses.
async function walkTabStops(container: HTMLElement, reached: (element: Element) => void): Promise<{ stops: number; ended: boolean }> {
  container.tabIndex = -1
  container.focus()
  const stops: Element[] = []
  for (let press = 0; press < mostTabStops; press++) {
    await userEvent.keyboard('{Tab}')
    const focused = document.activeElement
    if (!focused || focused === document.body || focused === container || stops.includes(focused)) {
      return { stops: stops.length, ended: true }
    }
    stops.push(focused)
    reached(focused)
  }
  return { stops: stops.length, ended: false }
}

// theming::QR-001/AC-01 and the failure-mode entry on translucent grounds, measured on each text a story draws, at
// rest, with each element that responds to the pointer under it, and with keyboard focus on each element Tab reaches. A
// translucent ground is drawn over what is behind it on the page (`--background` with its light).
test.each(storyFiles)('every text the $name stories draw meets WCAG AA in every theme, mode and look, but where theming::QR-001/AC-04 exempts it', { timeout: 600_000 }, async ({ name, module }) => {
  const stories = composeStories(module as never, preview) as Record<string, Run>
  const lines: string[] = []
  const playErrors: string[] = []
  let measured = 0
  let focusStops = 0
  let previous: HTMLElement | undefined
  for (const [storyName, Story] of Object.entries(stories)) {
    const story = `${name}:${storyName}`
    if (excluded.has(story)) continue
    previous?.remove()
    const container = document.body.appendChild(document.createElement('div'))
    previous = container
    // The story before leaves the pointer over the middle of the page, where this one may draw something
    await commands.movePointerAway()
    try {
      await Story.run({ canvasElement: container, canvas: within(container), userEvent: storyUserEvent })
    } catch (error) {
      playErrors.push(`${story}: ${(error as Error).message}`)
    }
    settle()
    measured += textContrasts(document.body).length
    lines.push(...underTheBar(document.body, `${story} at rest`))
    for (const target of pointerTargets()) {
      try {
        await userEvent.hover(target, { timeout: 1000 })
      } catch {
        // Covered by something above it, as an open dialog covers the page: the pointer cannot reach it
        continue
      }
      const label = `${target.tagName.toLowerCase()} "${(target.textContent ?? '').trim().slice(0, 20)}"`
      lines.push(...underTheBar(target, `${story} with ${label} under the pointer`))
      await userEvent.unhover(target, { timeout: 1000 }).catch(() => undefined)
    }
    const walk = await walkTabStops(container, (stop) => {
      const label = `${stop.tagName.toLowerCase()} "${(stop.textContent ?? '').trim().slice(0, 20)}"`
      lines.push(...underTheBar(stop, `${story} with keyboard focus on ${label}`))
    })
    if (!walk.ended) lines.push(`${story}: the Tab walk did not end within ${mostTabStops} presses`)
    focusStops += walk.stops
  }
  previous?.remove()
  expect({ playErrors, someTextMeasured: measured > 0, someFocusReached: focusStops > 0, underTheBar: lines }).toEqual({
    playErrors: [],
    someTextMeasured: !drawNoText.has(name),
    someFocusReached: !takeNoFocus.has(name),
    underTheBar: [],
  })
})

const surfaces = ['card', 'popover', 'primary', 'accent', 'destructive', 'success', 'warning', 'error', 'note', 'tooltip']
const tokenPairs: [text: string, ground: string][] = [
  ['--foreground', '--background'],
  ...surfaces.map((surface): [string, string] => [`--${surface}-foreground`, `--${surface}`]),
  ['--tooltip-warning', '--tooltip'],
  ...['--muted-foreground', '--primary', '--primary-strong'].flatMap((text) =>
    ['--background', '--card', '--popover', '--muted', '--accent'].map((ground): [string, string] => [text, ground]),
  ),
]

// A token as the page draws it, over `--background` where it is translucent
function drawn(token: string): RGB {
  const [red, green, blue] = paint(computed('color', 'var(--background)'))
  return over(paint(computed('color', `var(${token})`)), [red, green, blue])
}

// theming::QR-001/AC-02, theming::QR-001/AC-03 and theming::QR-001/AC-04
test('the text tokens meet WCAG AA on the grounds an app draws them on, in every theme, mode and look, but where theming::QR-001/AC-04 exempts them', () => {
  const lines: string[] = []
  for (const state of rootStates) {
    const { theme, dark, look } = state
    root.setAttribute('data-theme', theme)
    root.classList.toggle('dark', dark)
    root.setAttribute('data-look', look)
    for (const [text, ground] of tokenPairs) {
      const ratio = contrast(drawn(text), drawn(ground))
      const isExempt = exemptionHolds(state) && text === '--primary' && primaryExemptGrounds.includes(ground)
      if (ratio < 4.5 && !isExempt) lines.push(`${theme} ${dark ? 'dark' : 'light'} ${look}: ${text} on ${ground} ${ratio.toFixed(2)}`)
    }
  }
  expect({ pairs: tokenPairs.length, underTheBar: lines }).toEqual({ pairs: 27, underTheBar: [] })
})
