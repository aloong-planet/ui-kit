import { ThemeProvider, Toggle, Tooltip, type Mode, type Theme } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-toggle.stories'
import { computed, still } from '../stories/support/computed'
import { isOpen, tooltip } from '../stories/support/tooltip'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { choiceIn, boxLook, inEachLook } from '../stories/support/choice'
import { keyboardFocus, shownFocus } from './support/focus'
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
  // Not chosen: at rest or, where the pointer stands on it, under the pointer
  expect(getComputedStyle(button).borderTopColor).toBe(computed('color', button.matches(':hover') ? 'var(--choice-hover-border)' : 'var(--choice-border)'))
  expect(document.activeElement).toBe(button)
  rerender(view(true))
  expect(requests).toEqual([[true]])
  expect(button).toHaveAttribute('aria-pressed', 'true')
  await activate()
  expect(requests).toEqual([[true], [false]])
  expect(button).toHaveAttribute('aria-pressed', 'true')
  expect(getComputedStyle(button).fontWeight).toBe('500')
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
  expect(style.backgroundColor).toBe(computed('color', initial ? 'var(--chosen)' : 'var(--choice)'))
  expect(style.borderTopColor).toBe(computed('color', initial ? 'var(--chosen-border)' : 'var(--choice-border)'))
  expect(style.fontWeight).toBe(initial ? '500' : '400')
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
  expect(getComputedStyle(off).borderRadius).toBe('14px')
  for (const theme of ['purple', 'blue', 'amber', 'green'] as const) {
    for (const mode of ['light', 'dark', 'system'] as const) {
      rerender(view(theme, mode))
      await userEvent.hover(on)
      const rest = getComputedStyle(off)
      const pressed = getComputedStyle(on)
      expect(keyboardFocus(off)).toEqual(shownFocus())
      // selection-look::REQ-003/AC-02 on the unpressed toggle; the pressed one, chosen under the pointer as well
      // (selection-look::REQ-003/AC-01)
      expect(inEachLook(() => [boxLook(off), boxLook(on)])).toEqual(inEachLook(() => [choiceIn('focus'), choiceIn('chosen')]))
      expect([rest.color, pressed.color]).toEqual([computed('color', 'var(--foreground)'), computed('color', 'var(--primary-strong)')])
      await userEvent.hover(off)
      expect(inEachLook(() => [boxLook(off), boxLook(on)])).toEqual(inEachLook(() => [choiceIn('hover', true), choiceIn('chosen')]))
      expect([pressed.fontWeight, rest.fontWeight]).toEqual(['500', '400'])
      expect([still(off), still(on)]).toEqual([true, true])
    }
  }
  await userEvent.click(on)
  expect(document.activeElement).toBe(on)
  expect(getComputedStyle(on).outlineStyle).toBe('none')
  // selection-look::REQ-001/AC-02, selection-look::REQ-002/AC-02 on the unpressed toggle under the pointer, with
  // keyboard focus elsewhere
  await userEvent.hover(off)
  expect(inEachLook(() => boxLook(off))).toEqual(inEachLook(() => choiceIn('hover')))
  // selection-look::REQ-001/AC-01, selection-look::REQ-002/AC-01 on the unpressed toggle, with neither the pointer nor
  // keyboard focus on it
  await userEvent.unhover(off)
  expect(inEachLook(() => boxLook(off))).toEqual(inEachLook(() => choiceIn('rest')))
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
