// slider::REQ-001, slider::REQ-002 and the boundaries of slider, with the shared focus, disabled and motion rules of
// components::REQ-001 and the glass glow of selection-look::REQ-007, on the Slider rendered from the kit's entry
import { Slider, ThemeProvider, type Mode, type Theme } from '@aloong-planet/ui'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import '../.storybook/preview'
import { colour, computed, still } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { keyboardFocus, shownFocus } from './support/focus'
import { submitted } from './support/form'
import { mount, rerender, unmount } from './support/mount'

declare module 'vitest/browser' {
  interface BrowserCommands {
    dragThumb(label: string, offsets: number[], release: boolean): Promise<void>
    releasePointer(): Promise<void>
  }
}

afterEach(() => {
  unmount()
  vi.restoreAllMocks()
})

// The shadows a thumb draws, and those of a token
const shadowOf = (thumb: Element) => castShadows(getComputedStyle(thumb).boxShadow)
const shadow = (token: string) => castShadows(computed('box-shadow', `var(${token})`))

const percent = (value: number) => `${value}%`
const dollars = (value: number) => `$${value}`
const span = ([low, high]: [number, number]) => `$${low} to $${high}`
const priceThumbs: [string, string] = ['Lowest price', 'Highest price']

// Mounts a slider and waits for its thumbs: Base UI shows the thumbs once it has measured them, for
// `thumbAlignment="edge"`
async function show(story: React.ReactElement) {
  const container = mount(story)
  await within(container).findAllByRole('slider')
  return container
}

// The thumbs' inputs, which carry the slider role, the value and the name
const inputs = (container: HTMLElement) => within(container).getAllByRole<HTMLInputElement>('slider')
const valuesOf = (container: HTMLElement) => inputs(container).map((input) => Number(input.getAttribute('aria-valuenow')))
// The thumb drawn around an input
const thumbOf = (input: HTMLElement) => {
  const thumb = input.parentElement
  if (!thumb) throw new Error('the input has no thumb')
  return thumb
}
// The row the track and the thumbs stand in, and the track
const controlOf = (container: HTMLElement) => {
  const control = thumbOf(inputs(container)[0]).parentElement
  if (!control) throw new Error('the thumb has no control')
  return control
}
const trackOf = (container: HTMLElement) => {
  const track = controlOf(container).firstElementChild
  if (!track) throw new Error('the control has no track')
  return track as HTMLElement
}
// The point on the track at a fraction of the way from min to max: the thumbs' centres run 7px in from each end
function pointAt(container: HTMLElement, fraction: number) {
  const rect = controlOf(container).getBoundingClientRect()
  return { x: rect.left + 7 + (rect.width - 14) * fraction, y: rect.top + rect.height / 2 }
}
// A drag from a thumb's centre to a point, moving in steps as a hand does
async function drag(input: HTMLElement, to: { x: number; y: number }) {
  await userEvent.dragAndDrop(thumbOf(input), document.documentElement, { targetPosition: to, steps: 8 })
}

test('one thumb is named by the label and announced by the app\'s text, which shows at the end of the label\'s line', async () => {
  const container = await show(<Slider label="Volume" formatValue={percent} defaultValue={40} />)
  const [input] = inputs(container)
  expect(input).toHaveAccessibleName('Volume')
  expect(input.getAttribute('aria-valuetext')).toBe('40%')
  const label = within(container).getByText('Volume')
  const value = within(container).getByText('40%')
  expect(label.getBoundingClientRect().bottom).toBeLessThanOrEqual(trackOf(container).getBoundingClientRect().top)
  expect(value.getBoundingClientRect().right).toBe(trackOf(container).getBoundingClientRect().right)
  expect(Math.round(value.getBoundingClientRect().bottom)).toBe(Math.round(label.getBoundingClientRect().bottom))
})

test('a range shows the app\'s range text, and each thumb is named by the app and announced by its own value', async () => {
  const container = await show(<Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[20, 80]} />)
  expect(within(container).getByText('$20 to $80')).toBeVisible()
  const [low, high] = inputs(container)
  expect([low, high]).toEqual([within(container).getByRole('slider', { name: 'Lowest price' }), within(container).getByRole('slider', { name: 'Highest price' })])
  expect([low.getAttribute('aria-valuetext'), high.getAttribute('aria-valuetext')]).toEqual(['$20', '$80'])
})

