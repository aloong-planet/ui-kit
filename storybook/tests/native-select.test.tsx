// native-select::REQ-001 and native-select::REQ-002 in the browser, with Playwright's pointer and keyboard.
//
// Gap: the list or picker that a click or the system's keys open (native-select::REQ-001/AC-04 and
// native-select::REQ-002/AC-03) is drawn by the system outside the page, where no browser test reaches it; the tests
// choose with the select's own option choice and by typing on the closed field. Checked by hand on the stories.
import { NativeSelect, TextField, ThemeProvider } from '@aloong-planet/ui'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import '../.storybook/preview'
import { countries } from '../stories/components-native-select.stories'
import { colour, computed, radius } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { focusFrom, focusGlow, shownGlow } from './support/focus'
import { submitted } from './support/form'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

type Country = (typeof countries)[number]['options'][number]['value']
const country = { label: 'Country', groups: countries } as const

const fieldOf = (container: HTMLElement) => within(container).getByRole<HTMLSelectElement>('combobox', { name: 'Country' })
const shown = (select: HTMLSelectElement) => select.selectedOptions[0]?.textContent ?? ''

// The field and what it reported, for a field the test holds (`value`) or leaves to itself
type Held = { value?: Country; disabled?: boolean; error?: string }
function recorded({ value: initial, ...props }: Held = {}) {
  const changes: string[] = []
  const report = (value: Country) => { changes.push(value) }
  const view = (value = initial) => value === undefined
    ? <NativeSelect<Country> {...country} {...props} defaultValue="ie" onValueChange={report} />
    : <NativeSelect<Country> {...country} {...props} value={value} onValueChange={report} />
  return { changes, view }
}

// native-select::REQ-001/AC-01: the label is shown above the field and names it; a click on it focuses the field
test('the label names the field and a click on it focuses the field', async () => {
  const canvas = mount(<NativeSelect {...country} defaultValue="ie" />)
  const select = fieldOf(canvas)
  const label = within(canvas).getByText('Country')
  expect(label.getBoundingClientRect().bottom).toBeLessThanOrEqual(select.getBoundingClientRect().top)
  await userEvent.click(label)
  expect(document.activeElement).toBe(select)
})

// native-select::REQ-001/AC-02: groups under their headings, and options without groups; a disabled option is not chosen
test('the options show in their groups under the headings, and a disabled option cannot be chosen', async () => {
  const changes: string[] = []
  const options = [{ value: 'ie', label: 'Ireland' }, { value: 'is', label: 'Iceland', disabled: true }, { value: 'nz', label: 'New Zealand' }] as const
  const grouped = fieldOf(mount(<NativeSelect {...country} defaultValue="ie" />))
  expect([...grouped.querySelectorAll('optgroup')].map((group) => [group.label, [...group.querySelectorAll('option')].map((option) => option.textContent)]))
    .toEqual([
      ['Europe', ['Finland', 'Iceland', 'Ireland', 'Netherlands']],
      ['Asia-Pacific', ['New Zealand', 'Thailand']],
      ['Americas', ['Saint Vincent and the Grenadines']],
    ])
  unmount()
  const flat = fieldOf(mount(<NativeSelect label="Country" options={options} defaultValue="ie" onValueChange={(value) => { changes.push(value) }} />))
  expect({ groups: flat.querySelectorAll('optgroup').length, options: [...flat.options].map((option) => [option.textContent, option.disabled]) })
    .toEqual({ groups: 0, options: [['Ireland', false], ['Iceland', true], ['New Zealand', false]] })
  await userEvent.selectOptions(flat, 'is').catch(() => undefined)
  expect({ changes, shown: shown(flat) }).toEqual({ changes: [], shown: 'Ireland' })
})

