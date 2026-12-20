// The OtpField under Playwright's pointer and keyboard, rendered from the kit's entry as an app renders it. A paste is
// the browser's paste event carrying the text, as a paste from the clipboard sends it; an autofill is the code set into
// the first slot at once, as the system's one-time code fill does.
// Gap: what a screen reader actually says, and when, needs a live VoiceOver trial; and a touch keyboard showing digits
// needs a phone. These tests check the semantics a screen reader announces from (names, descriptions, invalid state,
// the polite region, the hidden separator) and the slots' `inputmode`, from which a touch keyboard is chosen.
import { OtpField, TextField, ThemeProvider, type Mode, type OtpFieldProps, type Theme } from '@aloong-planet/ui'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import '../.storybook/preview'
import { colour, computed } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { focusFrom, focusGlow, shownGlow } from './support/focus'
import { submitted } from './support/form'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

const digit = (position: number, length: number) => `Digit ${position} of ${length}`
const code = { label: 'Verification code', slotLabel: digit, length: 6 } satisfies OtpFieldProps

const rowOf = (container: HTMLElement) => {
  const row = container.querySelector<HTMLElement>('[role="group"]')
  if (!row) throw new Error('no row of slots')
  return row
}
const slotsOf = (container: HTMLElement) => [...rowOf(container).querySelectorAll('input')]
const shown = (container: HTMLElement) => slotsOf(container).map((slot) => slot.value)
const focusedSlot = (container: HTMLElement) => slotsOf(container).indexOf(document.activeElement as HTMLInputElement)

// The browser's paste event on the focused slot, carrying `text` as the clipboard's plain text
function paste(text: string) {
  const data = new DataTransfer()
  data.setData('text/plain', text)
  document.activeElement?.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
}

// A field that records what it reports through each callback
function recorded(props: Partial<OtpFieldProps> = {}) {
  const changes: string[] = []
  const completions: string[] = []
  const view = (more: Partial<OtpFieldProps> = {}) => (
    <OtpField
      {...code}
      {...(props as object)}
      {...(more as object)}
      onValueChange={(value) => changes.push(value)}
      onComplete={(value) => completions.push(value)}
    />
  )
  return { changes, completions, view }
}

// otp-field::REQ-001/AC-01: the label above the slots names the first, and the app names each other slot
test('the label names the first slot and the app\'s slot labels name the others, and a click on the label focuses the first', async () => {
  const canvas = mount(<OtpField {...code} />)
  const slots = slotsOf(canvas)
  expect(slots.map((slot) => slot.labels?.[0]?.textContent ?? slot.getAttribute('aria-label'))).toEqual([
    'Verification code', 'Digit 2 of 6', 'Digit 3 of 6', 'Digit 4 of 6', 'Digit 5 of 6', 'Digit 6 of 6',
  ])
  expect(within(canvas).getByRole('textbox', { name: 'Verification code' })).toBe(slots[0])
  expect(within(canvas).getByRole('group', { name: 'Verification code' })).toBe(rowOf(canvas))
  const label = within(canvas).getByText('Verification code')
  expect(label.getBoundingClientRect().bottom).toBeLessThanOrEqual(slots[0].getBoundingClientRect().top)
  await userEvent.click(label)
  expect(focusedSlot(canvas)).toBe(0)
})

// otp-field::REQ-001/AC-02: a character a slot does not accept is not entered and leaves the focus; digits by default,
// with a touch keyboard of digits
test.each([
  ['digits', 'a', [], 0, 'numeric'],
  ['letters-and-digits', 'a', ['a'], 1, 'text'],
] as const)('with %s, typing %s reports %j and leaves the focus on slot %i', async (characters, key, reported, focus, mode) => {
  const { changes, view } = recorded({ characters })
  const canvas = mount(view())
  await userEvent.click(slotsOf(canvas)[0])
  await userEvent.keyboard(key)
  expect({ changes, shown: shown(canvas).join(''), focus: focusedSlot(canvas), modes: new Set(slotsOf(canvas).map((slot) => slot.inputMode)) })
    .toEqual({ changes: reported, shown: reported.join(''), focus, modes: new Set([mode]) })
})

