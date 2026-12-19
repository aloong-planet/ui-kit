// radio-group::REQ-001, radio-group::REQ-002 and the boundaries of radio-group, with the shared focus, disabled and
// motion rules of components::REQ-001 and the glass glow of selection-look::REQ-007, on the RadioGroup rendered from the
// kit's entry
import { RadioGroup, ThemeProvider, type Mode, type Theme } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-radio-group.stories'
import { computed } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { keyboardFocus, shownFocus } from './support/focus'
import { nameOf, submitted } from './support/form'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

const { LongText } = composeStories(stories, preview)

const plans = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
]

function parts(container: HTMLElement, name: string) {
  const circle = within(container).getByRole('radio', { name })
  const text = within(container).getByText(name)
  const row = text.parentElement
  if (!row) throw new Error('the label has no row')
  return { circle, text, row }
}

// The labels of the chosen answers
const chosen = (container: HTMLElement) =>
  within(container).getAllByRole('radio').filter((radio) => radio.getAttribute('aria-checked') === 'true').map(nameOf)

// The name of the element holding the focus: a radio button's label, or a button's text
const focused = () => {
  const element = document.activeElement
  if (!element) return null
  return element.getAttribute('role') === 'radio' ? nameOf(element) : element.textContent
}

test('a group is announced under its label, with one named radio button per option in the order given and none chosen', () => {
  const container = mount(<RadioGroup label="Plan" options={plans} />)
  const group = within(container).getByRole('radiogroup', { name: 'Plan' })
  const radios = within(group).getAllByRole('radio')
  expect(radios.map(nameOf)).toEqual(['Alpha', 'Beta', 'Gamma'])
  expect(['Alpha', 'Beta', 'Gamma'].map((name) => within(group).getByRole('radio', { name }))).toEqual(radios)
  expect(chosen(container)).toEqual([])
  expect(within(group).getByText('Plan').getBoundingClientRect().bottom).toBeLessThan(radios[0].getBoundingClientRect().top)
})

test('defaultValue sets the first answer only; choosing reports once, and the chosen answer reports nothing and stays chosen', async () => {
  const reports: string[] = []
  const view = (initial: string) => <RadioGroup label="Plan" options={plans} defaultValue={initial} onValueChange={(value) => reports.push(value)} />
  const container = mount(view('c'))
  rerender(view('b'))
  expect(chosen(container)).toEqual(['Gamma'])
  const alpha = parts(container, 'Alpha')
  await userEvent.click(alpha.circle)
  expect(reports).toEqual(['a'])
  expect(chosen(container)).toEqual(['Alpha'])
  await userEvent.click(alpha.circle)
  await userEvent.click(alpha.text)
  await userEvent.keyboard(' ')
  expect(document.activeElement).toBe(alpha.circle)
  expect(reports).toEqual(['a'])
  expect(chosen(container)).toEqual(['Alpha'])
})

test('a controlled group shows the answer the app passes, reports a choice without making it, and reports nothing when only the prop changes', async () => {
  const reports: string[] = []
  const view = (value: string | null) => <RadioGroup label="Plan" options={plans} value={value} onValueChange={(next) => reports.push(next)} />
  const container = mount(view('b'))
  expect(chosen(container)).toEqual(['Beta'])
  await userEvent.click(parts(container, 'Gamma').circle)
  expect(reports).toEqual(['c'])
  expect(chosen(container)).toEqual(['Beta'])
  rerender(view('c'))
  expect(chosen(container)).toEqual(['Gamma'])
  rerender(view(null))
  expect(chosen(container)).toEqual([])
  expect(reports).toEqual(['c'])
})

test.each(['circle', 'text'] as const)('a click on the %s chooses its answer', async (target) => {
  const reports: string[] = []
  const container = mount(<RadioGroup label="Plan" options={plans} onValueChange={(value) => reports.push(value)} />)
  await userEvent.click(parts(container, 'Beta')[target])
  expect(reports).toEqual(['b'])
  expect(chosen(container)).toEqual(['Beta'])
})

