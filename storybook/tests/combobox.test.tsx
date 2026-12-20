// combobox::REQ-001, combobox::REQ-002 and the boundaries of combobox, with the shared focus, disabled and motion rules
// of components::REQ-001 and the glass glow of selection-look::REQ-007, on the Combobox rendered from the kit's entry.
// Gap: what a screen reader actually says needs a live VoiceOver trial; these tests check the semantics it announces
// from (the field's name and description, the highlighted item named by aria-activedescendant, the polite region).
import { Button, Combobox, Drawer, Select, TextField, ThemeProvider, type ComboboxProps, type Mode, type Theme } from '@aloong-planet/ui'
import { useState, type ReactNode } from 'react'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { page as browserPage, userEvent } from 'vitest/browser'
import '../.storybook/preview'
import { countries, people } from '../stories/components-combobox.stories'
import { colour, computed, radius } from '../stories/support/computed'
import { castShadows, inFront } from '../stories/support/floating'
import { optionLabel, popup } from '../stories/support/select'
import { focusFrom, focusGlow, shownGlow } from './support/focus'
import { submitted } from './support/form'
import { trigger } from './support/select'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

const page = () => within(document.body)
const fieldOf = (container: HTMLElement, name = 'Country') => within(container).getByRole<HTMLInputElement>('combobox', { name })
// The labels of the items the open popup shows, in order
const shown = async () => (await page().findAllByRole('option')).map((option) => option.textContent)
const isOpen = () => document.querySelector('[role="listbox"]') !== null
const popupOf = () => {
  const popup = document.querySelector('[role="listbox"]')?.parentElement
  if (!popup) throw new Error('no open popup')
  return popup
}
// The headings of the groups the open popup shows
const headings = () =>
  [...document.querySelectorAll('[role="group"]')].map((group) => document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent)
const boxOf = (field: HTMLElement) => {
  const box = field.parentElement
  if (!box) throw new Error('the field has no box')
  return box
}
// The button around the chevron, which opens the popup; the chips' remove buttons stand before it
const chevronOf = (field: HTMLElement) => {
  const chevron = boxOf(field).querySelector<HTMLElement>('button[aria-haspopup]')
  if (!chevron) throw new Error('no chevron')
  return chevron
}
// The labels of the chips, which Base UI hides from screen readers while the popup is open
const chips = (container: HTMLElement) =>
  within(container).queryAllByRole('button', { name: /^Remove /, hidden: true }).map((button) => button.parentElement?.textContent)
const remove = (label: string) => `Remove ${label}`
const waitClosed = () => expect.poll(isOpen).toBe(false)

function single(props: Partial<ComboboxProps<string>> & { reports?: (string | null)[] } = {}) {
  const { reports, ...rest } = props
  return <Combobox label="Country" emptyText="No country matches." groups={countries}
    onValueChange={(value: string | null) => reports?.push(value)} {...(rest as object)} />
}
function several(props: { reports?: string[][]; defaultValue?: string[]; value?: string[]; name?: string; options?: { value: string; label: string }[] } = {}) {
  const { reports, ...rest } = props
  return <Combobox multiple label="Notify" emptyText="No one matches." removeLabel={remove} options={people}
    onValueChange={(value: string[]) => reports?.push(value)} {...(rest as object)} />
}

// combobox::REQ-001/AC-01
test('the label names the field and stands above it, and the placeholder shows in the empty field', () => {
  const container = mount(single({ placeholder: 'Search countries' }))
  const field = fieldOf(container)
  expect(field).toHaveAttribute('placeholder', 'Search countries')
  expect(field.value).toBe('')
  expect(within(container).getByText('Country').getBoundingClientRect().bottom).toBeLessThanOrEqual(boxOf(field).getBoundingClientRect().top)
})

// combobox::REQ-001/AC-01: the name holds while the popup is open
test('the field keeps its name while the popup is open', async () => {
  const field = fieldOf(mount(single()))
  await userEvent.click(field)
  await shown()
  expect(page().getByRole('combobox', { name: 'Country' })).toBe(field)
})

// combobox::REQ-001/AC-02, combobox::REQ-001/AC-03
test.each([
  ['', ['Finland', 'Iceland', 'Ireland', 'Netherlands', 'Poland', 'New Zealand', 'Thailand', 'Réunion'], ['Europe', 'Asia-Pacific', 'Africa']],
  ['ZEA', ['New Zealand'], ['Asia-Pacific']],
  ['reu', ['Réunion'], ['Africa']],
  ['land', ['Finland', 'Iceland', 'Ireland', 'Netherlands', 'Poland', 'New Zealand', 'Thailand'], ['Europe', 'Asia-Pacific']],
])('typing %j shows the items whose label contains it, ignoring case and accents, in order under their headings', async (typed, items, groups) => {
  const field = fieldOf(mount(single()))
  if (typed) await userEvent.type(field, typed)
  else await userEvent.keyboard('{Tab}{ArrowDown}')
  expect(await shown()).toEqual(items)
  expect(headings()).toEqual(groups)
})

// combobox::REQ-001/AC-02: items without groups
test('options without groups show in one list with no heading', async () => {
  const container = mount(<Combobox label="Country" emptyText="None." options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]} />)
  await userEvent.click(fieldOf(container))
  expect(await shown()).toEqual(['Alpha', 'Beta'])
  expect(headings()).toEqual([undefined])
})

