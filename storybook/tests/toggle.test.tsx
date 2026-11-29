import { ThemeProvider, Toggle, Tooltip, type Mode, type Theme } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-toggle.stories'
import { computed } from '../stories/support/computed'
import { isOpen, tooltip } from '../stories/support/tooltip'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

test('each formatting command keeps its own pressed state and label across renders', async () => {
  const pair = (initialItalic: boolean) => <>
    <Toggle>Bold</Toggle>
    <Toggle defaultPressed={initialItalic}>Italic</Toggle>
  </>
  const canvas = within(mount(pair(true)))
  const button = (name: string, pressed: boolean) => canvas.getByRole('button', { name, pressed })
  expect(button('Italic', true)).toHaveTextContent('Italic')
  await userEvent.click(button('Bold', false))
  rerender(pair(false))
  expect(button('Bold', true)).toHaveTextContent('Bold')
  await userEvent.click(button('Italic', true))
  expect(button('Italic', false)).toHaveTextContent('Italic')
  expect(button('Bold', true)).toBeVisible()
})

test.each(['click', '{Enter}', ' '])('%s requests one change in either direction without submitting the form', async (input) => {
  const requests: unknown[][] = []
  let submits = 0
  const view = (pressed: boolean) => <form onSubmit={(event) => { event.preventDefault(); submits++ }}>
    <Toggle pressed={pressed} onPressedChange={(...args) => requests.push(args)}>Bold</Toggle>
  </form>
  const canvas = within(mount(view(false)))
  const button = canvas.getByRole('button', { name: 'Bold' })
  await userEvent.tab()
  const activate = () => input === 'click' ? userEvent.click(button) : userEvent.keyboard(input)
  await activate()
  expect(requests).toEqual([[true]])
  expect(button).toHaveAttribute('aria-pressed', 'false')
  expect(getComputedStyle(button).borderTopColor).toBe(computed('color', 'var(--border-strong)'))
  expect(document.activeElement).toBe(button)
  rerender(view(true))
  expect(requests).toEqual([[true]])
  expect(button).toHaveAttribute('aria-pressed', 'true')
  await activate()
  expect(requests).toEqual([[true], [false]])
  expect(button).toHaveAttribute('aria-pressed', 'true')
  expect(getComputedStyle(button).fontWeight).toBe('600')
  expect(document.activeElement).toBe(button)
  rerender(view(false))
  expect(requests).toEqual([[true], [false]])
  expect(submits).toBe(0)
})

test('a tooltip describes a toggle and opens on hover while the command still responds to clicks', async () => {
  const canvas = within(mount(<Tooltip text="Shortcut"><Toggle>Bold</Toggle></Tooltip>))
  const button = canvas.getByRole('button', { name: 'Bold' })
  expect(button).toHaveAccessibleDescription('Shortcut')
  await userEvent.hover(button)
  const popup = await tooltip()
  expect(popup).toBeVisible()
  expect(popup).toHaveTextContent('Shortcut')
  await userEvent.click(button)
  expect(button).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(isOpen).toBe(false)
})

test.each([false, true])('a disabled toggle preserves its pressed state (%s) until enabled', async (initial) => {
  const requests: boolean[] = []
  const view = (disabled: boolean) => <>
    <Toggle disabled={disabled} defaultPressed={initial} onPressedChange={(value) => requests.push(value)}>Bold</Toggle>
    <button>Next</button>
  </>
  const canvas = within(mount(view(true)))
  const button = canvas.getByRole('button', { name: 'Bold', pressed: initial })
  expect(button).toBeDisabled()
  await userEvent.hover(button, { force: true })
  const style = getComputedStyle(button)
  expect(style.opacity).toBe('0.45')
  expect(style.backgroundColor).toBe(computed('color', initial ? 'var(--accent)' : 'var(--background)'))
  expect(style.borderTopColor).toBe(computed('color', initial ? 'var(--primary)' : 'var(--border-strong)'))
  expect(style.fontWeight).toBe(initial ? '600' : '400')
  await userEvent.click(button, { force: true })
  await userEvent.tab()
  expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Next' }))
  await userEvent.keyboard('{Enter} ')
  expect(requests).toEqual([])
  expect(button).toHaveAttribute('aria-pressed', String(initial))
  rerender(view(false))
  await userEvent.click(button)
  expect(requests).toEqual([!initial])
  expect(button).toHaveAttribute('aria-pressed', String(!initial))
})

test('rest, hover, keyboard focus and pressed styling follow the active theme', async () => {
  const view = (theme: Theme, mode: Mode) => <ThemeProvider theme={theme} mode={mode}>
    <div className="flex gap-2"><Toggle>Bold</Toggle><Toggle defaultPressed>Italic</Toggle></div>
  </ThemeProvider>
  const canvas = within(mount(view('purple', 'light')))
  const off = canvas.getByRole('button', { name: 'Bold' })
  const on = canvas.getByRole('button', { name: 'Italic' })
  await userEvent.tab()
  expect(document.activeElement).toBe(off)
  expect(off.getBoundingClientRect().height).toBe(28)
  expect(getComputedStyle(off).fontSize).toBe('12.5px')
  expect(getComputedStyle(off).borderRadius).toBe('7px')
  for (const theme of ['purple', 'blue', 'amber'] as const) {
    for (const mode of ['light', 'dark', 'system'] as const) {
      rerender(view(theme, mode))
      await userEvent.hover(on)
      const rest = getComputedStyle(off)
      const pressed = getComputedStyle(on)
      expect(rest.backgroundColor).toBe(computed('color', 'var(--background)'))
      expect(rest.color).toBe(computed('color', 'var(--foreground)'))
      expect([rest.outlineWidth, rest.outlineStyle, rest.outlineOffset, rest.outlineColor]).toEqual(['2px', 'solid', '2px', computed('color', 'var(--ring)')])
      expect([pressed.backgroundColor, pressed.color, pressed.borderTopColor]).toEqual([
        computed('color', 'var(--accent)'), computed('color', 'var(--accent-foreground)'), computed('color', 'var(--primary)'),
      ])
      await userEvent.hover(off)
      expect(rest.backgroundColor).toBe(computed('color', 'var(--accent)'))
      expect(pressed.backgroundColor).toBe(rest.backgroundColor)
      expect(pressed.color).toBe(computed('color', 'var(--accent-foreground)'))
      expect(rest.borderTopColor).toBe(computed('color', 'var(--border-strong)'))
      expect(pressed.borderTopColor).toBe(computed('color', 'var(--primary)'))
      expect([pressed.borderTopWidth, pressed.borderTopStyle, pressed.fontWeight, rest.fontWeight]).toEqual(['1px', 'solid', '600', '400'])
      expect([rest.transitionDuration, pressed.transitionDuration]).toEqual(['0s', '0s'])
    }
  }
  await userEvent.click(on)
  expect(document.activeElement).toBe(on)
  expect(getComputedStyle(on).outlineStyle).toBe('none')
})

const { Narrow } = composeStories(stories, preview)

test('a narrow toggle clips its label to one line and retains the full accessible name', () => {
  const canvas = within(mount(<Narrow />))
  const name = 'Highlight matching words in the document'
  const button = canvas.getByRole('button', { name })
  const style = getComputedStyle(button)
  expect(button).toHaveTextContent(name)
  expect(button.getBoundingClientRect().width).toBe(112)
  expect(button.scrollWidth).toBeGreaterThan(button.clientWidth)
  expect([style.whiteSpace, style.overflowX, style.textOverflow]).toEqual(['nowrap', 'hidden', 'ellipsis'])
})