test('Tab enters on the chosen or first enabled answer and leaves in one step; the arrow keys move over enabled answers, wrapping, and choose; Space chooses', async () => {
  const reports: string[] = []
  const options = [{ value: 'x', label: 'Off', disabled: true }, ...plans]
  const container = mount(<>
    <button>Before</button>
    <RadioGroup label="Plan" options={options} onValueChange={(value) => reports.push(value)} />
    <button>After</button>
  </>)
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(focused()).toBe('Alpha')
  expect(chosen(container)).toEqual([])
  await userEvent.keyboard(' ')
  expect(reports).toEqual(['a'])
  await userEvent.tab()
  expect(focused()).toBe('After')
  await userEvent.tab({ shift: true })
  expect(focused()).toBe('Alpha')
  const steps: [string, string][] = [
    ['{ArrowDown}', 'Beta'], ['{ArrowRight}', 'Gamma'], ['{ArrowDown}', 'Alpha'], ['{ArrowUp}', 'Gamma'], ['{ArrowLeft}', 'Beta'],
  ]
  for (const [key, name] of steps) {
    await userEvent.keyboard(key)
    expect(focused()).toBe(name)
    expect(chosen(container)).toEqual([name])
  }
  expect(reports).toEqual(['a', 'b', 'c', 'a', 'c', 'b'])
  within(container).getByRole('button', { name: 'After' }).focus()
  await userEvent.tab({ shift: true })
  expect(focused()).toBe('Beta')
})

// Each arrow key moves the focus to an answer on the far side of the held one from the way out, so a tab stop left on the
// held answer would catch the step
test.each([
  ['Shift+Tab', '{ArrowDown}', 'Gamma', true, 'Before'],
  ['Tab', '{ArrowUp}', 'Alpha', false, 'After'],
])('in a group the app holds at its answer, %s leaves in one step from the answer an arrow key moved to', async (_, key, moved, shift, outside) => {
  const reports: string[] = []
  const container = mount(<>
    <button>Before</button>
    <RadioGroup label="Plan" options={plans} value="b" onValueChange={(value) => reports.push(value)} />
    <button>After</button>
  </>)
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(focused()).toBe('Beta')
  await userEvent.keyboard(key)
  expect(focused()).toBe(moved)
  expect(reports).toEqual([moved === 'Gamma' ? 'c' : 'a'])
  expect(chosen(container)).toEqual(['Beta'])
  await userEvent.tab({ shift })
  expect(focused()).toBe(outside)
  within(container).getByRole('button', { name: shift ? 'Before' : 'After' }).focus()
  await userEvent.tab({ shift: !shift })
  expect(focused()).toBe('Beta')
})

test('a named group submits the chosen answer, and nothing while none is chosen', async () => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<RadioGroup label="Plan" name="plan" options={plans} />))
  await save()
  await userEvent.click(parts(container, 'Gamma').circle)
  await save()
  expect(entries).toEqual([[], [['plan', 'c']]])
})

test.each([
  ['the chosen answer is disabled', { options: [plans[0], { ...plans[1], disabled: true }, plans[2]] }],
  ['the group is disabled', { options: plans, disabled: true }],
])('a named group submits nothing while %s', async (_, props) => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<RadioGroup label="Plan" name="plan" defaultValue="b" {...props} />))
  expect(chosen(container)).toEqual(['Beta'])
  await save()
  expect(entries).toEqual([[]])
})

test.each([undefined, ''])('a group with error %j shows no message and is not invalid', (error) => {
  const container = mount(<RadioGroup label="Plan" options={plans} error={error} />)
  const group = within(container).getByRole('radiogroup', { name: 'Plan' })
  expect(group).not.toHaveAttribute('aria-invalid')
  expect(group).not.toHaveAccessibleDescription()
  expect(group.querySelector('p')).toBeNull()
})

test('an error shows under the answers, marks the group invalid, describes it, and is announced when it appears', () => {
  const view = (error?: string) => <RadioGroup label="Plan" options={plans} error={error} />
  const container = mount(view())
  const group = within(container).getByRole('radiogroup', { name: 'Plan' })
  const region = group.querySelector('[aria-live="polite"]')
  expect(region).not.toBeNull()
  rerender(view('Choose a plan'))
  const message = within(group).getByText('Choose a plan')
  expect(region?.contains(message)).toBe(true)
  expect(region).toHaveAttribute('aria-atomic', 'true')
  expect(group).toHaveAttribute('aria-invalid', 'true')
  expect(group).toHaveAccessibleDescription('Choose a plan')
  const radios = within(group).getAllByRole('radio')
  expect(message.getBoundingClientRect().top).toBeGreaterThan(radios[radios.length - 1].getBoundingClientRect().bottom)
})