// combobox::REQ-001/AC-03, combobox::Failure modes and boundaries (text that matches nothing, then Enter)
test('typing what no item holds shows the empty text in place of the list, and Enter then chooses nothing', async () => {
  const reports: (string | null)[] = []
  const field = fieldOf(mount(single({ reports })))
  await userEvent.type(field, 'zzq')
  expect(await page().findByText('No country matches.')).toBeVisible()
  expect(page().queryAllByRole('option')).toEqual([])
  await userEvent.keyboard('{Enter}')
  expect(reports).toEqual([])
  expect(page().getByText('No country matches.')).toBeVisible()
})

// combobox::REQ-001/AC-04
test.each([
  ['Down Arrow', async (field: HTMLInputElement) => { field.focus(); await userEvent.keyboard('{ArrowDown}') }],
  ['a click on the field', (field: HTMLInputElement) => userEvent.click(field)],
  ['a click on the chevron', (field: HTMLInputElement) => userEvent.click(chevronOf(field))],
])('%s opens the popup', async (_, open) => {
  const field = fieldOf(mount(single()))
  expect(isOpen()).toBe(false)
  await open(field)
  expect(await shown()).toHaveLength(8)
})

// combobox::REQ-001/AC-04
test('a click on the chevron closes the open popup, and Esc closes it keeping the choice', async () => {
  const reports: (string | null)[] = []
  const field = fieldOf(mount(single({ reports, defaultValue: 'ie' })))
  await userEvent.click(chevronOf(field))
  await shown()
  await userEvent.click(chevronOf(field))
  await waitClosed()
  await userEvent.type(field, 'x')
  await shown().catch(() => undefined)
  await userEvent.keyboard('{Escape}')
  await waitClosed()
  await userEvent.tab()
  expect(field.value).toBe('Ireland')
  expect(reports).toEqual([])
})

// combobox::REQ-001/AC-05, combobox::REQ-001/AC-06
test('the arrow keys move a highlight the field announces, and Enter chooses it, reports once, closes and shows its label', async () => {
  const reports: (string | null)[] = []
  const field = fieldOf(mount(single({ reports })))
  await userEvent.type(field, 'land')
  await shown()
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}')
  expect(document.activeElement).toBe(field)
  const highlighted = document.getElementById(field.getAttribute('aria-activedescendant') ?? '')
  expect(highlighted?.textContent).toBe('Iceland')
  await userEvent.keyboard('{Enter}')
  expect(reports).toEqual(['is'])
  await waitClosed()
  expect(field.value).toBe('Iceland')
})

// combobox::REQ-001/AC-06
test('a click on an item chooses it as Enter does; defaultValue sets the first item only', async () => {
  const reports: (string | null)[] = []
  const container = mount(single({ reports, defaultValue: 'pl' }))
  const field = fieldOf(container)
  expect(field.value).toBe('Poland')
  rerender(single({ reports, defaultValue: 'fi' }))
  expect(field.value).toBe('Poland')
  await userEvent.click(field)
  await userEvent.click(await page().findByRole('option', { name: 'Thailand' }))
  expect(reports).toEqual(['th'])
  await waitClosed()
  expect(field.value).toBe('Thailand')
})

// combobox::REQ-001/AC-06
test('a controlled field shows the item the app passes, reports a choice without making it, and shows nothing for null', async () => {
  const reports: (string | null)[] = []
  const container = mount(single({ reports, value: 'nz' }))
  const field = fieldOf(container)
  expect(field.value).toBe('New Zealand')
  await userEvent.click(field)
  await userEvent.click(await page().findByRole('option', { name: 'Finland' }))
  expect(reports).toEqual(['fi'])
  await waitClosed()
  expect(field.value).toBe('New Zealand')
  rerender(single({ reports, value: null }))
  expect(field.value).toBe('')
  expect(reports).toEqual(['fi'])
})

// combobox::REQ-001/AC-07
test.each([
  ['ie', 'Ireland'],
  [undefined, ''],
])('with %j chosen, leaving the field restores its label and keeps no typed text', async (chosen, label) => {
  const reports: (string | null)[] = []
  const field = fieldOf(mount(single({ reports, defaultValue: chosen })))
  await userEvent.click(field)
  await userEvent.keyboard('{End}xyz')
  await userEvent.tab()
  expect(field.value).toBe(label)
  expect(reports).toEqual([])
})

// combobox::REQ-001/AC-07
test('deleting all the text chooses nothing only once the focus leaves, and reports null then', async () => {
  const reports: (string | null)[] = []
  const field = fieldOf(mount(single({ reports, defaultValue: 'ie' })))
  await userEvent.clear(field)
  expect(reports).toEqual([])
  await userEvent.tab()
  expect(reports).toEqual([null])
  expect(field.value).toBe('')
})

// combobox::REQ-001/AC-08, combobox::REQ-001/AC-10
test('with multiple, choosing adds a chip in the order chosen, clears the text, closes, reports, and a chosen item shows the check', async () => {
  const reports: string[][] = []
  const container = mount(several({ reports }))
  const field = fieldOf(container, 'Notify')
  await userEvent.type(field, 'iv')
  await userEvent.click(await page().findByRole('option', { name: 'Ivan Petrov' }))
  expect(field.value).toBe('')
  await waitClosed()
  await userEvent.type(field, 'ana')
  await userEvent.click(await page().findByRole('option', { name: 'Ana Silva' }))
  expect(reports).toEqual([['ivan'], ['ivan', 'ana']])
  expect(chips(container)).toEqual(['Ivan Petrov', 'Ana Silva'])
  await userEvent.click(field)
  const checked = (await page().findAllByRole('option')).filter((option) => option.getAttribute('aria-selected') === 'true')
  expect(checked.map((option) => option.textContent)).toEqual(['Ana Silva', 'Ivan Petrov'])
  expect(checked.map((option) => option.querySelector('svg') !== null)).toEqual([true, true])
  expect(page().getByRole('option', { name: 'Ben Okafor' }).querySelector('svg')).toBeNull()
  // combobox::REQ-001/AC-08: choosing a chosen item again removes it
  await userEvent.click(page().getByRole('option', { name: 'Ivan Petrov' }))
  expect(reports.at(-1)).toEqual(['ana'])
  expect(chips(container)).toEqual(['Ana Silva'])
})

