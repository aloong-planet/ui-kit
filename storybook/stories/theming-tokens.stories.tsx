// theming::REQ-001, theming::REQ-003 and theming::REQ-004 in a consumer of the kit: the general tokens, and the
// utilities Tailwind compiles for them (package::REQ-002/AC-01). `Tokens` is the sheet the owner switches with the
// toolbar; the stories tagged `!dev` are hidden from the sidebar and run only as tests. They write the root element
// with the apply function: what they check is how the stylesheet answers the root contract, whoever wrote the root (the
// ThemeProvider writes it through the same function).
import { applyTheme } from '@aloong-planet/ui/apply-theme'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { computed } from './support/computed'
import { cast } from './support/choice'
import { looks, lookValues, modes, themes, tokenValues } from './theming-token-values'

// Every general token with a colour, then its background, text and border utilities, written out in full so that
// Tailwind finds and compiles them
const colourTokens = [
  '--background bg-background text-background border-background',
  '--foreground bg-foreground text-foreground border-foreground',
  '--card bg-card text-card border-card',
  '--card-foreground bg-card-foreground text-card-foreground border-card-foreground',
  '--popover bg-popover text-popover border-popover',
  '--popover-foreground bg-popover-foreground text-popover-foreground border-popover-foreground',
  '--primary bg-primary text-primary border-primary',
  '--primary-foreground bg-primary-foreground text-primary-foreground border-primary-foreground',
  '--primary-strong bg-primary-strong text-primary-strong border-primary-strong',
  '--muted bg-muted text-muted border-muted',
  '--muted-foreground bg-muted-foreground text-muted-foreground border-muted-foreground',
  '--faint-foreground bg-faint-foreground text-faint-foreground border-faint-foreground',
  '--accent bg-accent text-accent border-accent',
  '--accent-foreground bg-accent-foreground text-accent-foreground border-accent-foreground',
  '--accent-strong bg-accent-strong text-accent-strong border-accent-strong',
  '--destructive bg-destructive text-destructive border-destructive',
  '--destructive-foreground bg-destructive-foreground text-destructive-foreground border-destructive-foreground',
  '--border bg-border text-border border-border',
  '--border-strong bg-border-strong text-border-strong border-border-strong',
  '--border-dashed bg-border-dashed text-border-dashed border-border-dashed',
  '--input bg-input text-input border-input',
  '--ring bg-ring text-ring border-ring',
  '--line bg-line text-line border-line',
  '--mark bg-mark text-mark border-mark',
  '--mark-foreground bg-mark-foreground text-mark-foreground border-mark-foreground',
  '--neutral bg-neutral text-neutral border-neutral',
  '--neutral-foreground bg-neutral-foreground text-neutral-foreground border-neutral-foreground',
  '--success bg-success text-success border-success',
  '--success-foreground bg-success-foreground text-success-foreground border-success-foreground',
  '--success-mark bg-success-mark text-success-mark border-success-mark',
  '--warning bg-warning text-warning border-warning',
  '--warning-foreground bg-warning-foreground text-warning-foreground border-warning-foreground',
  '--error bg-error text-error border-error',
  '--error-foreground bg-error-foreground text-error-foreground border-error-foreground',
  '--error-mark bg-error-mark text-error-mark border-error-mark',
  '--error-border bg-error-border text-error-border border-error-border',
  '--weekend bg-weekend text-weekend border-weekend',
  '--weekend-muted bg-weekend-muted text-weekend-muted border-weekend-muted',
  '--note bg-note text-note border-note',
  '--note-foreground bg-note-foreground text-note-foreground border-note-foreground',
  '--risk bg-risk text-risk border-risk',
  '--risk-foreground bg-risk-foreground text-risk-foreground border-risk-foreground',
  '--tooltip bg-tooltip text-tooltip border-tooltip',
  '--tooltip-foreground bg-tooltip-foreground text-tooltip-foreground border-tooltip-foreground',
  '--tooltip-warning bg-tooltip-warning text-tooltip-warning border-tooltip-warning',
  '--overlay bg-overlay text-overlay border-overlay',
  '--scrollbar-thumb bg-scrollbar-thumb text-scrollbar-thumb border-scrollbar-thumb',
  '--scrollbar-thumb-hover bg-scrollbar-thumb-hover text-scrollbar-thumb-hover border-scrollbar-thumb-hover',
  '--chart-1 bg-chart-1 text-chart-1 border-chart-1',
  '--chart-2 bg-chart-2 text-chart-2 border-chart-2',
  '--chart-3 bg-chart-3 text-chart-3 border-chart-3',
  '--chart-4 bg-chart-4 text-chart-4 border-chart-4',
  '--chart-5 bg-chart-5 text-chart-5 border-chart-5',
  '--control bg-control text-control border-control',
  '--control-border bg-control-border text-control-border border-control-border',
  '--control-hover bg-control-hover text-control-hover border-control-hover',
  '--control-hover-border bg-control-hover-border text-control-hover-border border-control-hover-border',
  '--control-active bg-control-active text-control-active border-control-active',
  '--tonal-primary bg-tonal-primary text-tonal-primary border-tonal-primary',
  '--tonal-primary-border bg-tonal-primary-border text-tonal-primary-border border-tonal-primary-border',
  '--tonal-primary-hover bg-tonal-primary-hover text-tonal-primary-hover border-tonal-primary-hover',
  '--tonal-primary-hover-border bg-tonal-primary-hover-border text-tonal-primary-hover-border border-tonal-primary-hover-border',
  '--tonal-primary-foreground bg-tonal-primary-foreground text-tonal-primary-foreground border-tonal-primary-foreground',
  '--tonal-danger bg-tonal-danger text-tonal-danger border-tonal-danger',
  '--tonal-danger-border bg-tonal-danger-border text-tonal-danger-border border-tonal-danger-border',
  '--tonal-danger-hover bg-tonal-danger-hover text-tonal-danger-hover border-tonal-danger-hover',
  '--tonal-danger-hover-border bg-tonal-danger-hover-border text-tonal-danger-hover-border border-tonal-danger-hover-border',
  '--tonal-danger-foreground bg-tonal-danger-foreground text-tonal-danger-foreground border-tonal-danger-foreground',
  '--ghost-hover bg-ghost-hover text-ghost-hover border-ghost-hover',
  '--item-hover bg-item-hover text-item-hover border-item-hover',
  '--choice bg-choice text-choice border-choice',
  '--choice-border bg-choice-border text-choice-border border-choice-border',
  '--choice-hover bg-choice-hover text-choice-hover border-choice-hover',
  '--choice-hover-border bg-choice-hover-border text-choice-hover-border border-choice-hover-border',
  '--chosen bg-chosen text-chosen border-chosen',
  '--chosen-border bg-chosen-border text-chosen-border border-chosen-border',
  '--segment-chosen bg-segment-chosen text-segment-chosen border-segment-chosen',
  '--segment-hover bg-segment-hover text-segment-hover border-segment-hover',
  '--tab-hover bg-tab-hover text-tab-hover border-tab-hover',
  '--trigger bg-trigger text-trigger border-trigger',
  '--trigger-border bg-trigger-border text-trigger-border border-trigger-border',
  '--trigger-hover bg-trigger-hover text-trigger-hover border-trigger-hover',
  '--trigger-hover-border bg-trigger-hover-border text-trigger-hover-border border-trigger-hover-border',
  '--trigger-open bg-trigger-open text-trigger-open border-trigger-open',
  '--trigger-open-border bg-trigger-open-border text-trigger-open-border border-trigger-open-border',
  '--field bg-field text-field border-field',
  '--field-border bg-field-border text-field-border border-field-border',
  '--field-hover bg-field-hover text-field-hover border-field-hover',
  '--field-hover-border bg-field-hover-border text-field-hover-border border-field-hover-border',
  '--field-invalid-hover bg-field-invalid-hover text-field-invalid-hover border-field-invalid-hover',
  '--mark-empty bg-mark-empty text-mark-empty border-mark-empty',
  '--mark-empty-border bg-mark-empty-border text-mark-empty-border border-mark-empty-border',
  '--track bg-track text-track border-track',
  '--track-hover bg-track-hover text-track-hover border-track-hover',
  '--knob bg-knob text-knob border-knob',
  '--knob-border bg-knob-border text-knob-border border-knob-border',
  '--chip bg-chip text-chip border-chip',
  '--option-selected bg-option-selected text-option-selected border-option-selected',
  '--option-selected-border bg-option-selected-border text-option-selected-border border-option-selected-border',
  '--option-selected-foreground bg-option-selected-foreground text-option-selected-foreground border-option-selected-foreground',
  '--option-selected-hover bg-option-selected-hover text-option-selected-hover border-option-selected-hover',
  '--selected-day-border bg-selected-day-border text-selected-day-border border-selected-day-border',
  '--selected-day-foreground bg-selected-day-foreground text-selected-day-foreground border-selected-day-foreground',
  '--sidebar-current bg-sidebar-current text-sidebar-current border-sidebar-current',
  '--sidebar-current-border bg-sidebar-current-border text-sidebar-current-border border-sidebar-current-border',
  '--sidebar-current-foreground bg-sidebar-current-foreground text-sidebar-current-foreground border-sidebar-current-foreground',
  '--badge bg-badge text-badge border-badge',
  '--badge-outline bg-badge-outline text-badge-outline border-badge-outline',
  '--notice bg-notice text-notice border-notice',
  '--table-head bg-table-head text-table-head border-table-head',
  '--table-divider bg-table-divider text-table-divider border-table-divider',
  '--row-hover bg-row-hover text-row-hover border-row-hover',
  '--sorted bg-sorted text-sorted border-sorted',
].map((entry) => {
  const [token, bg, text, border] = entry.split(' ')
  return { token, bg, text, border }
})

