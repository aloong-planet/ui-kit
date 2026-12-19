// The TextArea under Playwright's pointer and keyboard. The stories are rendered as Storybook renders them, inside the
// toolbar's ThemeProvider; the other tests render a text area of their own, as an app would.
// Gap: what a screen reader says needs a live VoiceOver trial; these tests check the text area's name, description,
// invalid state and polite region.
import { TextArea } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { createRef } from 'react'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { commands, userEvent } from 'vitest/browser'

declare module 'vitest/browser' {
  interface BrowserCommands {
    dragResizeHandle(label: string, dx: number, dy: number): Promise<void>
    wheelOver(label: string, dy: number): Promise<void>
  }
}
import preview from '../.storybook/preview'
import * as stories from '../stories/components-text-area.stories'
import { computed } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { focusFrom, focusGlow, shownGlow } from './support/focus'
import { mount, rerender, unmount } from './support/mount'

const { Empty, WithError } = composeStories(stories, preview)

afterEach(unmount)

function area(canvas: HTMLElement, name = 'Summary'): HTMLTextAreaElement {
  return within(canvas).getByRole<HTMLTextAreaElement>('textbox', { name })
}

// text-field::REQ-004/AC-01 with text-field::REQ-001/AC-04, text-field::REQ-002/AC-01 and text-field::REQ-002/AC-02, and
// the boundary of an empty `error`: the label names the text area and a click on it moves the focus in; the message
// describes it, in a polite region that is there before the message
test('the label names the text area and the app\'s message describes it', async () => {
  const view = (error?: string) => <TextArea label="Summary" error={error} />
  const canvas = mount(view())
  const element = area(canvas)
  const region = canvas.querySelector('[aria-live="polite"]')
  await userEvent.click(within(canvas).getByText('Summary'))
  expect({ focused: document.activeElement === element, region: region !== null }).toEqual({ focused: true, region: true })
  for (const [error, invalid, description] of [
    ['Enter a summary.', 'true', 'Enter a summary.'],
    ['', null, ''],
  ] as const) {
    rerender(view(error))
    expect({ error, invalid: element.getAttribute('aria-invalid'), shown: region?.textContent }).toEqual({
      error,
      invalid,
      shown: description,
    })
    expect(element).toHaveAccessibleDescription(description)
  }
})

// text-field::REQ-004/AC-01 with text-field::REQ-001/AC-02 and text-field::REQ-001/AC-03: a textarea's own props reach
// it, `ref` included, and a text area holding the app's value reports what is typed and shows only what the app passes
test('the textarea\'s own props reach it, and a held value changes only when the app passes another', async () => {
  const ref = createRef<HTMLTextAreaElement>()
  const reported: string[] = []
  const changes: string[] = []
  const keys: string[] = []
  const view = (value: string) => (
    <TextArea
      ref={ref}
      id="summary"
      name="summary"
      label="Summary"
      spellCheck={false}
      maxLength={40}
      value={value}
      onChange={(event) => changes.push(event.target.value)}
      onValueChange={(next) => reported.push(next)}
      onKeyDown={(event) => keys.push(event.key)}
    />
  )
  const element = area(mount(view('x')))
  expect({
    ref: ref.current === element,
    attributes: ['id', 'name', 'spellcheck', 'maxlength'].map((name) => element.getAttribute(name)),
  }).toEqual({ ref: true, attributes: ['summary', 'summary', 'false', '40'] })
  // The caret is put after the value, as an app's focus() and a click after the text put it
  element.focus()
  element.setSelectionRange(1, 1)
  await userEvent.keyboard('ab')
  expect({ reported, changes, keys, shown: element.value }).toEqual({
    reported: ['xa', 'xb'],
    changes: ['xa', 'xb'],
    keys: ['a', 'b'],
    shown: 'x',
  })
  rerender(view('xab'))
  expect(element.value).toBe('xab')
})

// text-field::REQ-004/AC-05 and the boundary of Return in a form
test('Return inserts a line break in a form and does not submit it', async () => {
  let submits = 0
  const canvas = mount(
    <form onSubmit={(event) => { event.preventDefault(); submits++ }}>
      <TextArea label="Summary" />
    </form>,
  )
  const element = area(canvas)
  await userEvent.type(element, 'a{Enter}b')
  expect({ value: element.value, submits }).toEqual({ value: 'a\nb', submits: 0 })
})