// combobox::REQ-001/AC-10 for one item
test('the chosen item shows the check in the popup', async () => {
  const field = fieldOf(mount(single({ defaultValue: 'nl' })))
  await userEvent.click(chevronOf(field))
  await shown()
  const withCheck = page().getAllByRole('option').filter((option) => option.querySelector('svg') !== null)
  expect(withCheck.map((option) => option.textContent)).toEqual(['Netherlands'])
})

// combobox::REQ-001/AC-09
test('a chip\'s button is named by removeLabel, removes its item and reports, and Tab passes over it', async () => {
  const reports: string[][] = []
  const container = mount(<>
    <button>Before</button>
    {several({ reports, defaultValue: ['ana', 'ben', 'dan'] })}
  </>)
  await userEvent.click(within(container).getByRole('button', { name: 'Remove Ben Okafor' }))
  expect(reports).toEqual([['ana', 'dan']])
  expect(chips(container)).toEqual(['Ana Silva', 'Dan Brooks'])
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(document.activeElement).toBe(fieldOf(container, 'Notify'))
  await userEvent.tab({ shift: true })
  expect(document.activeElement).toBe(within(container).getByRole('button', { name: 'Before' }))
})

// combobox::REQ-001/AC-09
test('Backspace in the empty field removes the last chip, and with text typed it deletes the text', async () => {
  const reports: string[][] = []
  const container = mount(several({ reports, defaultValue: ['ana', 'ben'] }))
  const field = fieldOf(container, 'Notify')
  await userEvent.type(field, 'd')
  await userEvent.keyboard('{Backspace}')
  expect(reports).toEqual([])
  await userEvent.keyboard('{Backspace}')
  expect(reports).toEqual([['ana']])
  expect(chips(container)).toEqual(['Ana Silva'])
})

// combobox::REQ-001/AC-11
test.each([
  ['nz', ['hannah', 'ana'], [['country', 'nz'], ['notify', 'hannah'], ['notify', 'ana']]],
  [undefined, undefined, []],
])('a named field with %j and %j chosen submits %j', async (one, many, entries) => {
  const form = submitted(document.body)
  mount(form.form(<>
    <Combobox label="Country" emptyText="None." groups={countries} name="country" defaultValue={one} />
    <Combobox multiple label="Notify" emptyText="None." removeLabel={remove} options={people} name="notify" defaultValue={many} />
  </>))
  await form.save()
  expect(form.entries).toEqual([entries])
})

// combobox::REQ-001/AC-11 with a form reset (combobox, Failure modes and boundaries): a field left to itself goes back to
// its `defaultValue`, or to nothing chosen without one, in what it shows and in what its form holds, at once, as the browser's own inputs do, and stays
// there when it renders again; the reset is not reported
test.for([
  {
    kind: 'with one item', field: 'Country', pick: 'Ireland', shown: 'Finland',
    view: (reports: unknown[]) => single({ name: 'country', defaultValue: 'fi', reports: reports as (string | null)[] }),
    shownOf: (container: HTMLElement): unknown => fieldOf(container).value,
    before: [['country', 'ie']], after: [['country', 'fi']], reported: 'ie',
  },
  {
    kind: 'with several', field: 'Notify', pick: 'Ben Okafor', shown: ['Ana Silva'],
    view: (reports: unknown[]) => several({ name: 'notify', defaultValue: ['ana'], reports: reports as string[][] }),
    shownOf: (container: HTMLElement): unknown => chips(container),
    before: [['notify', 'ana'], ['notify', 'ben']], after: [['notify', 'ana']], reported: ['ana', 'ben'],
  },
  {
    kind: 'with one item and no start', field: 'Country', pick: 'Ireland', shown: '',
    view: (reports: unknown[]) => single({ name: 'country', reports: reports as (string | null)[] }),
    shownOf: (container: HTMLElement): unknown => fieldOf(container).value,
    before: [['country', 'ie']], after: [], reported: 'ie',
  },
  {
    kind: 'with several and no start', field: 'Notify', pick: 'Ben Okafor', shown: [],
    view: (reports: unknown[]) => several({ name: 'notify', reports: reports as string[][] }),
    shownOf: (container: HTMLElement): unknown => chips(container),
    before: [['notify', 'ben']], after: [], reported: ['ben'],
  },
])('a form reset takes a field $kind left to itself back to where it started, at once and unreported', async (row) => {
  const reports: unknown[] = []
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  const view = () => form(<>{row.view(reports)}<button type="reset">Reset</button></>)
  rerender(view())
  await userEvent.click(fieldOf(container, row.field))
  await userEvent.click(page().getByRole('option', { name: row.pick }))
  await waitClosed()
  await save()
  await userEvent.click(within(container).getByRole('button', { name: 'Reset' }))
  const reset = {
    field: within(container).queryByRole('combobox', { name: row.field }) !== null,
    shown: row.shownOf(container),
    sent: [...new FormData(container.querySelector('form') ?? undefined)],
  }
  rerender(view())
  await save()
  expect({ reset, rendered: row.shownOf(container), entries, reports })
    .toEqual({ reset: { field: true, shown: row.shown, sent: row.after }, rendered: row.shown, entries: [row.before, row.after], reports: [row.reported] })
})