test('a disabled group mutes its label, answers and message, and nothing in it can be chosen or focused', async () => {
  const reports: string[] = []
  const container = mount(<>
    <button>Before</button>
    <RadioGroup label="Plan" options={plans} defaultValue="a" error="Choose a plan" disabled onValueChange={(value) => reports.push(value)} />
    <button>After</button>
  </>)
  const group = within(container).getByRole('radiogroup', { name: 'Plan' })
  const radios = within(group).getAllByRole('radio')
  expect(radios.map((radio) => radio.getAttribute('aria-disabled'))).toEqual(['true', 'true', 'true'])
  expect(getComputedStyle(group).opacity).toBe('0.45')
  // muted once, not once more on each answer
  for (const radio of radios) expect(getComputedStyle(radio.closest('label') ?? radio).opacity).toBe('1')
  // components::REQ-001/AC-02: no reaction to the pointer, on an unchosen circle or on its label
  const beta = parts(container, 'Beta')
  const rest = [getComputedStyle(beta.circle).borderTopColor, getComputedStyle(beta.circle).boxShadow]
  for (const target of [beta.circle, beta.text]) {
    await userEvent.hover(target, { force: true })
    expect([getComputedStyle(beta.circle).borderTopColor, getComputedStyle(beta.circle).boxShadow]).toEqual(rest)
  }
  for (const radio of radios) await userEvent.click(radio, { force: true })
  await userEvent.click(beta.text, { force: true })
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(focused()).toBe('After')
  radios[1].focus()
  await userEvent.keyboard(' ')
  await userEvent.keyboard('{ArrowDown}')
  expect(reports).toEqual([])
  expect(chosen(container)).toEqual(['Alpha'])
})

test('a disabled option mutes and disables its answer only', async () => {
  const reports: string[] = []
  const container = mount(<RadioGroup label="Plan" options={[plans[0], { ...plans[1], disabled: true }, plans[2]]} onValueChange={(value) => reports.push(value)} />)
  const group = within(container).getByRole('radiogroup', { name: 'Plan' })
  const beta = parts(container, 'Beta')
  expect(within(group).getAllByRole('radio').map((radio) => radio.getAttribute('aria-disabled'))).toEqual([null, 'true', null])
  expect(getComputedStyle(group).opacity).toBe('1')
  expect(getComputedStyle(beta.row).opacity).toBe('0.45')
  expect(getComputedStyle(parts(container, 'Gamma').row).opacity).toBe('1')
  // components::REQ-001/AC-02: no reaction to the pointer, on the circle or on its label
  const rest = [getComputedStyle(beta.circle).borderTopColor, getComputedStyle(beta.circle).boxShadow]
  for (const target of [beta.circle, beta.text]) {
    await userEvent.hover(target, { force: true })
    expect([getComputedStyle(beta.circle).borderTopColor, getComputedStyle(beta.circle).boxShadow]).toEqual(rest)
  }
  await userEvent.click(beta.circle, { force: true })
  await userEvent.click(beta.text, { force: true })
  await userEvent.click(parts(container, 'Gamma').circle)
  expect(reports).toEqual(['c'])
})

test('answers stack by default, stand in a row when horizontal, and wrap onto further rows when the width runs out', () => {
  const rects = (container: HTMLElement) => ['Alpha', 'Beta', 'Gamma'].map((name) => parts(container, name).row.getBoundingClientRect())
  const container = mount(<RadioGroup label="Plan" options={plans} />)
  const stacked = rects(container)
  expect(stacked.map((rect) => rect.left)).toEqual([stacked[0].left, stacked[0].left, stacked[0].left])
  for (let i = 1; i < stacked.length; i++) expect(stacked[i].top).toBeGreaterThan(stacked[i - 1].bottom)
  rerender(<RadioGroup label="Plan" options={plans} orientation="horizontal" />)
  const row = rects(container)
  expect(row.map((rect) => rect.top)).toEqual([row[0].top, row[0].top, row[0].top])
  // radio-group::REQ-002/AC-04: answers in a row stand 16px apart; with room for two, the third wraps 8px under them
  expect([row[1].left - row[0].right, row[2].left - row[1].right]).toEqual([16, 16])
  const width = row[1].right - row[0].left
  rerender(<div style={{ width }}><RadioGroup label="Plan" options={plans} orientation="horizontal" /></div>)
  const wrapped = rects(container)
  expect(wrapped[1].top).toBe(wrapped[0].top)
  expect(wrapped[2].left).toBe(wrapped[0].left)
  expect(wrapped[2].top - wrapped[0].bottom).toBe(8)
})

// The boundary of radio-group::REQ-001/AC-10: a label or a message longer than the width given
test('a group label, an answer label and a message longer than the width wrap within it', () => {
  const container = mount(<LongText />)
  const group = within(container).getByRole('radiogroup', { name: 'Where should the nightly backup be stored' })
  const right = group.getBoundingClientRect().right
  expect(group.getBoundingClientRect().width).toBe(160)
  for (const text of [
    within(group).getByText('Where should the nightly backup be stored'),
    within(group).getByText('/var/lib/backups/projects/2026/quarterly-reports-final'),
    within(group).getByText('The folder /var/lib/backups/projects/2026/quarterly-reports-final is not reachable'),
  ]) {
    expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(right)
    expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth)
  }
  expect([parts(container, 'Cloud').circle.getBoundingClientRect().width, parts(container, 'Cloud').circle.getBoundingClientRect().height]).toEqual([16, 16])
})