// native-select::REQ-001/AC-03: a choice shows and is reported once; with the app's value, only what the app passes shows
test.each([
  ['its own', {}, 'Iceland'],
  ['the app\'s', { value: 'ie' }, 'Ireland'],
] as const)('a field holding %s value reports a choice once and shows %s', async (_, props, expected) => {
  const { changes, view } = recorded(props)
  const select = fieldOf(mount(view()))
  await userEvent.selectOptions(select, 'is')
  expect({ changes, shown: shown(select) }).toEqual({ changes: ['is'], shown: expected })
})

test('a field holding the app\'s value shows the value the app passes next', () => {
  const { view } = recorded({ value: 'ie' })
  const canvas = mount(view())
  rerender(view('nz'))
  expect(shown(fieldOf(canvas))).toBe('New Zealand')
})

// native-select::REQ-001/AC-04: letters typed on the closed field move to the option they begin
test('letters typed on the focused field move to the option they begin, and the change is reported', async () => {
  const { changes, view } = recorded()
  const select = fieldOf(mount(view()))
  await userEvent.tab()
  expect(document.activeElement).toBe(select)
  await userEvent.keyboard('ne')
  expect({ last: changes.at(-1), shown: shown(select) }).toEqual({ last: 'nl', shown: 'Netherlands' })
})

// native-select::REQ-001/AC-05: a form submits the selected value under `name`, the new one after a choice
test('a form submits the selected value under the field\'s name', async () => {
  const canvas = mount(<></>)
  const { entries, form, save } = submitted(canvas)
  rerender(form(<NativeSelect {...country} defaultValue="ie" name="country" />))
  await save()
  await userEvent.selectOptions(fieldOf(canvas), 'nz')
  await save()
  expect(entries).toEqual([[['country', 'ie']], [['country', 'nz']]])
})

// native-select::REQ-001/AC-05 with a form reset, as the browser's select resets: a field left to itself goes back to its
// `defaultValue` and stays there when it renders again; a field holding the app's value keeps showing that value; neither
// reports the reset through `onValueChange`
test.each([
  ['left to itself', undefined, 'Ireland'],
  ['holding the app\'s value', 'th', 'Thailand'],
] as const)('a form reset returns a field %s to the value it started from', async (_, value, label) => {
  const canvas = mount(<></>)
  const { entries, form, save } = submitted(canvas)
  const reports: Country[] = []
  const view = () => form(<>
    <NativeSelect<Country> {...country} {...(value ? { value } : { defaultValue: 'ie' })} name="country" onValueChange={(next) => reports.push(next)} />
    <button type="reset">Reset</button>
  </>)
  rerender(view())
  await userEvent.selectOptions(fieldOf(canvas), 'nz')
  await userEvent.click(within(canvas).getByRole('button', { name: 'Reset' }))
  const reset = shown(fieldOf(canvas))
  rerender(view())
  await save()
  expect({ reset, rendered: shown(fieldOf(canvas)), entries, reports }).toEqual({ reset: label, rendered: label, entries: [[['country', value ?? 'ie']]], reports: ['nz'] })
})

// native-select, Failure modes and boundaries, "A form reset": a reset the app cancels leaves the field as it is, as it
// leaves the browser's own inputs
test('a form reset the app cancels leaves a field left to itself on the option chosen', async () => {
  const entries: [string, FormDataEntryValue][][] = []
  const canvas = mount(<form onReset={(event) => event.preventDefault()} onSubmit={(event) => { event.preventDefault(); entries.push([...new FormData(event.currentTarget)]) }}>
    <NativeSelect<Country> {...country} defaultValue="ie" name="country" />
    <button type="reset">Reset</button>
    <button type="submit">Save</button>
  </form>)
  await userEvent.selectOptions(fieldOf(canvas), 'nz')
  await userEvent.click(within(canvas).getByRole('button', { name: 'Reset' }))
  await new Promise((resolve) => setTimeout(resolve, 50))
  await userEvent.click(within(canvas).getByRole('button', { name: 'Save' }))
  expect({ shown: shown(fieldOf(canvas)), entries }).toEqual({ shown: 'New Zealand', entries: [[['country', 'nz']]] })
})

