// theming::REQ-001, REQ-003 and REQ-004 in a consumer of the kit: the general tokens in every theme and light/dark,
// and the utilities Tailwind compiles for them in a consumer that has set the kit up (package::REQ-002/AC-01).
// `Tokens` is the sheet the owner switches with the toolbar; the stories tagged `!dev` are hidden from the sidebar and
// run only as tests. They write the root element with the apply function: what they check is how the stylesheet
// answers the root contract, whoever wrote the root (the ThemeProvider writes it through the same function).
import { applyTheme } from '@aloong-planet/ui/apply-theme'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { computed } from './support/computed'
import { lookValues, tokenValues } from './theming-token-values'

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
  '--accent bg-accent text-accent border-accent',
  '--accent-foreground bg-accent-foreground text-accent-foreground border-accent-foreground',
  '--accent-strong bg-accent-strong text-accent-strong border-accent-strong',
  '--destructive bg-destructive text-destructive border-destructive',
  '--destructive-foreground bg-destructive-foreground text-destructive-foreground border-destructive-foreground',
  '--border bg-border text-border border-border',
  '--border-strong bg-border-strong text-border-strong border-border-strong',
  '--input bg-input text-input border-input',
  '--ring bg-ring text-ring border-ring',
  '--success bg-success text-success border-success',
  '--success-foreground bg-success-foreground text-success-foreground border-success-foreground',
  '--warning bg-warning text-warning border-warning',
  '--warning-foreground bg-warning-foreground text-warning-foreground border-warning-foreground',
  '--error bg-error text-error border-error',
  '--error-foreground bg-error-foreground text-error-foreground border-error-foreground',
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
  '--choice bg-choice text-choice border-choice',
  '--choice-border bg-choice-border text-choice-border border-choice-border',
  '--choice-hover bg-choice-hover text-choice-hover border-choice-hover',
  '--chosen bg-chosen text-chosen border-chosen',
  '--chosen-border bg-chosen-border text-chosen-border border-chosen-border',
  '--trigger bg-trigger text-trigger border-trigger',
  '--trigger-border bg-trigger-border text-trigger-border border-trigger-border',
  '--trigger-hover bg-trigger-hover text-trigger-hover border-trigger-hover',
  '--trigger-hover-border bg-trigger-hover-border text-trigger-hover-border border-trigger-hover-border',
  '--trigger-open bg-trigger-open text-trigger-open border-trigger-open',
  '--trigger-open-border bg-trigger-open-border text-trigger-open-border border-trigger-open-border',
  '--tonal-primary bg-tonal-primary text-tonal-primary border-tonal-primary',
  '--tonal-primary-border bg-tonal-primary-border text-tonal-primary-border border-tonal-primary-border',
  '--tonal-primary-hover bg-tonal-primary-hover text-tonal-primary-hover border-tonal-primary-hover',
  '--tonal-primary-hover-border bg-tonal-primary-hover-border text-tonal-primary-hover-border border-tonal-primary-hover-border',
  '--tonal-danger bg-tonal-danger text-tonal-danger border-tonal-danger',
  '--tonal-danger-border bg-tonal-danger-border text-tonal-danger-border border-tonal-danger-border',
  '--tonal-danger-hover bg-tonal-danger-hover text-tonal-danger-hover border-tonal-danger-hover',
  '--tonal-danger-hover-border bg-tonal-danger-hover-border text-tonal-danger-hover-border border-tonal-danger-hover-border',
].map((entry) => {
  const [token, bg, text, border] = entry.split(' ')
  return { token, bg, text, border }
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

// theming::REQ-004/AC-02 and package::REQ-002/AC-01: each token's background, text and border utilities render the
// token in the root's present state. The two stories that use it check two states, so a utility fixed to one fails.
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
  // Tailwind's shadow utilities put empty ring and inset layers before the shadow itself
  const shadow = getComputedStyle(utility(canvas, '--shadow-pop shadow')).boxShadow
  if (!shadow.endsWith(`, ${computed('box-shadow', 'var(--shadow-pop)')}`))
    mismatches.push(`${state}: shadow-pop is ${shadow}`)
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
      <li className="flex items-center gap-3">
        <span data-utility="--shadow-pop shadow" className="size-8 shrink-0 rounded-md bg-popover shadow-pop" />
        <code className="text-sm">--shadow-pop</code>
      </li>
    </ul>
  ),
  // The utilities in the toolbar's state. The sheet is what the owner switches with the toolbar, so checking it leaves
  // the root as the toolbar set it; the other state is checked by `UtilitiesFollowTheRoot`.
  play: async ({ canvasElement, globals }) => {
    await expect(colourTokens).toHaveLength(55)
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

// The states of the root contract (theming::REQ-003) and the values each must give
const states = [
  { name: 'no data-theme', values: tokenValues['purple-light'], write: () => root.removeAttribute('data-theme') },
  { name: 'purple light', values: tokenValues['purple-light'], write: () => applyTheme('purple', 'light') },
  { name: 'purple dark', values: tokenValues['purple-dark'], write: () => applyTheme('purple', 'dark') },
  { name: 'blue light', values: tokenValues['blue-light'], write: () => applyTheme('blue', 'light') },
  { name: 'blue dark', values: tokenValues['blue-dark'], write: () => applyTheme('blue', 'dark') },
  { name: 'amber light', values: tokenValues['amber-light'], write: () => applyTheme('amber', 'light') },
  { name: 'amber dark', values: tokenValues['amber-dark'], write: () => applyTheme('amber', 'dark') },
]

// theming::REQ-001 and REQ-003/AC-01, AC-02: a root without `data-theme` gets the purple values, and with `dark` every
// token takes the dark value of the theme in force
export const ValuesInEveryThemeAndLightDark: Story = {
  tags: ['!dev'],
  render: () => <div />,
  play: async () => {
    const mismatches: string[] = []
    for (const { name, values, write } of states) {
      applyTheme('purple', 'light')
      write()
      for (const [token, value] of Object.entries(values)) {
        const actual = computed(propertyOf(token), `var(${token})`)
        const expected = computed(propertyOf(token), value)
        if (actual !== expected) mismatches.push(`${name}: ${token} is ${actual}, not ${expected}`)
      }
    }
    await expect(Object.keys(tokenValues['purple-light'])).toHaveLength(37)
    await expect(mismatches).toEqual([])
  },
}

// The states of the root contract with a look, each theme and light/dark in each look, and a root without `data-look`
const lookStates = [
  ...(['purple', 'blue', 'amber'] as const).flatMap((theme) =>
    (['light', 'dark'] as const).flatMap((mode) =>
      (['lifted', 'glass'] as const).map((look) => ({
        name: `${theme} ${mode} ${look}`,
        values: lookValues(tokenValues[`${theme}-${mode}`], look, mode === 'dark'),
        write: () => applyTheme(theme, mode, look),
      })),
    ),
  ),
  {
    name: 'purple light, no data-look',
    values: lookValues(tokenValues['purple-light'], 'lifted', false),
    write: () => {
      applyTheme('purple', 'light', 'glass')
      root.removeAttribute('data-look')
    },
  },
]

// theming::REQ-003/AC-04 and REQ-004/AC-01: every look token takes its value for the look in force, from the general
// tokens of the theme and light/dark in force; a root without `data-look` gets the lifted values
export const LookValuesInEveryThemeLightDarkAndLook: Story = {
  tags: ['!dev'],
  render: () => <div />,
  play: async () => {
    const mismatches: string[] = []
    for (const { name, values, write } of lookStates) {
      write()
      for (const [token, value] of Object.entries(values)) {
        const actual = computed(propertyOf(token), `var(${token})`)
        const expected = computed(propertyOf(token), value)
        if (actual !== expected) mismatches.push(`${name}: ${token} is ${actual}, not ${expected}`)
      }
    }
    await expect(Object.keys(lookStates[0].values)).toHaveLength(27)
    await expect(mismatches).toEqual([])
  },
}

// theming::REQ-004/AC-03: the page itself takes `--background` and `--foreground`, in every state of the root
export const PageFollowsTheTheme: Story = {
  tags: ['!dev'],
  render: () => <div />,
  play: async () => {
    const mismatches: string[] = []
    for (const { name, write } of states) {
      applyTheme('purple', 'light')
      write()
      const page = getComputedStyle(document.body)
      const background = computed('color', 'var(--background)')
      const text = computed('color', 'var(--foreground)')
      if (page.backgroundColor !== background) mismatches.push(`${name}: background ${page.backgroundColor}`)
      if (page.color !== text) mismatches.push(`${name}: text ${page.color}`)
    }
    await expect(new Set(states.map(({ values }) => values['--background'])).size).toBe(6)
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

// theming::REQ-003/AC-03: switching the theme or light/dark recolours the page at once: nothing on it, the page
// itself included, animates a colour
export const RecoloursWithNoTransition: Story = {
  ...Tokens,
  tags: ['!dev'],
  play: async ({ canvasElement }) => {
    const elements = [root, document.body, ...canvasElement.querySelectorAll('*')]
    await expect(elements.length).toBeGreaterThan(36 * 4)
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