// combobox, Failure modes and boundaries, "A form reset": a reset the app cancels leaves the field as it is, as it
// leaves the browser's own inputs
test('a form reset the app cancels leaves a field left to itself on the item chosen', async () => {
  const container = mount(<form onReset={(event) => event.preventDefault()}>
    {single({ name: 'country', defaultValue: 'fi' })}
    <button type="reset">Reset</button>
  </form>)
  await userEvent.click(fieldOf(container))
  await userEvent.click(page().getByRole('option', { name: 'Ireland' }))
  await waitClosed()
  await userEvent.click(within(container).getByRole('button', { name: 'Reset' }))
  await new Promise((resolve) => setTimeout(resolve, 50))
  const sent = [...new FormData(container.querySelector('form') ?? undefined)]
  expect({ text: fieldOf(container).value, sent }).toEqual({ text: 'Ireland', sent: [['country', 'ie']] })
})

// combobox, Failure modes and boundaries, "A form reset": a field holding the app's value keeps it, and drops the text
// typed in it, as a text input drops typed text
test('a form reset leaves a field holding the app\'s value on it and drops the text typed in it, unreported', async () => {
  const reports: (string | null)[] = []
  const container = mount(<></>)
  const { form } = submitted(container)
  rerender(form(single({ name: 'country', value: 'fi', reports })))
  await userEvent.click(fieldOf(container))
  fieldOf(container).select()
  await userEvent.keyboard('Ire')
  const typed = fieldOf(container).value
  container.querySelector('form')?.reset()
  const sent = [...new FormData(container.querySelector('form') ?? undefined)]
  expect({ typed, text: fieldOf(container).value, sent, reports }).toEqual({ typed: 'Ire', text: 'Finland', sent: [['country', 'fi']], reports: [] })
})

// combobox::REQ-001/AC-12
test('an error shows under the field, marks it invalid, describes it, and is announced when it appears', () => {
  const container = mount(single())
  const field = fieldOf(container)
  const region = within(container).getByText((_, element) => element?.getAttribute('aria-live') === 'polite' && element.tagName === 'DIV')
  expect(field).not.toHaveAttribute('aria-invalid')
  rerender(single({ error: 'We do not ship to Iceland yet.' }))
  const message = within(container).getByText('We do not ship to Iceland yet.')
  expect(field).toHaveAttribute('aria-invalid', 'true')
  expect(field).toHaveAccessibleDescription('We do not ship to Iceland yet.')
  expect(region.contains(message)).toBe(true)
  expect(message.getBoundingClientRect().top).toBeGreaterThanOrEqual(boxOf(field).getBoundingClientRect().bottom)
})

test.each([undefined, ''])('an error of %j shows no message and leaves the field valid', (error) => {
  const container = mount(single({ error }))
  expect(fieldOf(container)).not.toHaveAttribute('aria-invalid')
  expect(fieldOf(container)).not.toHaveAccessibleDescription()
})

// combobox::REQ-001/AC-13, components::REQ-001/AC-02
test.each(['single', 'multiple'] as const)('a disabled %s combobox is muted whole and cannot be focused, opened or changed', async (mode) => {
  const reports: unknown[] = []
  const container = mount(<>
    <button>Before</button>
    {mode === 'single'
      ? single({ disabled: true, defaultValue: 'ie', error: 'Wrong.', reports: reports as (string | null)[] })
      : <Combobox multiple disabled label="Notify" emptyText="None." removeLabel={remove} options={people} defaultValue={['ana']} error="Wrong." onValueChange={(value) => reports.push(value)} />}
    <button>After</button>
  </>)
  const field = within(container).getByRole('combobox')
  const root = field.closest('label')?.parentElement ?? boxOf(field).parentElement
  expect(getComputedStyle(boxOf(field).parentElement as Element).opacity).toBe('0.45')
  expect(within(root as HTMLElement).getByText('Wrong.')).toBeVisible()
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(document.activeElement).toBe(within(container).getByRole('button', { name: 'After' }))
  const box = boxOf(field).getBoundingClientRect()
  expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)).not.toBe(field)
  expect(isOpen()).toBe(false)
  expect(reports).toEqual([])
})

// combobox::REQ-001/AC-14
test('className sizes the combobox, and without it the label, field and message span the container', () => {
  const container = mount(<div style={{ width: 300 }}>{single({ className: 'w-60', error: 'Wrong.' })}</div>)
  const field = fieldOf(container)
  expect(boxOf(field).getBoundingClientRect().width).toBe(240)
  rerender(<div style={{ width: 300 }}>{single({ error: 'Wrong.' })}</div>)
  expect(boxOf(field).getBoundingClientRect().width).toBe(300)
  expect(within(container).getByText('Wrong.').getBoundingClientRect().width).toBe(300)
})