// The boundary "a value none of the options holds"
test('a value none of the options holds chooses no answer, lets Tab reach the first enabled answer, and submits nothing', async () => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<>
    <button type="button">Before</button>
    <RadioGroup label="Plan" name="plan" options={[{ value: 'x', label: 'Off', disabled: true }, ...plans]} value="z" />
  </>))
  expect(chosen(container)).toEqual([])
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(focused()).toBe('Alpha')
  await save()
  expect(entries).toEqual([[]])
})

// The boundary "every answer disabled, or a group with no options"
test.each([
  ['every answer disabled', plans.map((plan) => ({ ...plan, disabled: true }))],
  ['no options', []],
])('a group with %s shows its label and message, and Tab passes it by', async (_, options) => {
  const container = mount(<>
    <button>Before</button>
    <RadioGroup label="Plan" options={options} error="No plan is open" />
    <button>After</button>
  </>)
  const group = within(container).getByRole('radiogroup', { name: 'Plan' })
  expect(within(group).getByText('Plan')).toBeVisible()
  expect(within(group).getByText('No plan is open')).toBeVisible()
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(focused()).toBe('After')
})

// The boundary "the chosen answer disabled by the app"
test('a chosen answer the app disables stays chosen and muted, and the arrow keys skip it', async () => {
  const container = mount(<>
    <button>Before</button>
    <RadioGroup label="Plan" options={[plans[0], { ...plans[1], disabled: true }, plans[2]]} defaultValue="b" />
  </>)
  const beta = parts(container, 'Beta')
  expect(chosen(container)).toEqual(['Beta'])
  expect(getComputedStyle(beta.row).opacity).toBe('0.45')
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(focused()).toBe('Alpha')
  expect(chosen(container)).toEqual(['Beta'])
  await userEvent.keyboard('{ArrowDown}')
  expect(focused()).toBe('Gamma')
  expect(chosen(container)).toEqual(['Gamma'])
  await userEvent.keyboard('{ArrowUp}')
  expect(focused()).toBe('Alpha')
})