// Every general token with a shadow, then its utility
const shadowTokens = [
  '--shadow-pop shadow-pop',
  '--shadow-card shadow-card',
  '--shadow-control shadow-control',
  '--shadow-tonal-primary shadow-tonal-primary',
  '--shadow-tonal-primary-hover shadow-tonal-primary-hover',
  '--shadow-tonal-danger shadow-tonal-danger',
  '--shadow-tonal-danger-hover shadow-tonal-danger-hover',
  '--shadow-choice shadow-choice',
  '--shadow-chosen shadow-chosen',
  '--shadow-trigger shadow-trigger',
  '--shadow-trigger-open shadow-trigger-open',
  '--shadow-field shadow-field',
  '--shadow-field-focus shadow-field-focus',
  '--shadow-field-invalid shadow-field-invalid',
  '--shadow-mark shadow-mark',
  '--shadow-track shadow-track',
  '--shadow-knob shadow-knob',
  '--shadow-knob-hover shadow-knob-hover',
  '--shadow-chip shadow-chip',
  '--shadow-option-selected shadow-option-selected',
  '--shadow-selected-day shadow-selected-day',
  '--shadow-sidebar-current shadow-sidebar-current',
  '--shadow-tooltip shadow-tooltip',
  '--shadow-focus shadow-focus',
].map((entry) => {
  const [token, shadow] = entry.split(' ')
  return { token, shadow }
})