// combobox Failure modes and boundaries: a value none of the items holds
test('a value none of the items holds shows no label or chip, and with multiple a change reports it first', async () => {
  const one = mount(single({ value: 'zz' }))
  expect(fieldOf(one).value).toBe('')
  unmount()
  const reports: string[][] = []
  const container = mount(several({ reports, defaultValue: ['gone', 'ana'] }))
  expect(chips(container)).toEqual(['Ana Silva'])
  const field = fieldOf(container, 'Notify')
  await userEvent.type(field, 'ben')
  await userEvent.click(await page().findByRole('option', { name: 'Ben Okafor' }))
  expect(reports).toEqual([['gone', 'ana', 'ben']])
  await userEvent.keyboard('{Backspace}{Backspace}')
  expect(reports.at(-1)).toEqual(['gone'])
  await userEvent.keyboard('{Backspace}')
  expect(reports.at(-1)).toEqual(['gone'])
  expect(reports).toHaveLength(3)
})

// combobox Failure modes and boundaries: items that change while the popup is open
test('items that change while the popup is open show filtered, with the highlight on the item now in its place, or none past the end', async () => {
  const before = [{ value: 'a', label: 'Anna' }, { value: 'b', label: 'Hanna' }]
  const after = [{ value: 'c', label: 'Johanna' }, { value: 'd', label: 'Annabel' }, { value: 'e', label: 'Bo' }]
  const view = (options: typeof before) => <Combobox label="Name" emptyText="None." options={options} />
  const container = mount(view(before))
  const field = fieldOf(container, 'Name')
  await userEvent.type(field, 'ann')
  await shown()
  await userEvent.keyboard('{ArrowDown}{ArrowDown}')
  expect(document.getElementById(field.getAttribute('aria-activedescendant') ?? '')?.textContent).toBe('Hanna')
  rerender(view(after))
  await expect.poll(() => page().queryAllByRole('option').map((option) => option.textContent)).toEqual(['Johanna', 'Annabel'])
  await expect.poll(() => document.getElementById(field.getAttribute('aria-activedescendant') ?? '')?.textContent).toBe('Annabel')
  rerender(view([{ value: 'f', label: 'Joanna' }]))
  await expect.poll(() => page().queryAllByRole('option').map((option) => option.textContent)).toEqual(['Joanna'])
  await expect.poll(() => field.getAttribute('aria-activedescendant')).toBeNull()
})

// combobox Failure modes and boundaries: more items than the popup holds
test('more items than the window holds scroll inside the popup', async () => {
  const many = Array.from({ length: 80 }, (_, index) => ({ value: `${index}`, label: `Project ${index}` }))
  const container = mount(<Combobox label="Project" emptyText="None." options={many} />)
  await userEvent.click(fieldOf(container, 'Project'))
  await shown()
  const popup = popupOf()
  expect(popup.scrollHeight).toBeGreaterThan(popup.clientHeight)
  expect(popup.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)
})

// combobox Failure modes and boundaries: two items with the same label
test('two items with the same label both show', async () => {
  const container = mount(<Combobox label="Name" emptyText="None." options={[{ value: 'a', label: 'Sam' }, { value: 'b', label: 'Sam' }]} />)
  await userEvent.click(fieldOf(container, 'Name'))
  expect(await shown()).toEqual(['Sam', 'Sam'])
})

// combobox Failure modes and boundaries: a click outside the open popup
test('a click outside the open popup closes it and acts on what it lands on', async () => {
  let clicks = 0
  const container = mount(<><Button onClick={() => { clicks += 1 }}>Outside</Button>{single()}</>)
  const outside = within(container).getByRole('button', { name: 'Outside' })
  await userEvent.click(fieldOf(container))
  await shown()
  await userEvent.click(outside)
  await waitClosed()
  expect(clicks).toBe(1)
})

// combobox::REQ-002/AC-05, components::REQ-014: a resize that moves the field moves the open popup with it, and a scroll
// outside it closes it
test('a resize moves the open popup with its field and keeps it open, and a scroll outside closes it', async () => {
  const viewport = { width: window.innerWidth, height: window.innerHeight }
  try {
    const container = mount(<div style={{ height: 3000, paddingLeft: '30%' }}>{single({ className: 'w-60' })}</div>)
    const field = fieldOf(container)
    await userEvent.click(field)
    await shown()
    const before = boxOf(field).getBoundingClientRect()
    await browserPage.viewport(viewport.width - 200, viewport.height)
    const after = boxOf(field).getBoundingClientRect()
    expect(after.left).not.toBe(before.left)
    await expect.poll(() => {
      const popup = popupOf().getBoundingClientRect()
      return { open: isOpen(), left: Math.abs(Math.round(popup.left - after.left)), top: Math.round(popup.top - after.bottom) }
    }).toEqual({ open: true, left: 0, top: 6 })
    // Past the time after a resize in which a scroll counts as the resize's (hooks/use-close-on-outside-scroll.ts)
    await new Promise((resolve) => setTimeout(resolve, 200))
    document.dispatchEvent(new Event('scroll'))
    await waitClosed()
  } finally {
    await browserPage.viewport(viewport.width, viewport.height)
  }
})