test('a controlled slider shows the app\'s value and reports a move without making it; an initial value only starts it', async () => {
  const reports: number[] = []
  const view = (value: number) => <Slider label="Volume" formatValue={percent} value={value} onValueChange={(next) => reports.push(next)} />
  const container = await show(view(40))
  inputs(container)[0].focus()
  await userEvent.keyboard('{ArrowRight}')
  expect(reports).toEqual([41])
  expect(valuesOf(container)).toEqual([40])
  rerender(view(70))
  expect(valuesOf(container)).toEqual([70])
  expect(within(container).getByText('70%')).toBeVisible()
  unmount()
  const own = await show(<Slider label="Volume" formatValue={percent} defaultValue={40} />)
  inputs(own)[0].focus()
  await userEvent.keyboard('{ArrowRight}')
  expect(valuesOf(own)).toEqual([41])
  expect(within(own).getByText('41%')).toBeVisible()
})

// slider::REQ-001/AC-05, with slider::REQ-001/AC-03's bounds and steps
test.each([
  ['{ArrowRight}', 25], ['{ArrowUp}', 25], ['{ArrowLeft}', 15], ['{ArrowDown}', 15],
  ['{PageUp}', 50], ['{PageDown}', 10], ['{Home}', 10], ['{End}', 50],
] as const)('%s moves the thumb as named, held to min plus whole steps within the bounds, and reports once to each callback', async (key, expected) => {
  const changes: number[] = []
  const commits: number[] = []
  const container = await show(<Slider label="Volume" formatValue={percent} defaultValue={20} min={10} max={50} step={5} onValueChange={(value) => changes.push(value)} onValueCommit={(value) => commits.push(value)} />)
  inputs(container)[0].focus()
  await userEvent.keyboard(key)
  expect([changes, commits, valuesOf(container)]).toEqual([[expected], [expected], [expected]])
})

test('Page Up moves ten steps, whatever the step', async () => {
  const container = await show(<Slider label="Volume" formatValue={percent} defaultValue={0} max={99} step={3} />)
  inputs(container)[0].focus()
  await userEvent.keyboard('{PageUp}')
  expect(valuesOf(container)).toEqual([30])
})

test('dragging a thumb reports each value on the way and the final one once on release', async () => {
  const changes: number[] = []
  const commits: number[] = []
  const container = await show(<Slider label="Volume" formatValue={percent} defaultValue={20} onValueChange={(value) => changes.push(value)} onValueCommit={(value) => commits.push(value)} />)
  await drag(inputs(container)[0], pointAt(container, 0.6))
  expect(changes.length).toBeGreaterThan(1)
  expect(changes.every((value) => Number.isInteger(value) && value >= 20 && value <= 60)).toBe(true)
  expect(changes.at(-1)).toBe(60)
  expect(commits).toEqual([60])
  expect(valuesOf(container)).toEqual([60])
})

test('a press on a range\'s track moves the nearer thumb there and reports the pair', async () => {
  const changes: [number, number][] = []
  const commits: [number, number][] = []
  const container = await show(<Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[20, 80]} onValueChange={(value) => changes.push(value)} onValueCommit={(value) => commits.push(value)} />)
  const at = pointAt(container, 0.7)
  const rect = trackOf(container).getBoundingClientRect()
  await userEvent.click(trackOf(container), { position: { x: at.x - rect.left, y: rect.height / 2 } })
  expect(valuesOf(container)).toEqual([20, 70])
  expect(changes).toEqual([[20, 70]])
  expect(commits).toEqual([[20, 70]])
})

test('a range\'s thumbs stop where they meet, by the keys', async () => {
  const container = await show(<Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[48, 50]} />)
  inputs(container)[0].focus()
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
  expect(valuesOf(container)).toEqual([50, 50])
  await userEvent.keyboard('{End}')
  expect(valuesOf(container)).toEqual([50, 50])
})

test.each([
  ['the upper thumb past the lower', 1, 0.2, [40, 40]],
  ['the lower thumb past the upper', 0, 0.9, [60, 60]],
] as const)('a drag of %s stops it where they meet', async (_, index, to, expected) => {
  const container = await show(<Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[40, 60]} />)
  await drag(inputs(container)[index], pointAt(container, to))
  expect(valuesOf(container)).toEqual(expected)
})

