import { Collapsible, ThemeProvider } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-collapsible.stories'
import { computed } from '../stories/support/computed'
import { createPortal } from 'react-dom'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

test('neighbouring disclosures open independently and keep their own panels across renders', async () => {
  function pair(initiallyOpen: boolean) {
    return <>
      <Collapsible label="Summary">First detail</Collapsible>
      <Collapsible label="Notes" defaultOpen={initiallyOpen}>Second detail</Collapsible>
    </>
  }
  const canvas = within(mount(pair(true)))
  const summary = canvas.getByRole('button', { name: 'Summary', expanded: false })
  const notes = canvas.getByRole('button', { name: 'Notes', expanded: true })
  expect(summary.getBoundingClientRect().height).toBeGreaterThanOrEqual(28)
  expect(canvas.queryByText('First detail')).toBeNull()
  await userEvent.tab()
  expect(document.activeElement).toBe(summary)
  await userEvent.tab()
  expect(document.activeElement).toBe(notes)
  await userEvent.tab({ shift: true })
  await userEvent.keyboard('{Enter}')
  rerender(pair(false))
  expect(summary.getAttribute('aria-expanded')).toBe('true')
  expect(notes.getAttribute('aria-expanded')).toBe('true')
  const summaryPanel = document.getElementById(summary.getAttribute('aria-controls') ?? '')
  const notesPanel = document.getElementById(notes.getAttribute('aria-controls') ?? '')
  expect(summaryPanel?.textContent).toBe('First detail')
  expect(notesPanel?.textContent).toBe('Second detail')
})

test.each(['click', '{Enter}', ' '])('%s requests one change in each direction and respects the controlled state', async (input) => {
  const requests: unknown[][] = []
  const view = (open: boolean) => (
    <Collapsible label="Notes" open={open} onOpenChange={(...args) => requests.push(args)}>Contents</Collapsible>
  )
  const canvas = within(mount(view(false)))
  const trigger = canvas.getByRole('button', { name: 'Notes' })
  await userEvent.tab()
  const activate = () => input === 'click' ? userEvent.click(trigger) : userEvent.keyboard(input)
  await activate()
  expect(requests).toEqual([[true]])
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(canvas.queryByText('Contents')).toBeNull()
  expect(document.activeElement).toBe(trigger)
  rerender(view(true))
  expect(canvas.getByText('Contents')).toBeVisible()
  await activate()
  expect(requests).toEqual([[true], [false]])
  expect(document.activeElement).toBe(trigger)
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  rerender(view(false))
  expect(requests).toEqual([[true], [false]])
})

test.each(['inside', 'outside', 'disabled'])('external close removes panel controls and preserves keyboard position (%s)', async (origin) => {
  const view = (open: boolean) => <>
    <Collapsible label="Details" open={open} disabled={origin === 'disabled'}>
      <input aria-label="Draft" />
    </Collapsible>
    <button>Next</button>
  </>
  const canvas = within(mount(view(true)))
  const trigger = canvas.getByRole('button', { name: 'Details' })
  const next = canvas.getByRole('button', { name: 'Next' })
  const field = canvas.getByRole('textbox', { name: 'Draft' })
  if (origin === 'outside') {
    await userEvent.click(next)
  } else {
    if (origin === 'inside') await userEvent.tab()
    await userEvent.tab()
  }
  expect(document.activeElement).toBe(origin === 'outside' ? next : field)
  rerender(view(false))
  expect(field.isConnected).toBe(false)
  expect(canvas.queryByRole('textbox')).toBeNull()
  if (origin === 'inside') {
    expect(document.activeElement).toBe(trigger)
    await userEvent.tab()
    expect(document.activeElement).toBe(next)
  } else if (origin === 'outside') {
    expect(document.activeElement).toBe(next)
  } else {
    expect(document.activeElement).not.toBe(trigger)
  }
})

test.each(['cleared detail', 'shadow root'])('external close restores focus with a %s', async (scenario) => {
  const host = document.body.appendChild(document.createElement('div'))
  const shadow = scenario === 'shadow root' ? host.attachShadow({ mode: 'open' }) : undefined
  const target = (shadow ?? host).appendChild(document.createElement('div'))
  const view = (open: boolean) => createPortal(
    <Collapsible label="Notes" open={open}>
      {(open || shadow) && <input aria-label="Draft" />}
    </Collapsible>, target,
  )
  try {
    mount(view(true))
    const canvas = within(target)
    const trigger = canvas.getByRole('button', { name: 'Notes' })
    const field = canvas.getByRole('textbox', { name: 'Draft' })
    await userEvent.tab()
    await userEvent.tab()
    expect((shadow ?? document).activeElement).toBe(field)
    rerender(view(false))
    expect((shadow ?? document).activeElement).toBe(trigger)
  } finally {
    host.remove()
  }
})

test('replacing loading content in an open disclosure keeps it open', async () => {
  const requests: boolean[] = []
  const view = (text: string) => <Collapsible label="Details" onOpenChange={(open) => requests.push(open)}>{text}</Collapsible>
  const canvas = within(mount(view('Loading details')))
  const trigger = canvas.getByRole('button', { name: 'Details' })
  await userEvent.click(trigger)
  expect(canvas.getByText('Loading details')).toBeVisible()
  rerender(view('Finished'))
  expect(canvas.getByText('Finished')).toBeVisible()
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  expect(requests).toEqual([true])
})