// An app's drawer, open, with a combobox inside it
function InDrawer({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return <Drawer open={open} onOpenChange={setOpen} title="Settings" closeLabel="Close">{children}</Drawer>
}

// combobox::REQ-002/AC-05 with components::REQ-001/AC-06: the popup in front of an open drawer, taking a click
test('the popup opened inside an open drawer shows over it and takes a click on an item', async () => {
  const reports: (string | null)[] = []
  mount(<InDrawer>{single({ reports })}</InDrawer>)
  await userEvent.click(page().getByRole('combobox', { name: 'Country' }))
  await shown()
  const box = popupOf().getBoundingClientRect()
  expect(inFront(popupOf(), box.left + box.width / 2, box.top + box.height / 2)).toBe(true)
  await userEvent.click(page().getByRole('option', { name: 'Iceland' }))
  expect(reports).toEqual(['is'])
})

// combobox::REQ-001/AC-04: Esc closes the popup and leaves the choice as it was; a second Esc, with the popup closed,
// leaves it too and goes on to the drawer around the field, which closes
test.each(['Country', 'Notify'] as const)('Esc twice in the %s field keeps the choice, closing its popup and then the drawer around it', async (name) => {
  const reports: unknown[] = []
  mount(<InDrawer>{name === 'Country' ? single({ defaultValue: 'ie', reports: reports as (string | null)[] }) : several({ defaultValue: ['ana'], reports: reports as string[][] })}</InDrawer>)
  await userEvent.click(page().getByRole('combobox', { name }))
  await shown()
  await userEvent.keyboard('{Escape}')
  await waitClosed()
  expect({ drawer: page().queryByRole('dialog') !== null, reports }).toEqual({ drawer: true, reports: [] })
  await userEvent.keyboard('{Escape}')
  await expect.poll(() => page().queryByRole('dialog')).toBeNull()
  expect(reports).toEqual([])
})

// combobox, the boundary "A value none of the items holds": the focus passing through the field reports nothing
test('with a value none of the items holds, moving the focus through the field reports nothing', async () => {
  const reports: (string | null)[] = []
  const container = mount(<><button>Before</button>{single({ value: 'zz', reports })}<button>After</button></>)
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(document.activeElement).toBe(fieldOf(container))
  await userEvent.tab()
  expect({ reports, text: fieldOf(container).value }).toEqual({ reports: [], text: '' })
})

// combobox, the boundary "A value none of the items holds", with combobox::REQ-001/AC-11: a form submits what the field
// shows, so nothing for such a value, with one item or several
test('a form submits nothing for a value none of the items holds, with one item or several', async () => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<>{single({ name: 'country', value: 'zz' })}{several({ name: 'notify', value: ['gone', 'ana'] })}</>))
  await save()
  expect(entries).toEqual([[['notify', 'ana']]])
})

// combobox::REQ-001/AC-08 and AC-09 with the app's value: the chips are the app's, and a choice is reported for the app
// to take
test('several items held by the app show as its chips, and a choice or a removal is reported for the app to take', async () => {
  const reports: string[][] = []
  const view = (value: string[]) => several({ value, reports })
  const container = mount(view(['ana']))
  expect(chips(container)).toEqual(['Ana Silva'])
  await userEvent.click(fieldOf(container, 'Notify'))
  await userEvent.click(page().getByRole('option', { name: 'Ben Okafor' }))
  expect({ reports, chips: chips(container) }).toEqual({ reports: [['ana', 'ben']], chips: ['Ana Silva'] })
  rerender(view(['ana', 'ben']))
  expect(chips(container)).toEqual(['Ana Silva', 'Ben Okafor'])
  await userEvent.click(within(container).getByRole('button', { name: remove('Ana Silva') }))
  expect({ reports, chips: chips(container) }).toEqual({ reports: [['ana', 'ben'], ['ben']], chips: ['Ana Silva', 'Ben Okafor'] })
})

// What the box, its label and its message draw, read the same way off a text field and off a combobox
function fieldLook(box: HTMLElement, label: HTMLElement, message: HTMLElement | null, input: HTMLInputElement) {
  const style = getComputedStyle(box)
  const rect = box.getBoundingClientRect()
  const labelStyle = getComputedStyle(label)
  const inputStyle = getComputedStyle(input)
  return {
    box: [rect.height, style.borderTopWidth, style.borderTopColor, style.backgroundColor, style.borderTopLeftRadius],
    text: [inputStyle.fontSize, inputStyle.color, input.getBoundingClientRect().left + parseFloat(inputStyle.borderLeftWidth) + parseFloat(inputStyle.paddingLeft) - rect.left],
    label: [labelStyle.fontSize, labelStyle.fontWeight, labelStyle.color, rect.top - label.getBoundingClientRect().bottom],
    message: message && [getComputedStyle(message).fontSize, getComputedStyle(message).color, message.getBoundingClientRect().top - rect.bottom],
  }
}

// combobox::REQ-002/AC-01: the box, the text's start, the label and the message as text-field::REQ-003/AC-01 and
// text-field::REQ-003/AC-04 draw a text field's, valid and invalid
test.each([
  ['valid', undefined],
  ['invalid', 'Choose a country we ship to.'],
] as const)('a %s field, its label and its message are drawn as a text field\'s', (_, error) => {
  const container = mount(<div style={{ width: 300 }}>
    <TextField label="Name" error={error} />
    {single({ error })}
  </div>)
  // The text field's message is the first on the page, the combobox's the second
  const messages = error ? within(container).getAllByText(error) : [null, null]
  const text = within(container).getByRole<HTMLInputElement>('textbox', { name: 'Name' })
  const field = fieldOf(container)
  expect(messages).toHaveLength(2)
  expect(fieldLook(boxOf(field), within(container).getByText('Country'), messages[1], field))
    .toEqual(fieldLook(text, within(container).getByText('Name'), messages[0], text))
})