test('with digits by default, a letter typed into a filled slot leaves its digit', async () => {
  const { changes, view } = recorded({ defaultValue: '48' })
  const canvas = mount(view())
  await userEvent.click(slotsOf(canvas)[1])
  await userEvent.keyboard('x')
  expect({ changes, shown: shown(canvas).join(''), focus: focusedSlot(canvas) }).toEqual({ changes: [], shown: '48', focus: 1 })
})

// otp-field::REQ-001/AC-03: typing fills a slot and moves on; Backspace empties and moves back; the arrows move
test('typing fills the slots in turn, Backspace empties back, and the arrow keys move between slots', async () => {
  const { changes, view } = recorded()
  const canvas = mount(view())
  await userEvent.click(slotsOf(canvas)[0])
  await userEvent.keyboard('481')
  expect({ shown: shown(canvas), focus: focusedSlot(canvas) }).toEqual({ shown: ['4', '8', '1', '', '', ''], focus: 3 })
  // Backspace in the empty fourth slot empties the third and moves there
  await userEvent.keyboard('{Backspace}')
  expect({ shown: shown(canvas), focus: focusedSlot(canvas) }).toEqual({ shown: ['4', '8', '', '', '', ''], focus: 2 })
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
  expect(focusedSlot(canvas)).toBe(0)
  await userEvent.keyboard('{ArrowRight}')
  expect(focusedSlot(canvas)).toBe(1)
  // Backspace in the filled second slot empties it and moves back
  await userEvent.keyboard('{Backspace}')
  expect({ shown: shown(canvas), focus: focusedSlot(canvas) }).toEqual({ shown: ['4', '', '', '', '', ''], focus: 0 })
  expect(changes).toEqual(['4', '48', '481', '48', '4'])
})

// otp-field::REQ-001/AC-03: the code has no gaps, so a slot past the code takes the next character in the first empty
// slot
test('a click on a slot past the code types into the first empty slot', async () => {
  const { changes, view } = recorded({ defaultValue: '48' })
  const canvas = mount(view())
  await userEvent.click(slotsOf(canvas)[5])
  await userEvent.keyboard('1')
  expect({ changes, shown: shown(canvas) }).toEqual({ changes: ['481'], shown: ['4', '8', '1', '', '', ''] })
})

// otp-field::REQ-001/AC-04: a paste fills from the focused slot with the accepted characters, up to the last slot
test.each([
  ['', 0, '48-1 9x20', '481920'],
  ['48', 2, '1920', '481920'],
  ['', 0, '1234567', '123456'],
  ['481', 1, '7-7', '477'],
] as const)('a code %j, %s pasted into slot %i, gives %s', async (initial, slot, text, expected) => {
  const { changes, view } = recorded({ defaultValue: initial })
  const canvas = mount(view())
  await userEvent.click(slotsOf(canvas)[slot])
  paste(text)
  await expect.poll(() => shown(canvas).join('')).toBe(expected)
  expect(changes).toEqual([expected])
})

// otp-field::REQ-001/AC-05: the app's value is what shows; what is typed is reported
test('a field holding the app\'s code reports what is typed and shows only what the app passes', async () => {
  const { changes, view } = recorded()
  const canvas = mount(view({ value: '4' }))
  await userEvent.click(slotsOf(canvas)[1])
  await userEvent.keyboard('8')
  expect({ changes, shown: shown(canvas).join('') }).toEqual({ changes: ['48'], shown: '4' })
  rerender(view({ value: '48' }))
  expect(shown(canvas).join('')).toBe('48')
})

// otp-field::REQ-001/AC-05 and the boundary of a code completed again
test('the code is reported complete once on reaching its length, and again when a full code is pasted over it', async () => {
  const { changes, completions, view } = recorded({ defaultValue: '4819' })
  const canvas = mount(view())
  expect(shown(canvas).join('')).toBe('4819')
  await userEvent.click(slotsOf(canvas)[4])
  await userEvent.keyboard('20')
  await expect.poll(() => completions).toEqual(['481920'])
  await userEvent.click(slotsOf(canvas)[0])
  await userEvent.keyboard('5')
  await userEvent.click(slotsOf(canvas)[0])
  paste('123456')
  await expect.poll(() => completions).toEqual(['481920', '123456'])
  expect(changes).toEqual(['48192', '481920', '581920', '123456'])
})

