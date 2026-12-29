// switch::REQ-001 and switch::REQ-002, with the shared focus, disabled and motion rules of components::REQ-001 and the
// glass glow of selection-look::REQ-007, on the Switch rendered from the kit's entry
import { Switch, ThemeProvider, type Mode, type Theme } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-switch.stories'
import { colour, computed, still } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { keyboardFocus, shownFocus } from './support/focus'
import { submitted } from './support/form'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

function parts(container: HTMLElement, name = 'Notifications') {
  const control = within(container).getByRole('switch', { name })
  const knob = control.firstElementChild
  const text = within(container).getByText(name)
  if (!(knob instanceof HTMLElement)) throw new Error('the switch has no knob')
  return { control, knob, text }
}

// The shadows the track draws beside those of its look, `--shadow-track` off and `--shadow-mark` on: its ring
function ringOf(track: Element) {
  const own = castShadows(computed('box-shadow', track.hasAttribute('data-checked') ? 'var(--shadow-mark)' : 'var(--shadow-track)'))
  return castShadows(getComputedStyle(track).boxShadow).filter((layer) => layer !== 'none' && !own.includes(layer))
}

test('the label names the switch in both states and stands before it', async () => {
  const { control, text } = parts(mount(<Switch label="Notifications" />))
  expect(control).toHaveAttribute('aria-checked', 'false')
  await userEvent.click(control)
  expect(within(document.body).getByRole('switch', { name: 'Notifications', checked: true })).toBe(control)
  expect(text.getBoundingClientRect().right).toBeLessThan(control.getBoundingClientRect().left)
})

test('defaultChecked sets the first state only, and a switch without it starts off', async () => {
  const requests: boolean[] = []
  const view = (initial: boolean | undefined) => <>
    <Switch label="Notifications" defaultChecked={initial} onCheckedChange={(checked) => requests.push(checked)} />
    <Switch label="Previews" />
  </>
  const container = mount(view(true))
  const { control } = parts(container)
  expect(parts(container, 'Previews').control).toHaveAttribute('aria-checked', 'false')
  expect(control).toHaveAttribute('aria-checked', 'true')
  rerender(view(false))
  expect(control).toHaveAttribute('aria-checked', 'true')
  await userEvent.click(control)
  expect(requests).toEqual([false])
  expect(control).toHaveAttribute('aria-checked', 'false')
})

// The failure mode "the app declines a change": the app keeps passing the same `checked`
test('a controlled switch shows the state the app passes and reports nothing when only the prop changes', async () => {
  const requests: boolean[] = []
  const view = (checked: boolean) => <Switch label="Notifications" checked={checked} onCheckedChange={(next) => requests.push(next)} />
  const { control } = parts(mount(view(false)))
  await userEvent.click(control)
  expect(requests).toEqual([true])
  expect(control).toHaveAttribute('aria-checked', 'false')
  rerender(view(true))
  expect(control).toHaveAttribute('aria-checked', 'true')
  rerender(view(false))
  expect(control).toHaveAttribute('aria-checked', 'false')
  expect(requests).toEqual([true])
})

test.each(['the switch', 'the label', ' ', '{Enter}'])('%s requests the opposite state once, without submitting the form', async (input) => {
  const requests: boolean[][] = []
  let submits = 0
  const view = (checked: boolean) => <form onSubmit={(event) => { event.preventDefault(); submits++ }}>
    <Switch label="Notifications" checked={checked} onCheckedChange={(...args) => requests.push(args)} />
  </form>
  const { control, text } = parts(mount(view(false)))
  const activate = async () => {
    if (input === 'the switch') await userEvent.click(control)
    else if (input === 'the label') await userEvent.click(text)
    else await userEvent.keyboard(input)
  }
  if (input.length === 1 || input.startsWith('{')) {
    await userEvent.tab()
    expect(document.activeElement).toBe(control)
  }
  await activate()
  expect(requests).toEqual([[true]])
  rerender(view(true))
  await activate()
  expect(requests).toEqual([[true], [false]])
  expect(submits).toBe(0)
})

test('a named switch submits "on" while it is on and nothing while it is off', async () => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<Switch label="Notifications" name="alerts" />))
  const { control } = parts(container)
  await save()
  await userEvent.click(control)
  await save()
  await userEvent.click(control)
  await save()
  expect(entries).toEqual([[], [['alerts', 'on']], []])
})

test('a named switch submits nothing while it is disabled, though on', async () => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<Switch label="Notifications" name="alerts" disabled defaultChecked />))
  expect(parts(container).control).toBeChecked()
  await save()
  expect(entries).toEqual([[]])
})

test.each([false, true])('a disabled switch (on: %s) is muted and neither changes nor reports', async (initial) => {
  const requests: boolean[] = []
  const container = mount(<>
    <Switch label="Notifications" disabled defaultChecked={initial} onCheckedChange={(checked) => requests.push(checked)} />
    <button>Next</button>
  </>)
  const { control, text } = parts(container)
  const row = text.parentElement
  if (!row) throw new Error('the label has no row')
  const rest = [getComputedStyle(control).backgroundColor, getComputedStyle(control).boxShadow]
  expect(getComputedStyle(row).opacity).toBe('0.45')
  expect(row.contains(control)).toBe(true)
  for (const target of [control, text]) {
    await userEvent.hover(target, { force: true })
    expect([getComputedStyle(control).backgroundColor, getComputedStyle(control).boxShadow]).toEqual(rest)
  }
  await userEvent.click(control, { force: true })
  await userEvent.click(text, { force: true })
  await userEvent.tab()
  expect(document.activeElement).toBe(within(container).getByRole('button', { name: 'Next' }))
  control.focus()
  await userEvent.keyboard(' {Enter}')
  expect(requests).toEqual([])
  expect(control).toHaveAttribute('aria-checked', String(initial))
})