test.each([true, false])('disabling an uncontrolled disclosure preserves its open state (%s)', async (initial) => {
  const requests: boolean[] = []
  const view = (disabled: boolean) => <>
    <Collapsible label="Details" defaultOpen={initial} disabled={disabled} onOpenChange={(open) => requests.push(open)}>Contents</Collapsible>
    <button>Next</button>
  </>
  const canvas = within(mount(view(false)))
  rerender(view(true))
  const trigger = canvas.getByRole('button', { name: 'Details' })
  expect(trigger).toBeDisabled()
  const atRest = getComputedStyle(trigger).backgroundColor
  await userEvent.hover(trigger, { force: true })
  expect(trigger.matches(':hover')).toBe(false)
  expect(getComputedStyle(trigger).backgroundColor).toBe(atRest)
  await userEvent.click(trigger, { force: true })
  await userEvent.tab()
  expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Next' }))
  await userEvent.keyboard('{Enter} ')
  expect(requests).toEqual([])
  expect(trigger.getAttribute('aria-expanded')).toBe(String(initial))
  expect(canvas.queryByText('Contents') !== null).toBe(initial)
  expect(getComputedStyle(trigger).opacity).toBe('0.45')
})

const { Narrow } = composeStories(stories, preview)

test('long labels and unbroken details wrap in the available width below the disclosure button', async () => {
  const container = mount(<Narrow />)
  const canvas = within(container)
  const trigger = canvas.getByRole('button', { name: 'Build details for the production environment' })
  const root = container.querySelector('.w-36')
  const detail = canvas.getByText(/^release_/)
  if (!root?.contains(trigger) || !root.contains(detail)) throw new Error('caller class must wrap both parts')
  const label = canvas.getByText('Build details for the production environment')
  for (const text of [label, detail]) {
    const range = document.createRange()
    range.selectNodeContents(text)
    const lines = Array.from(range.getClientRects())
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) expect(line.right).toBeLessThanOrEqual(root.getBoundingClientRect().right + 1)
  }
  const icon = trigger.querySelector('svg')
  if (!icon) throw new Error('missing chevron')
  expect(icon.getAttribute('aria-hidden')).toBe('true')
  expect([icon.getBoundingClientRect().width, icon.getBoundingClientRect().height]).toEqual([14, 14])
  const stroke = icon.querySelector('path, polyline')
  if (!(stroke instanceof SVGGeometryElement)) throw new Error('missing chevron stroke')
  // Compare the tip to both ends in screen coordinates so the glyph and its rotation both count.
  function chevronPoints(stroke: SVGGeometryElement) {
    const matrix = stroke.getScreenCTM()
    if (!matrix) throw new Error('chevron has no screen coordinates')
    const length = stroke.getTotalLength()
    return [0, length / 2, length].map((offset) => stroke.getPointAtLength(offset).matrixTransform(matrix))
  }
  const [openStart, openTip, openEnd] = chevronPoints(stroke)
  expect(openTip.y).toBeGreaterThan(Math.max(openStart.y, openEnd.y) + 1)
  expect(getComputedStyle(trigger).fontSize).toBe('12.5px')
  expect(getComputedStyle(trigger).textAlign).toBe('left')
  expect(detail.getBoundingClientRect().top).toBeGreaterThanOrEqual(trigger.getBoundingClientRect().bottom)
  await userEvent.click(trigger)
  const [closedStart, closedTip, closedEnd] = chevronPoints(stroke)
  expect(closedTip.x).toBeGreaterThan(Math.max(closedStart.x, closedEnd.x) + 1)
  expect(getComputedStyle(trigger).outlineStyle).toBe('none')
})

test('the keyboard outline and hover fill follow the active theme immediately', async () => {
  const view = (theme: 'purple' | 'blue' | 'amber', mode: 'light' | 'dark' | 'system') => (
    <ThemeProvider theme={theme} mode={mode}>
      <Collapsible label="Details">Contents</Collapsible>
    </ThemeProvider>
  )
  const canvas = within(mount(view('purple', 'light')))
  const trigger = canvas.getByRole('button', { name: 'Details' })
  await userEvent.tab()
  expect(document.activeElement).toBe(trigger)
  await userEvent.hover(trigger)
  for (const theme of ['purple', 'blue', 'amber'] as const) {
    for (const mode of ['light', 'dark', 'system'] as const) {
      rerender(view(theme, mode))
      const style = getComputedStyle(trigger)
      expect([style.outlineWidth, style.outlineStyle, style.outlineOffset]).toEqual(['2px', 'solid', '2px'])
      expect(style.outlineColor).toBe(computed('color', 'var(--ring)'))
      expect(style.backgroundColor).toBe(computed('color', 'var(--accent)'))
      expect(style.color).toBe(computed('color', 'var(--foreground)'))
      expect(style.transitionDuration).toBe('0s')
    }
  }
})