test.each([
  ['one thumb', <Slider label="Volume" name="volume" formatValue={percent} defaultValue={40} />, [['volume', '40']]],
  ['a range', <Slider label="Price" name="price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[20, 80]} />, [['price', '20'], ['price', '80']]],
])('a named slider with %s submits its value in order', async (_, slider, expected) => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(slider))
  await within(container).findAllByRole('slider')
  await save()
  expect(entries).toEqual([expected])
})

// slider::REQ-001/AC-08 with a form reset (slider, Failure modes and boundaries): a slider left to itself goes back to
// its `defaultValue`, by the reset button or the form's `reset()`, at once, as the browser's own inputs do, and stays
// there when it renders again; a slider holding the app's value keeps showing it; neither reports the reset
const resetBy = {
  button: (container: HTMLElement) => userEvent.click(within(container).getByRole('button', { name: 'Reset' })),
  script: (container: HTMLElement) => { container.querySelector('form')?.reset() },
}
test.each([
  ['one thumb left to itself goes back to its start', { name: 'volume', formatValue: percent, defaultValue: 40 }, 'button', [40], '40%', [['volume', '40']]],
  ['a range left to itself goes back to its start', { name: 'price', formatValue: dollars, formatRange: span, thumbLabels: priceThumbs, defaultValue: [20, 80] }, 'script', [20, 80], '$20 to $80', [['price', '20'], ['price', '80']]],
  ['one thumb holding the app\'s value keeps it', { name: 'volume', formatValue: percent, value: 40 }, 'button', [42], '42%', [['volume', '42']]],
] as const)('on a form reset, a slider with %s, unreported', async (_, props, by, values, text, expected) => {
  const reports: unknown[] = []
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  // The app's value, which the app moves on to 42 for a slider holding it
  const view = (held?: number) => form(<>
    <Slider {...({ ...props, ...(held === undefined ? {} : { value: held }) } as React.ComponentProps<typeof Slider>)} label="Level" onValueChange={(next) => reports.push(['change', next])} onValueCommit={(next) => reports.push(['commit', next])} />
    <button type="reset">Reset</button>
  </>)
  rerender(view())
  await within(container).findAllByRole('slider')
  // Each thumb moves two steps inwards: the first up, the second down
  const moves = ['{ArrowRight}{ArrowRight}', '{ArrowLeft}{ArrowLeft}']
  for (const [index, input] of inputs(container).entries()) {
    input.focus()
    await userEvent.keyboard(moves[index])
  }
  const held = 'value' in props ? 42 : undefined
  rerender(view(held))
  const moved = [...reports]
  await resetBy[by](container)
  // The label's line: the label and the app's text
  const line = () => within(container).getByText('Level').parentElement?.textContent
  // What the slider shows and what its form holds as soon as the reset has run, as the browser's own inputs do
  const sent = () => [...new FormData(container.querySelector('form') ?? undefined)]
  expect({ values: valuesOf(container), line: line(), sent: sent() }).toEqual({ values, line: `Level${text}`, sent: expected })
  rerender(view(held))
  await save()
  expect({ rendered: valuesOf(container), entries, unreported: reports.length === moved.length && moved.length > 0 })
    .toEqual({ rendered: values, entries: [expected], unreported: true })
})

// slider, Failure modes and boundaries: a reset the app cancels leaves the slider where the person moved it, as it
// leaves the browser's own inputs
test('a form reset the app cancels leaves a slider left to itself where it was moved', async () => {
  const entries: [string, FormDataEntryValue][][] = []
  const container = mount(<form onReset={(event) => event.preventDefault()} onSubmit={(event) => { event.preventDefault(); entries.push([...new FormData(event.currentTarget)]) }}>
    <Slider label="Level" name="volume" formatValue={percent} defaultValue={40} />
    <button type="reset">Reset</button>
    <button type="submit">Save</button>
  </form>)
  await within(container).findAllByRole('slider')
  inputs(container)[0].focus()
  await userEvent.keyboard('{ArrowRight}{ArrowRight}')
  await userEvent.click(within(container).getByRole('button', { name: 'Reset' }))
  await userEvent.click(within(container).getByRole('button', { name: 'Save' }))
  expect({ values: valuesOf(container), entries }).toEqual({ values: [42], entries: [[['volume', '42']]] })
})