// otp-field::REQ-001/AC-06: the first slot offers itself to autofill as a one-time code, and a fill there fills them all
test.each([
  [undefined, 'one-time-code'],
  ['off', 'off'],
] as const)('with autoComplete %s, the first slot\'s autocomplete is %s, and a fill of the first slot fills every slot', async (autoComplete, expected) => {
  const { changes, completions, view } = recorded({ autoComplete })
  const canvas = mount(view())
  const slots = slotsOf(canvas)
  expect(slots.map((slot) => slot.getAttribute('autocomplete'))).toEqual([expected, 'off', 'off', 'off', 'off', 'off'])
  await userEvent.fill(slots[0], '481920')
  await expect.poll(() => shown(canvas).join('')).toBe('481920')
  expect({ changes, completions }).toEqual({ changes: ['481920'], completions: ['481920'] })
})

// otp-field::REQ-001/AC-07: a separator between groups, not announced; sizes that do not add up give one group and a
// console error naming the field
test.each([
  [[3, 3], ['input', 'input', 'input', 'separator', 'input', 'input', 'input'], 0],
  [[2, 2, 2], ['input', 'input', 'separator', 'input', 'input', 'separator', 'input', 'input'], 0],
  [[2, 3], ['input', 'input', 'input', 'input', 'input', 'input'], 1],
  [[0, 6], ['input', 'input', 'input', 'input', 'input', 'input'], 1],
] as const)('groups %j lay out %j with %i console error', (groups, parts, errors) => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const canvas = mount(<OtpField {...code} groups={groups} />)
    const row = rowOf(canvas)
    expect([...row.children].map((part) => (part.tagName === 'INPUT' ? 'input' : part.getAttribute('aria-hidden') === 'true' ? 'separator' : part.tagName))).toEqual(parts)
    const mine = error.mock.calls.filter(([message]) => String(message).includes('"Verification code"'))
    expect(mine.length).toBe(errors)
    if (errors) expect(String(mine[0][0])).toContain('so the slots show as one group')
  } finally {
    error.mockRestore()
  }
})

// otp-field::REQ-001/AC-08 and the boundary of a form submitted with part of a code: the code is submitted under `name`,
// an empty field submits an empty value, and part of a code stops the submission with the focus back in the slots
test('a form submits the code under the field\'s name, an empty value for no code, and nothing while the code is partial', async () => {
  const canvas = mount(<></>)
  const { entries, form, save } = submitted(canvas)
  rerender(form(<OtpField {...code} name="code" />))
  await save()
  await userEvent.click(slotsOf(canvas)[0])
  await userEvent.keyboard('48')
  await save()
  const partial = { entries: entries.length, focused: focusedSlot(canvas) >= 0 }
  await userEvent.click(slotsOf(canvas)[2])
  await userEvent.keyboard('1920')
  await save()
  expect({ partial, entries }).toEqual({ partial: { entries: 1, focused: true }, entries: [[['code', '']], [['code', '481920']]] })
})

// The boundary of a form submitted with part of a code, for a field without `name`: it still stops the submission, and
// a whole code lets the form submit, sending nothing for the field
test('a field without a name stops its form while the code is partial and lets it submit once the code is whole', async () => {
  const canvas = mount(<></>)
  const { entries, form, save } = submitted(canvas)
  rerender(form(<OtpField {...code} />))
  await userEvent.click(slotsOf(canvas)[0])
  await userEvent.keyboard('48')
  await save()
  const partial = { entries: entries.length, focused: focusedSlot(canvas) >= 0 }
  await userEvent.click(slotsOf(canvas)[2])
  await userEvent.keyboard('1920')
  await save()
  expect({ partial, entries }).toEqual({ partial: { entries: 0, focused: true }, entries: [[]] })
})