// native-select::REQ-001/AC-05 with a disabled option as the value: the field shows it, and a form submits nothing for
// it, as the browser's select does
test('a disabled option as the value shows, and a form submits nothing for it', async () => {
  const canvas = mount(<></>)
  const { entries, form, save } = submitted(canvas)
  const options = [{ value: 'fi', label: 'Finland' }, { value: 'is', label: 'Iceland', disabled: true }]
  rerender(form(<NativeSelect label="Country" options={options} defaultValue="is" name="country" />))
  await save()
  expect({ shown: shown(fieldOf(canvas)), entries }).toEqual({ shown: 'Iceland', entries: [[]] })
})

// native-select::REQ-001/AC-04: a click on the chevron lands on the field, which the chevron lets the pointer through to
test('a click on the chevron lands on the field', () => {
  const canvas = mount(<NativeSelect {...country} defaultValue="ie" />)
  const chevron = canvas.querySelector('svg')
  if (!chevron) throw new Error('no chevron')
  const box = chevron.getBoundingClientRect()
  expect(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)).toBe(fieldOf(canvas))
})

// native-select::REQ-001/AC-06 and text-field::REQ-002/AC-02: the message in a polite region there before it, the field
// marked invalid and described by it; an empty string shows nothing
test('a message appears in a polite region that is there before it, and marks and describes the field', () => {
  const view = (error?: string) => <NativeSelect {...country} defaultValue="is" error={error} />
  const canvas = mount(view())
  const select = fieldOf(canvas)
  const region = canvas.querySelector('[aria-live]')
  if (!region) throw new Error('no live region before the first message')
  const state = () => ({
    region: canvas.querySelector('[aria-live]') === region,
    live: [region.getAttribute('aria-live'), region.getAttribute('aria-atomic')],
    shown: region.textContent,
    invalid: select.getAttribute('aria-invalid'),
  })
  expect(state()).toEqual({ region: true, live: ['polite', 'true'], shown: '', invalid: null })
  for (const [error, expected] of [
    ['We do not ship to Iceland yet.', { shown: 'We do not ship to Iceland yet.', invalid: 'true' }],
    ['', { shown: '', invalid: null }],
  ] as const) {
    rerender(view(error))
    expect(state()).toEqual({ region: true, live: ['polite', 'true'], ...expected })
    expect(select).toHaveAccessibleDescription(expected.shown)
  }
})

// native-select::REQ-001/AC-07 and components::REQ-001/AC-02: the whole field muted, and nothing reaches it
test('a disabled field shows muted whole, cannot be focused, and takes no choice', async () => {
  const { changes, view } = recorded({ disabled: true, error: 'We do not ship there yet.' })
  const canvas = mount(view())
  const select = fieldOf(canvas)
  const root = canvas.firstElementChild as HTMLElement
  await userEvent.click(within(canvas).getByText('Country'), { force: true })
  await userEvent.click(select, { force: true })
  await userEvent.tab()
  await userEvent.keyboard('ne')
  expect({ opacity: getComputedStyle(root).opacity, disabled: select.disabled, focused: document.activeElement === select, changes, shown: shown(select) })
    .toEqual({ opacity: '0.45', disabled: true, focused: false, changes: [], shown: 'Ireland' })
})

// native-select::REQ-001/AC-07 and components::REQ-001/AC-02: only the field's own `disabled` mutes it; a disabled option,
// and the value none of the options holds, leave it at full opacity and a click on it focuses it
test.each([
  ['a disabled option', 'fi'],
  ['a value none of the options holds', 'zz'],
] as const)('a field with %s is not muted and takes the pointer', async (_, held) => {
  const options: readonly { value: string; label: string; disabled?: boolean }[] = [
    { value: 'fi', label: 'Finland' },
    { value: 'is', label: 'Iceland', disabled: true },
  ]
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  try {
    const canvas = mount(<NativeSelect label="Country" options={options} defaultValue={held} />)
    const root = canvas.firstElementChild as HTMLElement
    await userEvent.click(fieldOf(canvas))
    expect({ opacity: getComputedStyle(root).opacity, pointer: getComputedStyle(root).pointerEvents, focused: document.activeElement === fieldOf(canvas) })
      .toEqual({ opacity: '1', pointer: 'auto', focused: true })
  } finally {
    warn.mockRestore()
  }
})