test('a disabled slider is muted whole, Tab passes it, and neither the keys nor the pointer move it', async () => {
  const reports: number[] = []
  const container = await show(<>
    <button>Before</button>
    <Slider label="Volume" formatValue={percent} defaultValue={40} disabled onValueChange={(value) => reports.push(value)} />
    <button>After</button>
  </>)
  const root = within(container).getByText('Volume').parentElement?.parentElement
  if (!root) throw new Error('the label has no slider around it')
  expect(getComputedStyle(root).opacity).toBe('0.45')
  within(container).getByRole('button', { name: 'Before' }).focus()
  await userEvent.tab()
  expect(document.activeElement).toBe(within(container).getByRole('button', { name: 'After' }))
  inputs(container)[0].focus()
  await userEvent.keyboard('{ArrowRight}')
  // The pointer passes through the slider to what lies under it
  expect(getComputedStyle(root).pointerEvents).toBe('none')
  const { x, y } = pointAt(container, 0.4)
  expect(root.contains(document.elementFromPoint(x, y))).toBe(false)
  expect(reports).toEqual([])
  expect(valuesOf(container)).toEqual([40])
})

test('the track spans the width the class name gives, and without one the width of its container', async () => {
  const container = await show(<div style={{ width: 300 }}><Slider label="Volume" formatValue={percent} defaultValue={40} className="w-60" /></div>)
  expect(trackOf(container).getBoundingClientRect().width).toBe(240)
  rerender(<div style={{ width: 300 }}><Slider label="Volume" formatValue={percent} defaultValue={40} /></div>)
  expect(trackOf(container).getBoundingClientRect().width).toBe(300)
})

// slider::REQ-002/AC-05
test('a press within 8px of a thumb\'s edge grabs the thumb rather than moving it', async () => {
  const reports: number[] = []
  const container = await show(<div style={{ width: 300 }}><Slider label="Volume" formatValue={percent} defaultValue={50} onValueChange={(value) => reports.push(value)} /></div>)
  const thumb = thumbOf(inputs(container)[0]).getBoundingClientRect()
  const control = controlOf(container).getBoundingClientRect()
  await userEvent.click(controlOf(container), { position: { x: thumb.right + 7.5 - control.left, y: control.height / 2 } })
  expect(reports).toEqual([])
  expect(valuesOf(container)).toEqual([50])
})