// otp-field::REQ-001/AC-08 with a form reset (otp-field, Failure modes and boundaries): a field left to itself goes back
// to its `defaultValue`, or to no code, in its slots and in what its form holds, at once, as the browser's own inputs
// do, and stays there when it renders again; a field holding the app's value keeps it; neither reports the reset
test.each([
  ['left to itself, with no code to start from', {}, ''],
  ['left to itself, with a code to start from', { defaultValue: '111111' }, '111111'],
  ['holding the app\'s value', { value: '222222' }, '222222'],
] as const)('a form reset returns a field %s to the code it started from, unreported', async (_, start, code) => {
  const canvas = mount(<></>)
  const { entries, form, save } = submitted(canvas)
  const { changes, completions, view } = recorded({ ...start, name: 'code' })
  const render = () => form(<>{view()}<button type="reset">Reset</button></>)
  rerender(render())
  await userEvent.click(slotsOf(canvas)[0])
  await userEvent.keyboard('4819')
  const reported = { changes: changes.length, completions: completions.length }
  await userEvent.click(within(canvas).getByRole('button', { name: 'Reset' }))
  const reset = { slots: shown(canvas).join(''), sent: [...new FormData(canvas.querySelector('form') ?? undefined)] }
  rerender(render())
  await save()
  expect({ reset, rendered: shown(canvas).join(''), entries, reported: { changes: changes.length, completions: completions.length } })
    .toEqual({ reset: { slots: code, sent: [['code', code]] }, rendered: code, entries: [[['code', code]]], reported })
})

// otp-field, Failure modes and boundaries, "A form reset": a reset the app cancels leaves the field as it is, as it
// leaves the browser's own inputs
test('a form reset the app cancels leaves a field left to itself on the code typed', async () => {
  const canvas = mount(<form onReset={(event) => event.preventDefault()}>
    <OtpField {...code} name="code" defaultValue="111111" />
    <button type="reset">Reset</button>
  </form>)
  await userEvent.click(slotsOf(canvas)[0])
  await userEvent.keyboard('4819')
  const typed = shown(canvas).join('')
  await userEvent.click(within(canvas).getByRole('button', { name: 'Reset' }))
  await new Promise((resolve) => setTimeout(resolve, 50))
  const sent = [...new FormData(canvas.querySelector('form') ?? undefined)]
  expect({ typed, slots: shown(canvas).join(''), sent }).toEqual({ typed: '481911', slots: '481911', sent: [['code', '481911']] })
})

// otp-field::REQ-001/AC-09 and text-field::REQ-002/AC-02: the message in a polite region there before it, every slot
// invalid and described by it; an empty string is no message
test('a message appears under the slots, marks every slot invalid and describes it, and an empty string shows none', () => {
  const view = (error?: string) => <OtpField {...code} error={error} />
  const canvas = mount(view())
  const region = canvas.querySelector('[aria-live]')
  if (!region) throw new Error('no live region before the first message')
  const state = () => ({
    region: canvas.querySelector('[aria-live]') === region,
    live: [region.getAttribute('aria-live'), region.getAttribute('aria-atomic')],
    shown: region.textContent,
    invalid: slotsOf(canvas).map((slot) => slot.getAttribute('aria-invalid')),
  })
  const quiet = { region: true, live: ['polite', 'true'] }
  expect(state()).toEqual({ ...quiet, shown: '', invalid: Array(6).fill(null) })
  for (const [error, expected] of [
    ['This code has expired.', { shown: 'This code has expired.', invalid: Array(6).fill('true') }],
    ['', { shown: '', invalid: Array(6).fill(null) }],
  ] as const) {
    rerender(view(error))
    expect({ error, ...state() }).toEqual({ error, ...quiet, ...expected })
    for (const slot of slotsOf(canvas)) expect(slot).toHaveAccessibleDescription(expected.shown)
  }
  rerender(view('This code has expired.'))
  const row = rowOf(canvas).getBoundingClientRect()
  expect(within(canvas).getByText('This code has expired.').getBoundingClientRect().top).toBeGreaterThanOrEqual(row.bottom)
})

// otp-field::REQ-001/AC-10 and components::REQ-001/AC-02: muted as a whole, and no slot takes the focus or a character
test('a disabled field is muted with its label and message, and no slot can be focused or changed', async () => {
  const { changes, view } = recorded({ defaultValue: '48', disabled: true, error: 'This code has expired.' })
  const canvas = mount(<><button>Before</button>{view()}</>)
  const field = canvas.querySelector('label')?.parentElement as HTMLElement
  expect(getComputedStyle(field).opacity).toBe('0.45')
  expect(field.contains(within(canvas).getByText('This code has expired.'))).toBe(true)
  within(canvas).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  await userEvent.click(slotsOf(canvas)[2], { force: true })
  await userEvent.click(within(canvas).getByText('Verification code'), { force: true })
  await userEvent.keyboard('1')
  expect({ focus: focusedSlot(canvas), shown: shown(canvas).join(''), changes }).toEqual({ focus: -1, shown: '48', changes: [] })
})