// combobox::REQ-002/AC-01 with text-field::REQ-003/AC-02, selection-look::REQ-007 and components::REQ-001/AC-01: no
// outline, from the pointer either
test.each(['keyboard', 'pointer'] as const)('focus from the %s turns the box\'s border --ring, with no outline', async (from) => {
  const field = fieldOf(mount(single()))
  const box = boxOf(field)
  expect(getComputedStyle(box).borderTopColor).not.toBe(colour('--ring'))
  await focusFrom[from](field)
  expect(document.activeElement).toBe(field)
  const style = getComputedStyle(box)
  expect({ border: style.borderTopColor, outline: [style.outlineStyle, getComputedStyle(field).outlineStyle], shadow: castShadows(style.boxShadow), glow: focusGlow(box) })
    .toEqual({ border: colour('--ring'), outline: ['none', 'none'], shadow: [], glow: shownGlow })
})

// combobox::REQ-002/AC-01 with text-field::REQ-003/AC-03
test.each(['keyboard', 'pointer'] as const)('focus from the %s thickens an invalid box\'s error border inside it', async (from) => {
  const field = fieldOf(mount(single({ error: 'Choose a country we ship to.' })))
  const box = boxOf(field)
  const before = box.getBoundingClientRect().toJSON() as DOMRect
  expect(getComputedStyle(box).boxShadow).toBe('none')
  await focusFrom[from](field)
  const style = getComputedStyle(box)
  expect({ border: [style.borderTopWidth, style.borderTopColor], shadow: castShadows(style.boxShadow), rect: box.getBoundingClientRect().toJSON() as DOMRect, glow: focusGlow(box) })
    .toEqual({ border: ['1px', colour('--error-foreground')], shadow: [computed('box-shadow', 'inset 0 0 0 1px var(--error-foreground)')], rect: before, glow: shownGlow })
})

// combobox::REQ-002/AC-01
test.each([
  ['single', () => single({ defaultValue: 'nz' })],
  ['multiple', () => several({ defaultValue: ['ana'] })],
] as const)('a %s field\'s chevron is 14px in --muted-foreground, 9px from the trailing edge, and the text stops 28px from it', (_, combobox) => {
  const container = mount(<div style={{ width: 300 }}>{combobox()}</div>)
  const field = within(container).getByRole<HTMLInputElement>('combobox')
  const box = boxOf(field).getBoundingClientRect()
  const chevron = chevronOf(field).querySelector('svg')
  if (!chevron) throw new Error('no chevron icon')
  const icon = chevron.getBoundingClientRect()
  const textEnd = field.getBoundingClientRect().right - parseFloat(getComputedStyle(field).paddingRight)
  expect([icon.width, icon.height, getComputedStyle(chevron).color, box.right - icon.right, box.right - textEnd])
    .toEqual([14, 14, colour('--muted-foreground'), 9, 28])
})

// combobox::REQ-002/AC-02: two chips, the first under the pointer's test of its remove button
test('chips are 20px, text-xs on --choice with small corners, 4px apart, their remove cross 12px and 2px from the end', async () => {
  const container = mount(<div style={{ width: 400 }}>{several({ defaultValue: ['ana', 'ben'] })}</div>)
  const buttons = within(container).getAllByRole('button', { name: /^Remove / })
  const [first, second] = buttons.map((button) => button.parentElement as HTMLElement)
  const label = first.firstElementChild as HTMLElement
  const [a, b] = [first.getBoundingClientRect(), second.getBoundingClientRect()]
  const cross = buttons[0].getBoundingClientRect()
  const style = getComputedStyle(first)
  expect({
    chip: [a.height, style.fontSize, style.color, style.backgroundColor, style.borderTopLeftRadius],
    lead: label.getBoundingClientRect().left - a.left,
    apart: b.left - a.right,
    cross: [cross.width, cross.height, a.right - cross.right, getComputedStyle(buttons[0]).color],
  }).toEqual({
    chip: [20, '11px', colour('--foreground'), colour('--choice'), radius('--radius-sm')],
    lead: 6,
    apart: 4,
    cross: [12, 12, 2, colour('--muted-foreground')],
  })
  await userEvent.hover(buttons[0])
  expect([getComputedStyle(buttons[0]).color, getComputedStyle(buttons[1]).color]).toEqual([colour('--foreground'), colour('--muted-foreground')])
})

// combobox::REQ-002/AC-02: chips that fill the field wrap, the typed text taking a row of its own when no room is left
// on the last, and the field grows by 22px for each further row
test('chips that fill the field wrap onto further rows, the field growing 22px for each', () => {
  const container = mount(<div style={{ width: 288 }}>{several({ defaultValue: ['ana', 'ben', 'hannah', 'ivan', 'joanna'] })}</div>)
  const field = fieldOf(container, 'Notify')
  const chipsAndText = [...within(container).getAllByRole('button', { name: /^Remove / }).map((button) => button.parentElement as HTMLElement), field]
  const tops = [...new Set(chipsAndText.map((element) => element.getBoundingClientRect().top))]
  expect(tops.length).toBeGreaterThan(1)
  expect(tops.slice(1).map((top, index) => top - tops[index])).toEqual(tops.slice(1).map(() => 22))
  expect(boxOf(field).getBoundingClientRect().height).toBe(28 + 22 * (tops.length - 1))
})