const meta = {
  title: 'Theming/Tokens',
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

const root = document.documentElement

function propertyOf(token: string): 'color' | 'box-shadow' {
  return token.startsWith('--shadow-') ? 'box-shadow' : 'color'
}

function utility(canvas: HTMLElement, name: string): Element {
  const element = canvas.querySelector(`[data-utility="${name}"]`)
  if (!element) throw new Error(`no element for ${name}`)
  return element
}

// theming::REQ-004/AC-02 and package::REQ-002/AC-01: read in the root's present state. The two stories that use it
// check two states, so a utility fixed to one fails.
function utilityMismatches(canvas: HTMLElement): string[] {
  const state = `${root.getAttribute('data-theme')}${root.classList.contains('dark') ? ' dark' : ''}`
  const mismatches: string[] = []
  for (const { token } of colourTokens) {
    if (getComputedStyle(root).getPropertyValue(token) === '') mismatches.push(`${state}: ${token} is not defined`)
    const expected = computed('color', `var(${token})`)
    for (const [name, property] of [
      ['bg', 'background-color'],
      ['text', 'color'],
      ['border', 'border-top-color'],
    ] as const) {
      const actual = getComputedStyle(utility(canvas, `${token} ${name}`)).getPropertyValue(property)
      if (actual !== expected) mismatches.push(`${state}: ${name}-${token.slice(2)} is ${actual}, not ${expected}`)
    }
  }
  for (const { token } of shadowTokens) {
    const actual = cast(getComputedStyle(utility(canvas, `${token} shadow`)).boxShadow)
    const expected = cast(computed('box-shadow', `var(${token})`))
    if (JSON.stringify(actual) !== JSON.stringify(expected)) mismatches.push(`${state}: ${token.slice(2)} is ${actual.join(', ')}, not ${expected.join(', ')}`)
  }
  return mismatches
}

export const Tokens: Story = {
  render: () => (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-x-6 gap-y-2">
      {colourTokens.map(({ token, bg, text, border }) => (
        <li key={token} className="flex items-center gap-3">
          <span data-utility={`${token} bg`} className={`size-8 shrink-0 rounded-md border border-border ${bg}`} />
          <span data-utility={`${token} text`} className={`w-6 font-semibold ${text}`}>
            Aa
          </span>
          <span data-utility={`${token} border`} className={`h-8 w-10 shrink-0 rounded-md border-2 ${border}`} />
          <code className="text-sm">{token}</code>
        </li>
      ))}
      {shadowTokens.map(({ token, shadow }) => (
        <li key={token} className="flex items-center gap-3">
          <span data-utility={`${token} shadow`} className={`size-8 shrink-0 rounded-md bg-popover ${shadow}`} />
          <code className="text-sm">{token}</code>
        </li>
      ))}
    </ul>
  ),
  // The utilities in the toolbar's state. The sheet is what the owner switches with the toolbar, so checking it leaves
  // the root as the toolbar set it; the other state is checked by `UtilitiesFollowTheRoot`.
  play: async ({ canvasElement, globals }) => {
    await expect([colourTokens.length, shadowTokens.length]).toEqual([113, 24])
    await expect(utilityMismatches(canvasElement)).toEqual([])
    await expect(root.getAttribute('data-theme')).toBe(globals.theme)
  },
}

// The utilities after the root moves to a theme and light/dark the toolbar's default does not show
export const UtilitiesFollowTheRoot: Story = {
  tags: ['!dev'],
  render: Tokens.render,
  play: async ({ canvasElement }) => {
    applyTheme('amber', 'dark')
    await expect(utilityMismatches(canvasElement)).toEqual([])
  },
}

// The states of the root contract (theming::REQ-003): each theme and light/dark in each look, a root without
// `data-theme`, and one without `data-look`; and the values each must give
const states = [
  ...themes.flatMap((theme) =>
    modes.flatMap((mode) =>
      looks.map((look) => ({
        name: `${theme} ${mode} ${look}`,
        values: tokenValues(theme, mode, look),
        looks: lookValues(theme, mode, look),
        write: () => applyTheme(theme, mode, look),
      })),
    ),
  ),
  {
    name: 'no data-theme',
    values: tokenValues('purple', 'light', 'glass'),
    looks: lookValues('purple', 'light', 'glass'),
    write: () => {
      applyTheme('blue', 'light', 'glass')
      root.removeAttribute('data-theme')
    },
  },
  {
    name: 'no data-look',
    values: tokenValues('purple', 'light', 'glass'),
    looks: lookValues('purple', 'light', 'glass'),
    write: () => {
      applyTheme('purple', 'light', 'lifted')
      root.removeAttribute('data-look')
    },
  },
]

// Reads the tokens `valuesOf` gives in each state of the root against their literal values
function valueMismatches(valuesOf: (state: (typeof states)[number]) => Record<string, string>): string[] {
  const mismatches: string[] = []
  for (const state of states) {
    state.write()
    for (const [token, value] of Object.entries(valuesOf(state))) {
      const actual = computed(propertyOf(token), `var(${token})`)
      const expected = computed(propertyOf(token), value)
      if (actual !== expected) mismatches.push(`${state.name}: ${token} is ${actual}, not ${expected}`)
    }
  }
  return mismatches
}

// theming::REQ-001, theming::REQ-003/AC-01 and theming::REQ-003/AC-02: every token but the look tokens
export const ValuesInEveryThemeAndLightDark: Story = {
  tags: ['!dev'],
  render: () => <div />,
  play: async () => {
    await expect(Object.keys(states[0].values)).toHaveLength(54)
    await expect(valueMismatches(({ values }) => values)).toEqual([])
  },
}

// theming::REQ-003/AC-04 and theming::REQ-004/AC-01: every look token
export const LookValuesInEveryThemeLightDarkAndLook: Story = {
  tags: ['!dev'],
  render: () => <div />,
  play: async () => {
    await expect(Object.keys(states[0].looks)).toHaveLength(83)
    await expect(valueMismatches(({ looks }) => looks)).toEqual([])
  },
}

// theming::REQ-004/AC-03: the page's body read in every state of the root
export const PageFollowsTheTheme: Story = {
  tags: ['!dev'],
  render: () => <div />,
  play: async () => {
    const mismatches: string[] = []
    for (const { name, write } of states) {
      write()
      const page = getComputedStyle(document.body)
      const background = computed('color', 'var(--background)')
      const text = computed('color', 'var(--foreground)')
      if (page.backgroundColor !== background) mismatches.push(`${name}: background ${page.backgroundColor}`)
      if (page.color !== text) mismatches.push(`${name}: text ${page.color}`)
    }
    // 16 states, and `green` has the same page ground in both looks
    await expect(new Set(states.map(({ values }) => values['--background'])).size).toBe(14)
    await expect(mismatches).toEqual([])
  },
}

const colourProperty = /^(all|.*color|background|border.*|outline|fill|stroke|box-shadow)$/

// The properties of the element's transitions that animate a colour; CSS repeats the shorter of the two lists to the
// length of the longer
function colourTransitions(element: Element): string[] {
  const style = getComputedStyle(element)
  const properties = style.transitionProperty.split(',').map((value) => value.trim())
  const durations = style.transitionDuration.split(',').map((value) => parseFloat(value))
  const count = Math.max(properties.length, durations.length)
  return Array.from({ length: count }, (_, i) => ({
    property: properties[i % properties.length],
    duration: durations[i % durations.length],
  }))
    .filter(({ property, duration }) => duration > 0 && colourProperty.test(property))
    .map(({ property }) => property)
}

// theming::REQ-003/AC-03: the root, the page's body and everything the sheet draws are read for colour transitions
export const RecoloursWithNoTransition: Story = {
  ...Tokens,
  tags: ['!dev'],
  play: async ({ canvasElement }) => {
    const elements = [root, document.body, ...canvasElement.querySelectorAll('*')]
    await expect(elements.length).toBeGreaterThan(colourTokens.length * 4)
    const transitions = elements.flatMap((element) =>
      colourTransitions(element).map((property) => `${element.tagName.toLowerCase()} ${property}`),
    )
    await expect(transitions).toEqual([])
  },
}

// The `dark:` variant follows the root's `dark` class (theming::REQ-003), not the system's `prefers-color-scheme`: with
// light locked while the system is dark (as the tests run it, vite.config.ts), a `dark:` utility does not apply, and
// with dark locked it does
export const DarkVariantFollowsTheRoot: Story = {
  tags: ['!dev'],
  render: () => <div data-utility="variant" className="size-4 bg-card dark:bg-primary" />,
  play: async ({ canvasElement }) => {
    await expect(window.matchMedia('(prefers-color-scheme: dark)').matches).toBe(true)
    const background = () => getComputedStyle(utility(canvasElement, 'variant')).backgroundColor
    applyTheme('purple', 'light')
    await expect(background()).toBe(computed('color', 'var(--card)'))
    applyTheme('purple', 'dark')
    await expect(background()).toBe(computed('color', 'var(--primary)'))
  },
}