// otp-field, Failure modes and boundaries: a value too long or holding characters a slot does not accept
test('an app\'s value too long or with other characters shows its first accepted characters and is not reported', () => {
  const { changes, completions, view } = recorded()
  const canvas = mount(view({ value: '12a34-5678' }))
  expect({ shown: shown(canvas), changes, completions }).toEqual({ shown: ['1', '2', '3', '4', '5', '6'], changes: [], completions: [] })
})

// otp-field, Failure modes and boundaries: the app clears the field after refusing a code
test('an app clearing the field empties the slots and leaves the focus where it was', async () => {
  const { changes, view } = recorded()
  const canvas = mount(view({ value: '481920' }))
  await userEvent.click(slotsOf(canvas)[3])
  const focused = document.activeElement
  rerender(view({ value: '' }))
  expect({ shown: shown(canvas).join(''), same: document.activeElement === focused, focus: focusedSlot(canvas), changes })
    .toEqual({ shown: '', same: true, focus: 3, changes: [] })
})

// otp-field::REQ-002/AC-04: characters show and are reported as typed
test('letters show and are reported as typed', async () => {
  const { changes, view } = recorded({ characters: 'letters-and-digits' })
  const canvas = mount(view())
  await userEvent.click(slotsOf(canvas)[0])
  await userEvent.keyboard('kQ')
  expect({ changes, shown: shown(canvas).slice(0, 2), transform: getComputedStyle(slotsOf(canvas)[1]).textTransform })
    .toEqual({ changes: ['k', 'kQ'], shown: ['k', 'Q'], transform: 'none' })
})

// The radius of `rounded-md` as the page computes it: `--radius` by 0.8 (theming::REQ-008)
function roundedMd(): string {
  const probe = document.body.appendChild(document.createElement('div'))
  probe.style.borderRadius = 'calc(var(--radius) * 0.8)'
  const radius = getComputedStyle(probe).borderTopLeftRadius
  probe.remove()
  return radius
}

// otp-field::REQ-002/AC-01 and otp-field::REQ-002/AC-03 in each theme, in light and dark: the slots, the separator, the
// label and the message
test('the slots, the separator, the label and the message follow the active theme in light and dark', () => {
  const view = (theme: Theme, mode: Mode, error?: string) => <ThemeProvider theme={theme} mode={mode}>
    <OtpField {...code} groups={[3, 3]} defaultValue="4" error={error} />
  </ThemeProvider>
  const canvas = mount(view('purple', 'light'))
  for (const theme of ['purple', 'blue', 'amber'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      rerender(view(theme, mode))
      const slots = slotsOf(canvas)
      const rects = slots.map((slot) => slot.getBoundingClientRect())
      for (const slot of slots) {
        const style = getComputedStyle(slot)
        const rect = slot.getBoundingClientRect()
        expect({
          theme, mode,
          size: [rect.width, rect.height],
          radius: style.borderTopLeftRadius,
          ground: style.backgroundColor,
          border: [style.borderTopWidth, style.borderTopStyle, style.borderTopColor],
          text: [style.fontSize, style.color, style.textAlign],
        }).toEqual({
          theme, mode,
          size: [28, 28],
          radius: roundedMd(),
          ground: colour('--card'),
          border: ['1px', 'solid', colour('--input')],
          text: ['12.5px', colour('--foreground'), 'center'],
        })
      }
      // 6px between slots within a group; the separator 8 × 1px, 6px from each group, centred on the slots
      const separator = rowOf(canvas).querySelector('[aria-hidden="true"]') as HTMLElement
      const line = separator.getBoundingClientRect()
      expect({
        apart: [1, 2, 4, 5].map((index) => rects[index].left - rects[index - 1].right),
        separator: [line.width, line.height, line.left - rects[2].right, rects[3].left - line.right, line.top + line.height / 2 - (rects[2].top + 14)],
        ground: getComputedStyle(separator).backgroundColor,
      }).toEqual({ apart: [6, 6, 6, 6], separator: [8, 1, 6, 6, 0], ground: colour('--border-strong') })
      // The label and the message as a text field's (text-field::REQ-003/AC-04): 4px above the slots and 4px under
      // The message comes with an invalid look on every slot (otp-field::REQ-002/AC-02), so it is read on its own render
      rerender(view(theme, mode, 'This code has expired.'))
      const label = within(canvas).getByText('Verification code')
      const message = within(canvas).getByText('This code has expired.')
      const labelStyle = getComputedStyle(label)
      const messageStyle = getComputedStyle(message)
      expect({
        label: [labelStyle.fontSize, labelStyle.fontWeight, labelStyle.color, rects[0].top - label.getBoundingClientRect().bottom],
        message: [messageStyle.fontSize, messageStyle.color, message.getBoundingClientRect().top - rects[0].bottom],
      }).toEqual({
        label: ['12.5px', '600', colour('--foreground'), 4],
        message: ['11px', colour('--error-foreground'), 4],
      })
    }
  }
})