// text-field::REQ-004/AC-02: lines of 12.5px × 1.5, 6px above and below them, and the 1px border
// (The default of 3 rows, 70.25px, is read by the Empty story)
test.each([
  [1, 32.75],
  [8, 164],
] as const)('with rows %s, the box is %spx tall', (rows, height) => {
  const element = area(mount(<TextArea label="Summary" rows={rows} />))
  expect(element.getBoundingClientRect().height).toBe(height)
})

// text-field::REQ-001/AC-05 on the text area: in a container 400px wide, the label, the box and the message span the
// width `className` gives
test.each([
  [undefined, 400],
  ['w-64', 256],
] as const)('with className %s, the text area spans %ipx', (className, width) => {
  const canvas = mount(
    <div style={{ width: 400 }}>
      <TextArea label="Summary" className={className} error="Enter a summary." />
    </div>,
  )
  const parts = [within(canvas).getByText('Summary'), area(canvas), within(canvas).getByText('Enter a summary.')]
  expect(parts.map((part) => part.getBoundingClientRect().width)).toEqual([width, width, width])
})

// text-field::REQ-004/AC-03: dragged by its corner, the box grows taller but no wider, and dragged far up it stops at
// one line, 32.75px
test('dragging the corner changes the height only, down to one line', async () => {
  const element = area(mount(<TextArea className="w-64" label="Summary" />))
  const size = () => {
    const { width, height } = element.getBoundingClientRect()
    return { width, height }
  }
  const start = size()
  await commands.dragResizeHandle('Summary', 40, 60)
  const taller = size()
  await commands.dragResizeHandle('Summary', 0, -300)
  // The box follows the pointer to within a pixel, the browser rounding where the corner was caught
  const followed = Math.abs(taller.height - start.height - 60) <= 1
  expect({ start, taller: { width: taller.width, followed }, shortest: size() }).toEqual({
    start: { width: 256, height: 70.25 },
    taller: { width: 256, followed: true },
    shortest: { width: 256, height: 32.75 },
  })
})

// text-field::REQ-004/AC-04: a line longer than the box wraps at its width rather than scrolling sideways, and the
// pointer's wheel scrolls the lines that do not fit into view
test('a long line wraps at the box\'s width and scrolls inside it', async () => {
  const element = area(mount(<TextArea className="w-48" label="Summary" defaultValue={'word '.repeat(60)} />))
  expect({ sideways: element.scrollWidth > element.clientWidth, scrolled: element.scrollTop }).toEqual({
    sideways: false,
    scrolled: 0,
  })
  await commands.wheelOver('Summary', 40)
  await expect.poll(() => element.scrollTop).toBeGreaterThan(0)
})

// text-field::REQ-003/AC-02, text-field::REQ-003/AC-03 and selection-look::REQ-007 on the text area, from the keyboard
// and from the pointer: the border shows the focus, an invalid one thickened inside the box, with no outline
test.each([
  ['keyboard', 'valid'],
  ['pointer', 'valid'],
  ['keyboard', 'invalid'],
  ['pointer', 'invalid'],
] as const)('focus from the %s on a %s text area shows on its border, with no outline', async (from, validity) => {
  const element = area(mount(validity === 'valid' ? <Empty /> : <WithError />))
  const before = element.getBoundingClientRect().toJSON() as DOMRect
  await focusFrom[from](element)
  expect(document.activeElement).toBe(element)
  const style = getComputedStyle(element)
  const expected = validity === 'valid'
    ? { border: computed('color', 'var(--ring)'), shadow: [] }
    : {
        border: computed('color', 'var(--error-foreground)'),
        shadow: [computed('box-shadow', 'inset 0 0 0 1px var(--error-foreground)')],
      }
  expect({
    border: style.borderTopColor,
    shadow: castShadows(style.boxShadow),
    outline: style.outlineStyle,
    box: element.getBoundingClientRect().toJSON() as DOMRect,
    glow: focusGlow(element),
  }).toEqual({ ...expected, outline: 'none', box: before, glow: shownGlow })
})

// text-field::REQ-003/AC-07 and components::REQ-001/AC-02 on a disabled text area: nothing typed reaches it. The clicks
// are made wherever it lies, since it lets the pointer through.
test('a disabled text area cannot be focused or typed into', async () => {
  const canvas = mount(<TextArea label="Summary" defaultValue="Draft" disabled />)
  const element = area(canvas)
  await userEvent.click(within(canvas).getByText('Summary'), { force: true })
  await userEvent.click(element, { force: true })
  await userEvent.keyboard('x')
  await userEvent.tab()
  await userEvent.keyboard('y')
  expect({ focused: document.activeElement === element, value: element.value }).toEqual({ focused: false, value: 'Draft' })
})