test('circle, dot, hover, focus, labels, spacing and the error follow the active theme in light and dark', async () => {
  const view = (theme: Theme, mode: Mode) => <ThemeProvider theme={theme} mode={mode}>
    <div className="flex flex-col gap-3">
      <button>Before</button>
      <RadioGroup label="Fresh" options={[{ value: 'f', label: 'Pick' }]} />
      <RadioGroup label="Plan" options={plans} defaultValue="b" />
      <RadioGroup label="Required" options={[{ value: 'x', label: 'Yes' }, { value: 'y', label: 'No' }]} defaultValue="y" error="Pick another" />
    </div>
  </ThemeProvider>
  const container = mount(view('purple', 'light'))
  const fresh = parts(container, 'Pick')
  const off = parts(container, 'Alpha')
  const on = parts(container, 'Beta')
  const plan = within(container).getByRole('radiogroup', { name: 'Plan' })
  const required = within(container).getByRole('radiogroup', { name: 'Required' })
  const invalidOff = parts(container, 'Yes')
  const invalidOn = parts(container, 'No')
  const colour = (token: string) => computed('color', `var(${token})`)
  const border = (element: Element) => getComputedStyle(element).borderTopColor
  const shadows = (element: Element) => {
    const value = getComputedStyle(element).boxShadow
    return value === 'none' ? [] : castShadows(value)
  }
  for (const theme of ['purple', 'blue', 'amber'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      rerender(view(theme, mode))
      within(container).getByRole('button', { name: 'Before' }).focus()
      await userEvent.unhover(off.circle)
      for (const { circle, text } of [off, on]) {
        const rect = circle.getBoundingClientRect()
        const label = text.getBoundingClientRect()
        const style = getComputedStyle(circle)
        // radio-group::REQ-002/AC-01: a circle
        expect([rect.width, rect.height, style.borderTopWidth, parseFloat(style.borderTopLeftRadius) >= 8]).toEqual([16, 16, '1px', true])
        // radio-group::REQ-002/AC-03
        expect([getComputedStyle(text).fontSize, getComputedStyle(text).color]).toEqual(['12.5px', colour('--foreground')])
        expect(label.left - rect.right).toBe(8)
        expect(Math.abs(rect.top + 8 - (label.top + parseFloat(getComputedStyle(text).lineHeight) / 2))).toBeLessThan(0.5)
        // components::REQ-001/AC-04
        expect(style.transitionDuration).toBe('0s')
      }
      // radio-group::REQ-002/AC-01
      expect([getComputedStyle(off.circle).backgroundColor, border(off.circle)]).toEqual([colour('--card'), colour('--input')])
      expect(off.circle.firstElementChild).toBeNull()
      expect([getComputedStyle(on.circle).backgroundColor, border(on.circle)]).toEqual([colour('--card'), colour('--primary')])
      const dot = on.circle.firstElementChild
      if (!dot) throw new Error('the chosen circle draws no dot')
      const circleRect = on.circle.getBoundingClientRect()
      const dotRect = dot.getBoundingClientRect()
      expect([dotRect.width, dotRect.height, getComputedStyle(dot).backgroundColor, parseFloat(getComputedStyle(dot).borderTopLeftRadius) >= 3])
        .toEqual([8, 8, colour('--primary'), true])
      expect([dotRect.left + 4, dotRect.top + 4]).toEqual([circleRect.left + 8, circleRect.top + 8])
      // radio-group::REQ-002/AC-02, components::REQ-001/AC-01, selection-look::REQ-007: on an unchosen circle (the first
      // answer of a group with none chosen), then on a chosen one
      await userEvent.tab()
      expect(document.activeElement).toBe(fresh.circle)
      expect(keyboardFocus(fresh.circle)).toEqual(shownFocus())
      await userEvent.tab()
      expect(document.activeElement).toBe(on.circle)
      expect(keyboardFocus(on.circle)).toEqual(shownFocus())
      within(container).getByRole('button', { name: 'Before' }).focus()
      // radio-group::REQ-002/AC-01: under the pointer, on the circle or on its label
      for (const target of [off.circle, off.text]) {
        await userEvent.hover(target)
        expect(border(off.circle)).toBe(colour('--primary'))
      }
      await userEvent.unhover(off.text)
      // radio-group::REQ-002/AC-04, with text-field::REQ-003/AC-04's label and message
      const groupLabel = within(plan).getByText('Plan')
      expect([getComputedStyle(groupLabel).fontSize, getComputedStyle(groupLabel).fontWeight, getComputedStyle(groupLabel).color])
        .toEqual(['12.5px', '600', colour('--foreground')])
      const rows = ['Alpha', 'Beta', 'Gamma'].map((name) => parts(container, name).row.getBoundingClientRect())
      expect(rows[0].top - groupLabel.getBoundingClientRect().bottom).toBe(6)
      for (let i = 1; i < rows.length; i++) expect(rows[i].top - rows[i - 1].bottom).toBe(8)
      const message = within(required).getByText('Pick another')
      expect(message.getBoundingClientRect().top - invalidOn.row.getBoundingClientRect().bottom).toBe(6)
      expect([getComputedStyle(message).fontSize, getComputedStyle(message).color]).toEqual(['11px', colour('--error-foreground')])
      expect(getComputedStyle(within(required).getByText('Required')).color).toBe(colour('--foreground'))
      // radio-group::REQ-002/AC-05: under the pointer, on the circle or on its label, the error border thickens inside
      const thick = (element: Element) => [border(element), shadows(element), element.getBoundingClientRect().width]
      expect(thick(invalidOff.circle)).toEqual([colour('--error-foreground'), [], 16])
      for (const target of [invalidOff.circle, invalidOff.text]) {
        await userEvent.hover(target)
        expect(thick(invalidOff.circle)).toEqual([colour('--error-foreground'), [computed('box-shadow', 'inset 0 0 0 1px var(--error-foreground)')], 16])
      }
      await userEvent.hover(invalidOn.text)
      expect(thick(invalidOn.circle)).toEqual([colour('--primary'), [], 16])
      await userEvent.unhover(invalidOn.text)
    }
  }
})

// components::REQ-001/AC-01: pointer focus shows no outline
test('a click on a circle or on its label focuses it without an outline', async () => {
  const container = mount(<RadioGroup label="Plan" options={plans} />)
  const alpha = parts(container, 'Alpha')
  const beta = parts(container, 'Beta')
  await userEvent.click(alpha.circle)
  expect(document.activeElement).toBe(alpha.circle)
  expect(getComputedStyle(alpha.circle).outlineStyle).toBe('none')
  await userEvent.click(beta.text)
  expect(document.activeElement).toBe(beta.circle)
  expect(getComputedStyle(beta.circle).outlineStyle).toBe('none')
})