const { LongLabel } = composeStories(stories, preview)

// The boundary "a label longer than the width given"
test('a long label wraps within the width given and the switch keeps its size', () => {
  const container = mount(<LongLabel />)
  const { control, text } = parts(container, 'Notify me when someone mentions me in a comment on any shared document')
  const row = text.parentElement
  if (!row) throw new Error('the label has no row')
  const lineHeight = parseFloat(getComputedStyle(text).lineHeight)
  expect(row.getBoundingClientRect().width).toBe(160)
  expect(text.getBoundingClientRect().height).toBeGreaterThan(2 * lineHeight)
  expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(row.getBoundingClientRect().right)
  expect([control.getBoundingClientRect().width, control.getBoundingClientRect().height]).toEqual([28, 16])
})

test('track, knob, hover, focus and label follow the active theme in light and dark', async () => {
  const view = (theme: Theme, mode: Mode) => <ThemeProvider theme={theme} mode={mode}>
    <div className="flex flex-col gap-3">
      <button>Before</button>
      <Switch label="Notifications" />
      <Switch label="Previews" defaultChecked />
    </div>
  </ThemeProvider>
  const container = mount(view('purple', 'light'))
  const off = parts(container)
  const on = parts(container, 'Previews')
  for (const theme of ['purple', 'blue', 'amber', 'green'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      rerender(view(theme, mode))
      await userEvent.unhover(off.control)
      for (const { control, knob, text } of [off, on]) {
        const track = control.getBoundingClientRect()
        const ball = knob.getBoundingClientRect()
        const label = text.getBoundingClientRect()
        const style = getComputedStyle(text)
        // switch::REQ-002/AC-01
        expect([track.width, track.height, ball.width, ball.height]).toEqual([28, 16, 12, 12])
        // fully rounded ends: a radius of at least half the height, which the browser draws as a half circle
        for (const [element, height] of [[control, track.height], [knob, ball.height]] as const)
          expect(parseFloat(getComputedStyle(element).borderTopLeftRadius)).toBeGreaterThanOrEqual(height / 2)
        expect(ball.top - track.top).toBe(2)
        // switch::REQ-002/AC-04
        expect([style.fontSize, style.color]).toEqual(['12.5px', colour('--foreground')])
        expect(track.left - label.right).toBe(8)
        expect(Math.abs(track.top + 8 - (label.top + parseFloat(style.lineHeight) / 2))).toBeLessThan(0.5)
        // components::REQ-001/AC-04: with the system asking for reduced motion the state shows at once
        for (const element of [control, knob]) expect(still(element)).toBe(true)
      }
      expect(ringOf(off.control)).toEqual([])
      expect(getComputedStyle(off.control).backgroundColor).toBe(colour('--track'))
      expect(getComputedStyle(off.knob).backgroundColor).toBe(colour('--knob'))
      expect(off.knob.getBoundingClientRect().left - off.control.getBoundingClientRect().left).toBe(2)
      expect(getComputedStyle(on.control).backgroundColor).toBe(colour('--mark'))
      expect(getComputedStyle(on.knob).backgroundColor).toBe(colour('--mark-foreground'))
      expect(on.control.getBoundingClientRect().right - on.knob.getBoundingClientRect().right).toBe(2)
      // switch::REQ-002/AC-03, components::REQ-001/AC-01, selection-look::REQ-007
      within(container).getByRole('button', { name: 'Before' }).focus()
      await userEvent.tab()
      expect(document.activeElement).toBe(off.control)
      expect(keyboardFocus(off.control)).toEqual(shownFocus(colour('--ring'), '2px'))
      await userEvent.tab()
      expect(document.activeElement).toBe(on.control)
      expect(keyboardFocus(on.control)).toEqual(shownFocus(colour('--ring'), '2px'))
      within(container).getByRole('button', { name: 'Before' }).focus()
      // switch::REQ-002/AC-02, on the switch and on its label; the on track does not change
      const ring = castShadows(computed('box-shadow', 'inset 0 0 0 1px var(--mark)'))
      for (const target of [off.control, off.text]) {
        await userEvent.hover(target)
        expect(ringOf(off.control)).toEqual(ring)
        expect(getComputedStyle(off.control).backgroundColor).toBe(colour('--track-hover'))
      }
      await userEvent.hover(on.text)
      expect(ringOf(on.control)).toEqual([])
      expect(getComputedStyle(on.control).backgroundColor).toBe(colour('--mark'))
    }
  }
})

// components::REQ-001/AC-01: pointer focus shows no outline
test('a click on the switch or on its label focuses it without an outline', async () => {
  const container = mount(<>
    <Switch label="Notifications" />
    <Switch label="Previews" defaultChecked />
  </>)
  const off = parts(container)
  const on = parts(container, 'Previews')
  await userEvent.click(off.control)
  expect(document.activeElement).toBe(off.control)
  expect(getComputedStyle(off.control).outlineStyle).toBe('none')
  await userEvent.click(on.text)
  expect(document.activeElement).toBe(on.control)
  expect(getComputedStyle(on.control).outlineStyle).toBe('none')
})