// native-select::REQ-001/AC-08: the label, the field and the message span the width the class gives, else the container's
test.each([
  ['w-60', 240],
  [undefined, 320],
] as const)('with className %s the label, the field and the message are %ipx wide', (className, width) => {
  const canvas = mount(<div style={{ width: 320 }}><NativeSelect {...country} defaultValue="is" error="We do not ship to Iceland yet." className={className} /></div>)
  const select = fieldOf(canvas)
  const parts = [canvas.firstElementChild?.firstElementChild, within(canvas).getByText('Country'), select, within(canvas).getByText('We do not ship to Iceland yet.')]
  expect(parts.map((part) => (part as HTMLElement).getBoundingClientRect().width)).toEqual([width, width, width, width])
})

// native-select::REQ-002/AC-01 in each theme, in light and dark: the text field's box, the selected option's label in
// the text field's weight, the chevron 14px in --muted-foreground 9px from the trailing edge, the label stopping 28px
// from that edge and cut with an ellipsis
test('the field is drawn as a text field\'s box with the chevron at its end, in every theme in light and dark', () => {
  const view = (theme: 'purple' | 'blue' | 'amber', mode: 'light' | 'dark') => <ThemeProvider theme={theme} mode={mode}>
    <NativeSelect {...country} defaultValue="vc" className="w-50" />
  </ThemeProvider>
  const canvas = mount(view('purple', 'light'))
  for (const theme of ['purple', 'blue', 'amber'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      rerender(view(theme, mode))
      const select = fieldOf(canvas)
      const chevron = select.parentElement?.querySelector('svg')
      if (!chevron) throw new Error('no chevron')
      const style = getComputedStyle(select)
      const box = select.getBoundingClientRect()
      const icon = chevron.getBoundingClientRect()
      expect({
        theme, mode,
        box: [box.width, box.height, style.borderTopLeftRadius, style.backgroundColor, style.borderTopWidth, style.borderTopStyle, style.borderTopColor],
        text: [style.fontSize, style.fontWeight, style.color, style.appearance, style.textOverflow, style.whiteSpace],
        textEnd: parseFloat(style.paddingRight) + parseFloat(style.borderRightWidth),
        chevron: [icon.width, icon.height, getComputedStyle(chevron).color, box.right - icon.right, Math.round(icon.top + icon.height / 2 - (box.top + box.height / 2))],
      }).toEqual({
        theme, mode,
        box: [200, 28, radius('--radius-md'), colour('--card'), '1px', 'solid', colour('--input')],
        text: ['12.5px', '400', colour('--foreground'), 'none', 'ellipsis', 'nowrap'],
        textEnd: 28,
        chevron: [14, 14, colour('--muted-foreground'), 9, 0],
      })
    }
  }
})

// native-select::REQ-002/AC-01 by text-field::REQ-003/AC-02 and selection-look::REQ-007: focus from the keyboard or the
// pointer turns the border --ring, with no outline, and the glow in the glass look
test.each(['keyboard', 'pointer'] as const)('focus from the %s turns the border --ring, with no outline', async (from) => {
  const select = fieldOf(mount(<NativeSelect {...country} defaultValue="ie" />))
  await focusFrom[from](select)
  await userEvent.keyboard('{Escape}')
  expect(document.activeElement).toBe(select)
  const style = getComputedStyle(select)
  expect({ border: style.borderTopColor, outline: style.outlineStyle, shadow: castShadows(style.boxShadow), glow: focusGlow(select) })
    .toEqual({ border: colour('--ring'), outline: 'none', shadow: [], glow: shownGlow })
})

