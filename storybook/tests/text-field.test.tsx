// The TextField under Playwright's pointer and keyboard. The stories are rendered as Storybook renders them, inside the
// toolbar's ThemeProvider; the other tests render a field of their own, as an app would.
// Gap: what a screen reader actually says, and when, needs a live VoiceOver trial; these tests check the field's
// semantics (its name, description, invalid state and polite region), from which a screen reader announces.
import { TextField, type TextFieldProps } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { createRef } from 'react'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-text-field.stories'
import { computed } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { focusGlow, shownGlow } from './support/focus'
import { mount, rerender, unmount } from './support/mount'

const { Empty, WithError } = composeStories(stories, preview)

afterEach(unmount)

function field(canvas: HTMLElement, name = 'Name'): HTMLInputElement {
  return within(canvas).getByRole<HTMLInputElement>('textbox', { name })
}

const focusFrom = {
  keyboard: () => userEvent.tab(),
  pointer: (element: HTMLElement) => userEvent.click(element),
}

// text-field::REQ-003/AC-02 and selection-look::REQ-007: focus from the keyboard and focus from the pointer each turn
// the border `--ring`, with no outline and no shadow but the glow in the glass look
test.each(['keyboard', 'pointer'] as const)('focus from the %s turns the border --ring, with no outline', async (from) => {
  const element = field(mount(<Empty />))
  const ring = computed('color', 'var(--ring)')
  expect(getComputedStyle(element).borderTopColor).not.toBe(ring)
  await focusFrom[from](element)
  expect(document.activeElement).toBe(element)
  const style = getComputedStyle(element)
  expect({ border: style.borderTopColor, outline: style.outlineStyle, shadow: castShadows(style.boxShadow), glow: focusGlow(element) }).toEqual({
    border: ring,
    outline: 'none',
    shadow: [],
    glow: shownGlow,
  })
})

// text-field::REQ-003/AC-03: focused while invalid, the border stays `--error-foreground` and an inset 1px of the same
// colour makes it 2px inside the box, which keeps its size; no `--ring`, no outline
test.each(['keyboard', 'pointer'] as const)('focus from the %s thickens an invalid field\'s error border inside the box', async (from) => {
  const element = field(mount(<WithError />))
  const error = computed('color', 'var(--error-foreground)')
  const before = element.getBoundingClientRect().toJSON() as DOMRect
  expect(getComputedStyle(element).boxShadow).toBe('none')
  await focusFrom[from](element)
  expect(document.activeElement).toBe(element)
  const style = getComputedStyle(element)
  expect({
    border: [style.borderTopWidth, style.borderTopColor],
    shadow: castShadows(style.boxShadow),
    outline: style.outlineStyle,
    box: element.getBoundingClientRect().toJSON() as DOMRect,
    glow: focusGlow(element),
  }).toEqual({
    border: ['1px', error],
    shadow: [computed('box-shadow', 'inset 0 0 0 1px var(--error-foreground)')],
    outline: 'none',
    box: before,
    glow: shownGlow,
  })
})

// text-field::REQ-001/AC-04
test('a click on the label moves the focus into the field', async () => {
  const canvas = mount(<Empty />)
  await userEvent.click(within(canvas).getByText('Name'))
  expect(document.activeElement).toBe(field(canvas))
})

// text-field::REQ-001/AC-05: the label, the box and the message span the width `className` gives the field, and
// without it the width of the field's container (400px here), whatever the label's own length
test.each([
  [undefined, 400],
  ['w-64', 256],
] as const)('with className %s, the label, the box and the message span %ipx', (className, width) => {
  const canvas = mount(
    <div style={{ width: 400 }}>
      <TextField label="Name" className={className} error="Enter a name." />
    </div>,
  )
  const element = field(canvas)
  const label = within(canvas).getByText('Name')
  const message = within(canvas).getByText('Enter a name.')
  expect([label, element, message].map((part) => part.getBoundingClientRect().width)).toEqual([width, width, width])
})

// text-field::REQ-001/AC-03: typing reports each value typed; the field shows the app's value, so an app that keeps
// its value refuses the typing
test('a field holding the app\'s value reports what is typed and shows only what the app passes', async () => {
  const reported: string[] = []
  const changes: string[] = []
  const view = (value: string) => (
    <TextField
      label="Name"
      value={value}
      onValueChange={(next) => reported.push(next)}
      onChange={(event) => changes.push(event.currentTarget.value)}
    />
  )
  const element = field(mount(view('x')))
  await userEvent.type(element, 'ab')
  expect({ reported, changes, shown: element.value }).toEqual({ reported: ['xa', 'xb'], changes: ['xa', 'xb'], shown: 'x' })
  rerender(view('xab'))
  expect(element.value).toBe('xab')
})