// otp-field::REQ-002/AC-03: the label and the message drawn as the text field draws them
test('the label and the message look as a text field\'s', () => {
  const canvas = mount(<>
    <TextField label="Name" error="Enter a name." />
    <OtpField {...code} error="This code has expired." />
  </>)
  const read = (element: Element) => {
    const style = getComputedStyle(element)
    return [style.fontSize, style.fontWeight, style.lineHeight, style.color, style.marginTop, style.marginBottom]
  }
  expect([read(within(canvas).getByText('Verification code')), read(within(canvas).getByText('This code has expired.'))])
    .toEqual([read(within(canvas).getByText('Name')), read(within(canvas).getByText('Enter a name.'))])
})

// otp-field::REQ-002/AC-02 and selection-look::REQ-007, from the keyboard and from the pointer: the text field's focus
test.each(['keyboard', 'pointer'] as const)('focus from the %s turns the slot\'s border --ring, with no outline', async (from) => {
  const canvas = mount(<OtpField {...code} />)
  const slot = slotsOf(canvas)[0]
  const ring = colour('--ring')
  expect(getComputedStyle(slot).borderTopColor).not.toBe(ring)
  await focusFrom[from](slot)
  expect(focusedSlot(canvas)).toBe(0)
  const style = getComputedStyle(slot)
  expect({ border: style.borderTopColor, outline: style.outlineStyle, shadow: castShadows(style.boxShadow), glow: focusGlow(slot) })
    .toEqual({ border: ring, outline: 'none', shadow: [], glow: shownGlow })
})

// otp-field::REQ-002/AC-02 and text-field::REQ-003/AC-03: an invalid slot's error border, thickened inside the box when
// focused
test.each(['keyboard', 'pointer'] as const)('focus from the %s thickens an invalid slot\'s error border inside it', async (from) => {
  const canvas = mount(<OtpField {...code} error="This code has expired." />)
  const slots = slotsOf(canvas)
  const error = colour('--error-foreground')
  for (const slot of slots) expect([getComputedStyle(slot).borderTopColor, getComputedStyle(slot).boxShadow]).toEqual([error, 'none'])
  const before = slots[0].getBoundingClientRect().toJSON() as DOMRect
  await focusFrom[from](slots[0])
  expect(focusedSlot(canvas)).toBe(0)
  const style = getComputedStyle(slots[0])
  expect({
    border: [style.borderTopWidth, style.borderTopColor],
    shadow: castShadows(style.boxShadow),
    outline: style.outlineStyle,
    box: slots[0].getBoundingClientRect().toJSON() as DOMRect,
    glow: focusGlow(slots[0]),
  }).toEqual({
    border: ['1px', error],
    shadow: [computed('box-shadow', 'inset 0 0 0 1px var(--error-foreground)')],
    outline: 'none',
    box: before,
    glow: shownGlow,
  })
})

// components::REQ-001/AC-04: nothing animates
test('no slot or separator animates a change', async () => {
  const canvas = mount(<OtpField {...code} groups={[3, 3]} />)
  await userEvent.click(slotsOf(canvas)[0])
  for (const part of rowOf(canvas).children) {
    const style = getComputedStyle(part)
    expect([style.transitionDuration, style.animationName]).toEqual(['0s', 'none'])
  }
})