// native-select::REQ-002/AC-01 by text-field::REQ-003/AC-03: an invalid field's border stays and thickens inside the box
test.each(['keyboard', 'pointer'] as const)('focus from the %s thickens an invalid field\'s error border inside the box', async (from) => {
  const select = fieldOf(mount(<NativeSelect {...country} defaultValue="is" error="We do not ship to Iceland yet." />))
  const before = select.getBoundingClientRect().toJSON() as DOMRect
  await focusFrom[from](select)
  await userEvent.keyboard('{Escape}')
  expect(document.activeElement).toBe(select)
  const style = getComputedStyle(select)
  expect({ border: [style.borderTopWidth, style.borderTopColor], shadow: castShadows(style.boxShadow), box: select.getBoundingClientRect().toJSON() as DOMRect, glow: focusGlow(select) })
    .toEqual({
      border: ['1px', colour('--error-foreground')],
      shadow: [computed('box-shadow', 'inset 0 0 0 1px var(--error-foreground)')],
      box: before,
      glow: shownGlow,
    })
})

// native-select::REQ-002/AC-02: the label and the message drawn as the text field draws them
test('the label and the message look as a text field\'s', () => {
  const canvas = mount(<>
    <TextField label="Name" error="Enter a name." />
    <NativeSelect {...country} defaultValue="is" error="We do not ship to Iceland yet." />
  </>)
  const look = (element: HTMLElement, control: HTMLElement) => {
    const style = getComputedStyle(element)
    const rect = element.getBoundingClientRect()
    const box = control.getBoundingClientRect()
    return [style.fontSize, style.fontWeight, style.lineHeight, style.color, rect.top > box.top ? rect.top - box.bottom : box.top - rect.bottom]
  }
  const input = within(canvas).getByRole('textbox')
  const select = fieldOf(canvas)
  expect({
    label: look(within(canvas).getByText('Country'), select),
    message: look(within(canvas).getByText('We do not ship to Iceland yet.'), select),
  }).toEqual({
    label: look(within(canvas).getByText('Name'), input),
    message: look(within(canvas).getByText('Enter a name.'), input),
  })
})

// components::REQ-001/AC-04: no change of colour or shadow is animated
test('nothing in the field animates a change of colour or shadow', () => {
  const canvas = mount(<NativeSelect {...country} defaultValue="is" error="We do not ship to Iceland yet." />)
  const elements = [...canvas.querySelectorAll<HTMLElement>('*')]
  expect(elements.length).toBeGreaterThan(0)
  expect(elements.filter((element) => getComputedStyle(element).transitionDuration.split(',').some((duration) => parseFloat(duration) > 0))).toEqual([])
})

// The native-select boundary "A value none of the options holds" by components::REQ-016/AC-01, AC-02 and AC-04: the value
// is kept, no option's label shows, development warns once, and a form submits nothing for it
test('a value none of the options holds shows no label, warns once, and is not submitted', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    const canvas = mount(<></>)
    const { entries, form, save } = submitted(canvas)
    const view = (value: Country | 'zz') => form(<NativeSelect<string> {...country} value={value} name="country" />)
    rerender(view('zz'))
    rerender(view('zz'))
    const select = fieldOf(canvas)
    const hidden = [...select.options].filter((option) => option.hidden)
    await save()
    const mine = warn.mock.calls.filter(([message]) => String(message).startsWith('NativeSelect:'))
    expect({ shown: shown(select), value: select.value, hidden: hidden.length, entries, warnings: mine.map(([message]) => String(message)) }).toEqual({
      shown: '',
      value: 'zz',
      hidden: 1,
      entries: [[]],
      warnings: ['NativeSelect: the value "zz" is none of its options, so no option shows as selected.'],
    })
    rerender(view('nz'))
    expect({ shown: shown(select), hidden: [...select.options].filter((option) => option.hidden).length }).toEqual({ shown: 'New Zealand', hidden: 0 })
  } finally {
    warn.mockRestore()
  }
})