// What an open popup draws: its surface, an option, the chosen option's label and check, a heading and a divider, and
// the wash on the option under the pointer
async function popupLook(chosen: string, other: string) {
  const surface = await popup()
  const style = getComputedStyle(surface)
  const options = [...surface.querySelectorAll<HTMLElement>('[role="option"]')]
  const option = (label: string) => {
    const found = options.find((element) => element.textContent === label)
    if (!found) throw new Error(`no option ${label}`)
    return found
  }
  await userEvent.hover(option(other))
  const plain = getComputedStyle(option(other))
  const heading = document.getElementById(surface.querySelector('[role="group"]')?.getAttribute('aria-labelledby') ?? '')
  // The divider between two groups: a separator in the select's popup, drawn only (presentation) in the combobox's
  const divider = surface.querySelector('[role="listbox"] > :not([role="group"]):not([role="option"])')
  if (!heading || !divider) throw new Error('no heading or divider')
  const check = option(chosen).querySelector('svg')
  return {
    surface: [style.backgroundColor, style.borderTopWidth, style.borderTopColor, castShadows(style.boxShadow), style.borderTopLeftRadius, style.paddingTop, style.paddingLeft],
    option: [option(other).getBoundingClientRect().height, plain.fontSize, plain.paddingLeft, plain.backgroundColor, getComputedStyle(option(chosen)).backgroundColor],
    chosen: [getComputedStyle(optionLabel(option(chosen))).color, check && getComputedStyle(check).color, check?.getBoundingClientRect().width],
    heading: [getComputedStyle(heading).fontSize, getComputedStyle(heading).color, heading.getBoundingClientRect().height],
    divider: [getComputedStyle(divider).backgroundColor, divider.getBoundingClientRect().height],
  }
}

// combobox::REQ-002/AC-03: the popup, its options, headings, divider, highlight and check, read off a select holding the
// same groups; and it opens under the field, at least as wide, from its leading edge
test('the popup is drawn as the select\'s, under the field from its leading edge and at least as wide', async () => {
  const groups = countries.map(({ heading, options }) => ({ heading, options: [...options] }))
  const container = mount(<div style={{ width: 300 }}>{single({ defaultValue: 'ie' })}<Select aria-label="Ship to" groups={groups} defaultValue="ie" /></div>)
  const field = fieldOf(container)
  await userEvent.click(chevronOf(field))
  const combobox = await popupLook('Ireland', 'Iceland')
  const box = boxOf(field).getBoundingClientRect()
  const placed = popupOf().getBoundingClientRect()
  expect([placed.left, placed.width >= box.width]).toEqual([box.left, true])
  await userEvent.keyboard('{Escape}')
  await waitClosed()
  await userEvent.click(trigger(container))
  expect(combobox).toEqual(await popupLook('Ireland', 'Iceland'))
})

// combobox::REQ-002/AC-04
test('the empty text stands on a row as tall as an option, text-sm in --muted-foreground, in line with the labels', async () => {
  const field = fieldOf(mount(single()))
  await userEvent.click(field)
  const option = (await page().findAllByRole('option'))[0]
  const row = [option.getBoundingClientRect().height, optionLabel(option).getBoundingClientRect().left]
  await userEvent.type(field, 'zz')
  const empty = await page().findByText('No country matches.')
  const style = getComputedStyle(empty)
  const range = document.createRange()
  range.selectNodeContents(empty)
  expect([empty.getBoundingClientRect().height, range.getBoundingClientRect().left, style.fontSize, style.color])
    .toEqual([...row, '12.5px', colour('--muted-foreground')])
})

// combobox::REQ-002/AC-01 to AC-03 in each theme and mode: the box, the chevron, a chip and the popup's ground
test.each([
  ['purple', 'light'], ['purple', 'dark'], ['blue', 'light'], ['blue', 'dark'], ['amber', 'light'], ['amber', 'dark'],
] as [Theme, Mode][])('the field, a chip and the popup follow the %s theme in %s', async (theme, mode) => {
  const container = mount(<ThemeProvider theme={theme} mode={mode}>{several({ defaultValue: ['ana'] })}</ThemeProvider>)
  const field = fieldOf(container, 'Notify')
  const box = getComputedStyle(boxOf(field))
  const chip = getComputedStyle(within(container).getByRole('button', { name: 'Remove Ana Silva' }).parentElement as HTMLElement)
  const chevron = chevronOf(field).querySelector('svg') as SVGElement
  // Read at rest, before the click below focuses the field and turns its border
  const atRest = [box.backgroundColor, box.borderTopColor, chip.backgroundColor, chip.color, getComputedStyle(chevron).color]
  await userEvent.click(chevronOf(field))
  const surface = await popup()
  expect([...atRest, getComputedStyle(surface).backgroundColor])
    .toEqual([colour('--card'), colour('--input'), colour('--choice'), colour('--foreground'), colour('--muted-foreground'), colour('--popover')])
})

// components::REQ-001/AC-04 on the box, a chip and the open popup
test('nothing in the combobox moves by a transition or an animation', async () => {
  const container = mount(several({ defaultValue: ['ana'] }))
  const field = fieldOf(container, 'Notify')
  const chip = within(container).getByRole('button', { name: 'Remove Ana Silva' }).parentElement as HTMLElement
  await userEvent.click(chevronOf(field))
  const surface = await popup()
  const option = (await page().findAllByRole('option'))[0]
  expect([boxOf(field), chip, surface, option, chevronOf(field)].map((element) => {
    const style = getComputedStyle(element)
    return [style.transitionDuration.split(',').every((duration) => duration.trim() === '0s'), style.animationName]
  })).toEqual([0, 1, 2, 3, 4].map(() => [true, 'none']))
})