// text-field::REQ-001/AC-02 and the boundary of Return in a form: the app's ref reaches the input, so it can focus it
// and select its text; `autoComplete`, `spellCheck`, `name` and an `id` of the app's reach the input, the label still
// naming it; Return reaches the app's key handler and, in a form, submits it
test('the input\'s own props reach the input, and Return submits the form it is in', async () => {
  const ref = createRef<HTMLInputElement>()
  const keys: string[] = []
  let submits = 0
  const canvas = mount(
    <form onSubmit={(event) => { event.preventDefault(); submits++ }}>
      <TextField
        ref={ref}
        id="branch"
        name="branch"
        label="Branch"
        defaultValue="feat/x"
        autoComplete="off"
        spellCheck={false}
        onKeyDown={(event) => keys.push(event.key)}
      />
    </form>,
  )
  const element = field(canvas, 'Branch')
  expect(ref.current).toBe(element)
  ref.current?.focus()
  ref.current?.select()
  expect({
    focused: document.activeElement === element,
    selection: [element.selectionStart, element.selectionEnd],
    attributes: ['id', 'name', 'autocomplete', 'spellcheck'].map((name) => element.getAttribute(name)),
  }).toEqual({ focused: true, selection: [0, 6], attributes: ['branch', 'branch', 'off', 'false'] })
  await userEvent.keyboard('{Enter}')
  expect({ keys, submits }).toEqual({ keys: ['Enter'], submits: 1 })
})

// text-field::REQ-002/AC-01, AC-02 and the boundary of an empty `error`: the message's region is on the page before
// any message, polite and announced whole; each new or changed message is the field's description and changes the
// region, the same message again changes nothing, and an empty message leaves no message, no invalid state and no
// description
test('a message appears, changes and goes in a polite region that is there before it', () => {
  const view = (error?: string) => <TextField label="Name" error={error} />
  const canvas = mount(view())
  const element = field(canvas)
  const region = canvas.querySelector('[aria-live]')
  if (!region) throw new Error('no live region before the first message')
  const observer = new MutationObserver(() => {})
  observer.observe(region, { childList: true, subtree: true, characterData: true })
  // Polite and whole, with no interrupting role or live value anywhere in the field, and relevant to additions and text
  // only (ARIA's default when `aria-relevant` is absent), so a removal is not announced
  const state = () => ({
    region: canvas.querySelector('[aria-live]') === region,
    live: [region.getAttribute('aria-live'), region.getAttribute('aria-atomic')],
    relevant: (region.getAttribute('aria-relevant') ?? 'additions text').split(/\s+/).sort(),
    interrupting: canvas.querySelectorAll('[role="alert"], [role="alertdialog"], [aria-live="assertive"]').length,
    shown: region.textContent,
    invalid: element.getAttribute('aria-invalid'),
    changed: observer.takeRecords().length > 0,
  })
  const quiet = { region: true, live: ['polite', 'true'], relevant: ['additions', 'text'], interrupting: 0 }
  expect(state()).toEqual({ ...quiet, shown: '', invalid: null, changed: false })
  for (const [error, expected] of [
    ['Enter a name.', { shown: 'Enter a name.', invalid: 'true', changed: true }],
    ['Taken.', { shown: 'Taken.', invalid: 'true', changed: true }],
    ['Taken.', { shown: 'Taken.', invalid: 'true', changed: false }],
    ['', { shown: '', invalid: null, changed: true }],
  ] as const) {
    rerender(view(error))
    expect({ error, ...state() }).toEqual({ error, ...quiet, ...expected })
    expect(element).toHaveAccessibleDescription(expected.shown)
  }
  observer.disconnect()
})

// text-field::REQ-003/AC-07 and components::REQ-001/AC-02: a disabled field takes no focus from its label, its box or
// the keyboard, so nothing typed reaches it. The clicks are made wherever the field lies, since it lets the pointer
// through.
test('a disabled field cannot be focused or typed into', async () => {
  const props: TextFieldProps = { label: 'Name', defaultValue: 'agent', disabled: true }
  const canvas = mount(<TextField {...props} />)
  const element = field(canvas)
  await userEvent.click(within(canvas).getByText('Name'), { force: true })
  await userEvent.click(element, { force: true })
  await userEvent.keyboard('x')
  await userEvent.tab()
  await userEvent.keyboard('y')
  expect({ focused: document.activeElement === element, value: element.value }).toEqual({
    focused: false,
    value: 'agent',
  })
})