test('the label, the value, the track and the thumbs follow the active theme in light and dark', async () => {
  const view = (theme: Theme, mode: Mode) => <ThemeProvider theme={theme} mode={mode}>
    <div style={{ width: 320 }}>
      <button>Before</button>
      <Slider label="Volume" formatValue={percent} defaultValue={40} />
      <Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[0, 100]} />
    </div>
  </ThemeProvider>
  const container = await show(view('purple', 'light'))
  const [volume, low, high] = inputs(container)
  for (const theme of ['purple', 'blue', 'amber', 'green'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      rerender(view(theme, mode))
      within(container).getByRole('button', { name: 'Before' }).focus()
      // slider::REQ-002/AC-01
      const label = within(container).getByText('Volume')
      const value = within(container).getByText('40%')
      expect([getComputedStyle(label).fontSize, getComputedStyle(label).fontWeight, getComputedStyle(label).color])
        .toEqual(['12.5px', '500', colour('--muted-foreground')])
      expect([getComputedStyle(value).fontSize, getComputedStyle(value).color]).toEqual(['12.5px', colour('--muted-foreground')])
      const track = thumbOf(volume).parentElement?.firstElementChild as HTMLElement
      const line = label.getBoundingClientRect()
      expect(track.getBoundingClientRect().top - line.bottom).toBe(8)
      // slider::REQ-002/AC-02: the unfilled track in --track, the part up to the thumb in --mark
      const trackStyle = getComputedStyle(track)
      expect([track.getBoundingClientRect().height, trackStyle.backgroundColor, parseFloat(trackStyle.borderTopLeftRadius) >= 2])
        .toEqual([4, colour('--track'), true])
      const indicator = track.firstElementChild as HTMLElement
      expect(getComputedStyle(indicator).backgroundColor).toBe(colour('--mark'))
      expect(indicator.getBoundingClientRect().left).toBe(track.getBoundingClientRect().left)
      // slider::REQ-002/AC-03: 14px circles centred on the track at their value, inside its ends at min and max
      for (const input of [volume, low, high]) {
        const thumb = thumbOf(input)
        const style = getComputedStyle(thumb)
        const rect = thumb.getBoundingClientRect()
        const own = thumb.parentElement?.firstElementChild?.getBoundingClientRect()
        if (!own) throw new Error('the thumb stands by no track')
        expect([rect.width, rect.height, style.borderTopWidth, style.borderTopColor, style.backgroundColor, parseFloat(style.borderTopLeftRadius) >= 7])
          .toEqual([14, 14, '1px', colour('--knob-border'), colour('--knob'), true])
        expect(Math.abs(rect.top + 7 - (own.top + 2))).toBeLessThan(0.5)
        // components::REQ-001/AC-04
        expect(still(thumb)).toBe(true)
      }
      const ends = thumbOf(low).parentElement?.firstElementChild?.getBoundingClientRect()
      if (!ends) throw new Error('the range has no track')
      expect([thumbOf(low).getBoundingClientRect().left, thumbOf(high).getBoundingClientRect().right]).toEqual([ends.left, ends.right])
      // slider::REQ-002/AC-03: its shadow under the pointer
      await userEvent.hover(thumbOf(volume))
      expect(shadowOf(thumbOf(volume))).toEqual(shadow('--shadow-knob-hover'))
      await userEvent.unhover(thumbOf(volume))
      expect(shadowOf(thumbOf(volume))).toEqual(shadow('--shadow-knob'))
      // slider::REQ-002/AC-04, components::REQ-001/AC-01, selection-look::REQ-007
      await userEvent.tab()
      expect(document.activeElement).toBe(volume)
      expect(keyboardFocus(thumbOf(volume))).toEqual(shownFocus())
    }
  }
})

// components::REQ-001/AC-01: pointer focus shows no outline
test('a press on a thumb focuses it without an outline', async () => {
  const container = await show(<Slider label="Volume" formatValue={percent} defaultValue={40} />)
  const [input] = inputs(container)
  await userEvent.click(thumbOf(input))
  expect(document.activeElement).toBe(input)
  expect(getComputedStyle(thumbOf(input)).outlineStyle).toBe('none')
})

// slider::REQ-002/AC-03: its shadow while dragged, read with the pointer held 60px past the track's end, off the thumb,
// which stops at max, so that the shadow under the pointer plays no part
test('a thumb keeps its shadow under the pointer while it is dragged, with the pointer off it', async () => {
  const container = await show(<Slider label="Volume" formatValue={percent} defaultValue={40} />)
  const thumb = thumbOf(inputs(container)[0])
  const from = thumb.getBoundingClientRect()
  const past = controlOf(container).getBoundingClientRect().right + 60 - (from.left + from.width / 2)
  try {
    await commands.dragThumb('Volume', [past], false)
    expect([valuesOf(container), thumb.matches(':hover'), shadowOf(thumb)]).toEqual([[100], false, shadow('--shadow-knob-hover')])
  } finally {
    await commands.releasePointer()
  }
  expect(shadowOf(thumb)).toEqual(shadow('--shadow-knob'))
})

// The boundary "A value outside the bounds, a range whose first value exceeds its second, or min not below max"
test.each([
  ['a value above max', () => <Slider label="Volume" formatValue={percent} value={150} />, [100], 'Volume', '150'],
  ['a range in reverse', () => <Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} value={[80, 20]} />, [20, 80], 'Price', '[80,20]'],
  ['min not below max', () => <Slider label="Volume" formatValue={percent} value={30} min={50} max={50} />, [50], 'Volume', '30'],
] as const)('%s is drawn held within the bounds and warns once a render, naming the label and the value', async (_, slider, drawn, label, value) => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const container = await show(slider())
  expect(valuesOf(container)).toEqual(drawn)
  expect(warn).toHaveBeenCalledTimes(1)
  expect(String(warn.mock.calls[0][0])).toContain(`"${label}"`)
  expect(String(warn.mock.calls[0][0])).toContain(value)
  rerender(slider())
  expect(warn).toHaveBeenCalledTimes(2)
})

test('the first move from a value held within the bounds reports a value within them', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const reports: unknown[] = []
  const single = await show(<Slider label="Volume" formatValue={percent} value={150} onValueChange={(value) => reports.push(value)} />)
  inputs(single)[0].focus()
  await userEvent.keyboard('{ArrowLeft}')
  unmount()
  const range = await show(<Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} value={[80, 20]} onValueChange={(value) => reports.push(value)} />)
  inputs(range)[0].focus()
  await userEvent.keyboard('{ArrowRight}')
  unmount()
  const flat = await show(<Slider label="Volume" formatValue={percent} value={30} min={50} max={50} onValueChange={(value) => reports.push(value)} />)
  inputs(flat)[0].focus()
  await userEvent.keyboard('{ArrowRight}')
  expect(reports).toEqual([99, [21, 80]])
})

// The boundary "A step that does not divide the span"
test('with a step that does not divide the span, End reaches the last step below max, and from there no key reports', async () => {
  const reports: number[] = []
  const commits: number[] = []
  const container = await show(<Slider label="Volume" formatValue={percent} defaultValue={0} max={10} step={3} onValueChange={(value) => reports.push(value)} onValueCommit={(value) => commits.push(value)} />)
  inputs(container)[0].focus()
  await userEvent.keyboard('{End}')
  await userEvent.keyboard('{End}{ArrowRight}')
  expect([reports, commits, valuesOf(container)]).toEqual([[9], [9], [9]])
})

// slider::REQ-001/AC-03 with a fractional step: every value is a whole number of steps, written as the step writes it
test('with a fractional step, the keys reach the last step as the step writes it, and the value submitted agrees', async () => {
  const reports: number[] = []
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<Slider label="Volume" name="volume" formatValue={(value) => `level ${value}`} defaultValue={0} max={0.9} step={0.3} onValueChange={(value) => reports.push(value)} />))
  await within(container).findAllByRole('slider')
  inputs(container)[0].focus()
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{Home}{End}')
  expect([reports, within(container).getByText(/^level/).textContent]).toEqual([[0.3, 0.6, 0.9, 0, 0.9], 'level 0.9'])
  await save()
  expect(entries).toEqual([[['volume', '0.9']]])
})

// The boundary "Two thumbs at the same value"
test.each([
  ['towards max', 0.8, [50, 80]],
  ['towards min', 0.2, [20, 50]],
] as const)('from two thumbs at one value, a drag %s moves the thumb on that side', async (_, to, expected) => {
  const container = await show(<Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[50, 50]} />)
  const thumb = thumbOf(inputs(container)[1])
  const rect = thumb.getBoundingClientRect()
  await userEvent.dragAndDrop(thumb, document.documentElement, {
    sourcePosition: { x: rect.width / 2, y: rect.height / 2 },
    targetPosition: pointAt(container, to),
    steps: 8,
  })
  expect(valuesOf(container)).toEqual(expected)
})

test.each([
  ['towards min', 0.2, [20, 50]],
  ['towards max', 0.8, [50, 80]],
] as const)('from two thumbs at one value, a press on the track %s moves the thumb on that side there', async (_, at, expected) => {
  const changes: [number, number][] = []
  const container = await show(<Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[50, 50]} onValueChange={(value) => changes.push(value)} />)
  const point = pointAt(container, at)
  const rect = trackOf(container).getBoundingClientRect()
  await userEvent.click(trackOf(container), { position: { x: point.x - rect.left, y: rect.height / 2 } })
  expect([valuesOf(container), changes]).toEqual([expected, [expected]])
})

// slider::REQ-001/AC-06: the thumbs trade places only as a drag leaves one value; the moved thumb then stops at the other
test('from two thumbs at one value, a drag out and back stops the moved thumb at the other', async () => {
  const commits: [number, number][] = []
  const container = await show(<Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} defaultValue={[50, 50]} onValueCommit={(value) => commits.push(value)} />)
  const from = pointAt(container, 0.5).x
  await commands.dragThumb('Highest price', [pointAt(container, 0.8).x - from, pointAt(container, 0.2).x - from], true)
  expect([valuesOf(container), commits]).toEqual([[50, 50], [[50, 50]]])
})
