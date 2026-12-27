// The BarChart (the charts spec) on a page, under a real pointer and keyboard: Playwright's, which the browser treats as
// the user's. The amounts are chosen so that every size comes out by hand: the bars' area is 200 by 100px with four
// places of 50px, and the tallest bar is 200. What is worked out from the amounts alone (the axis' amounts, the smallest
// heights, which category labels are left out) is checked in packages/ui/tests/bar-layout.test.ts.
//
// Gap: what a screen reader says. The text it is given to announce is read here; that it announces it has to be heard.
import { BarChart, Drawer, type BarChartDatum, type BarChartProps } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { StrictMode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cdp, page, userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/charts-bar-chart.stories'
import { computed } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { frames } from '../stories/support/frames'
import { mount, rerender, unmount } from './support/mount'

const { InScrollingArea, LongNames } = composeStories(stories, preview)

const viewport = { width: 900, height: 700 }

beforeEach(() => page.viewport(viewport.width, viewport.height))

afterEach(async () => {
  unmount()
  window.scrollTo(0, 0)
  // Off the place the next test's chart takes
  await userEvent.hover(document.body, { position: { x: 1, y: viewport.height - 2 } })
})

type Room = BarChartDatum & { floor: number }

const rooms: Room[] = [
  { key: 'a', floor: 1, values: { x: 150, y: 50 } },
  { key: 'b', floor: 2, values: { x: 50 } },
  { key: 'c', floor: 3, values: {} },
  { key: 'd', floor: 4, values: { x: 100, y: 20 }, hatched: { x: 50, y: 20 } },
]

const props: BarChartProps<Room> = {
  label: 'Use by room',
  data: rooms,
  series: [
    { id: 'x', label: 'Lights', color: 'rgb(10, 20, 30)' },
    { id: 'y', label: 'Heat', color: 'rgb(200, 100, 0)' },
  ],
  categoryLabel: ({ key }) => key,
  formatValue: (amount) => `${amount}°`,
  tooltip: { title: ({ key, floor }) => `Room ${key}, floor ${floor}` },
  height: 100,
}

// 32px for the value axis and 200 for the bars, with room above for a tooltip
const chart = (changes: Partial<BarChartProps<Room>> = {}, style: React.CSSProperties = {}) => (
  <div style={{ width: 232, margin: '160px 0 0 300px', ...style }}>
    <BarChart {...props} {...changes} />
  </div>
)

// With room above for a tooltip
const scrolling = (
  <div style={{ paddingTop: 200 }}>
    <InScrollingArea />
  </div>
)

function only<T extends Element>(selector: string, scope: ParentNode = document): T {
  const found = scope.querySelectorAll<T>(selector)
  if (found.length !== 1) throw new Error(`${found.length} elements for ${selector}`)
  return found[0]
}
const area = (canvas: ParentNode = document) => only<HTMLElement>('[role="application"]', canvas)
const tooltips = () => [...document.querySelectorAll<HTMLElement>('[data-chart-tooltip]')]
const tooltip = () => only<HTMLElement>('[data-chart-tooltip]')
const title = () => tooltips().map((open) => open.firstElementChild?.textContent)
const announced = () => only<HTMLElement>('[role="status"]').textContent
const round = (value: number) => Math.round(value * 10) / 10

// A box from the bottom left corner of the bars' area
function inArea(element: Element) {
  const box = element.getBoundingClientRect()
  const ground = area().getBoundingClientRect()
  return { left: round(box.left - ground.left), bottom: round(ground.bottom - box.bottom), width: round(box.width), height: round(box.height) }
}

const segments = () =>
  [...document.querySelectorAll<SVGGElement>('[data-segment]')]
    .map((group) => ({ datum: Number(group.dataset.datum), id: group.dataset.segment, box: inArea(group.firstElementChild ?? group) }))
    .sort((one, other) => one.datum - other.datum || one.box.bottom - other.box.bottom)

// The pointer `x` from the left of the bars' area and `y` from its top
async function point(x: number, y: number) {
  await userEvent.hover(area(), { position: { x, y } })
  await frames(1)
}

// charts::REQ-001/AC-03, charts::REQ-002/AC-01, charts::REQ-002/AC-02, charts::REQ-002/AC-04, charts::REQ-002/AC-08: read
// in the very frame the chart is drawn in, so nothing is still on its way
test('the bars stand in equal places, as tall as their totals, their segments stacked in the order of the series', () => {
  mount(chart())
  const drawn = [
    { datum: 0, id: 'x', box: { left: 3.8, bottom: 0, width: 42.5, height: 75 } },
    { datum: 0, id: 'y', box: { left: 3.8, bottom: 75, width: 42.5, height: 25 } },
    { datum: 1, id: 'x', box: { left: 53.8, bottom: 0, width: 42.5, height: 25 } },
    { datum: 3, id: 'x', box: { left: 153.8, bottom: 0, width: 42.5, height: 50 } },
    { datum: 3, id: 'y', box: { left: 153.8, bottom: 50, width: 42.5, height: 10 } },
  ]
  expect(segments()).toEqual(drawn)
  expect(inArea(area())).toEqual({ left: 0, bottom: 0, width: 200, height: 100 })

  // The order is the app's, and a new one is drawn at once
  rerender(chart({ series: [...props.series].reverse() }))
  expect(segments().slice(0, 2)).toEqual([
    { datum: 0, id: 'y', box: { left: 3.8, bottom: 0, width: 42.5, height: 25 } },
    { datum: 0, id: 'x', box: { left: 3.8, bottom: 25, width: 42.5, height: 75 } },
  ])
  // A series the app shows again takes its own place, not the last one
  rerender(chart({ series: props.series.slice(1) }))
  rerender(chart())
  expect(segments()).toEqual(drawn)
  expect(document.getAnimations()).toEqual([])
})

// charts::REQ-001/AC-03. A flex item and a grid track are as wide as their content needs at the least.
test.each([
  { place: 'a flex item', style: { display: 'flex' } },
  { place: 'a grid track', style: { display: 'grid', gridTemplateColumns: '1fr' } },
])('the chart follows the width of its place, $place', async ({ style }) => {
  const canvas = mount(<div style={{ width: 232, ...style }}><div style={{ flex: 1 }}><BarChart {...props} /></div></div>)
  const place = canvas.firstElementChild as HTMLElement
  for (const { width, box } of [
    { width: 432, box: { left: 10, bottom: 0, width: 80, height: 75 } },
    { width: 232, box: { left: 3.8, bottom: 0, width: 42.5, height: 75 } },
  ]) {
    place.style.width = `${width}px`
    await expect.poll(() => segments().at(0)?.box).toEqual(box)
    expect(area().getBoundingClientRect().width).toBe(width - 32)
  }
})

// charts::REQ-002/AC-03, with the edges of the 1px segment half way between two pixels: 7 of 176 is 3.5px of 88
test('a segment at the smallest height keeps it on the page, in a chart of the height it has by default', () => {
  mount(chart({ height: undefined, data: [{ key: 'm', floor: 1, values: { x: 176 } }, { key: 'n', floor: 2, values: { x: 6, y: 1 } }] }))
  expect(area().getBoundingClientRect().height).toBe(88)
  const heights = segments().map(({ box }) => box.height)
  expect([heights[0], heights[2]]).toEqual([88, 1])
})

// charts::REQ-002/AC-05, charts::REQ-002/AC-06, charts::CON-002
test('only the top of a bar is rounded, and the hatched part lies at the foot of its segment', () => {
  mount(chart())
  // Whether the corner of a segment, half a pixel in, is filled
  const filled = (datum: number, id: string, atTop: boolean) => {
    const path = only<SVGPathElement>(`[data-datum="${datum}"][data-segment="${id}"] > path:first-child`)
    const { x, y, height } = path.getBBox()
    return path.isPointInFill(new DOMPoint(x + 0.2, atTop ? y + 0.2 : y + height - 0.2))
  }
  expect({
    top: filled(0, 'y', true),
    underTop: filled(0, 'y', false),
    lower: [filled(0, 'x', true), filled(0, 'x', false)],
    onlyOne: [filled(1, 'x', true), filled(1, 'x', false)],
  }).toEqual({ top: false, underTop: true, lower: [true, true], onlyOne: [false, true] })

  const hatched = [...document.querySelectorAll('[data-hatched]')].map((part) => inArea(part))
  expect(hatched).toEqual([
    { left: 153.8, bottom: 0, width: 42.5, height: 25 },
    { left: 153.8, bottom: 50, width: 42.5, height: 10 },
  ])
  const stripe = getComputedStyle(only('pattern rect'))
  expect([stripe.fill, stripe.fillOpacity]).toEqual([computed('color', 'var(--card)'), '0.45'])
  const pattern = only<SVGPatternElement>('pattern')
  expect(pattern.patternTransform.baseVal.getItem(0).angle).toBe(-45)
  expect([...document.querySelectorAll('[data-hatched]')].map((part) => getComputedStyle(part).fill)).toEqual(Array(2).fill(`url("#${pattern.id}")`))
  const colour = (id: string) => getComputedStyle(only(`[data-datum="0"][data-segment="${id}"] > path`)).fill
  expect([colour('x'), colour('y')]).toEqual(['rgb(10, 20, 30)', 'rgb(200, 100, 0)'])
})

// charts::REQ-002/AC-03: the chart is as wide as before, so nothing but the ratio tells it of the change. Chromium's
// emulation sets the ratio without telling the page, as a real zoom does, so the test tells the queries on it.
test('the bars are drawn on whole device pixels again after a zoom', async () => {
  const edges = () =>
    [...document.querySelectorAll<SVGPathElement>('[data-segment] > path:first-child')].flatMap((path) => {
      const { y, height } = path.getBBox()
      return [y, y + height]
    })
  const offPixels = () => edges().filter((edge) => Math.abs(edge * 1.5 - Math.round(edge * 1.5)) > 0.01)
  const queries = vi.spyOn(window, 'matchMedia')
  mount(chart({ data: [{ key: 'a', floor: 1, values: { x: 100, y: 77 } }, { key: 'b', floor: 2, values: { x: 20, y: 0.01 } }] }))
  expect(offPixels()).not.toEqual([])
  try {
    await cdp().send('Emulation.setDeviceMetricsOverride', { width: 0, height: 0, deviceScaleFactor: 1.5, mobile: false })
    await expect.poll(() => devicePixelRatio).toBe(1.5)
    for (const { value } of queries.mock.results.filter((_, i) => queries.mock.calls[i][0].includes('resolution'))) {
      (value as MediaQueryList).dispatchEvent(new Event('change'))
    }
    await expect.poll(offPixels).toEqual([])
    // The smallest height is 2 of them
    expect(only<SVGPathElement>('[data-datum="1"][data-segment="y"] > path').getBBox().height).toBeCloseTo(4 / 3, 3)
  } finally {
    queries.mockRestore()
    await cdp().send('Emulation.clearDeviceMetricsOverride')
  }
})

const valueLabels = () => [...document.querySelectorAll<SVGTextElement>('[data-value-label]')]
const gridLines = () => [...document.querySelectorAll<SVGLineElement>('.recharts-cartesian-grid-horizontal line')]

// charts::REQ-003/AC-01, charts::REQ-003/AC-03. The line of 50 stands where the bar of 50 ends, and so on.
test('each amount on the value axis has its line at the height a bar of that amount reaches', () => {
  mount(chart())
  const ground = area().getBoundingClientRect()
  const heights = [0, 25, 50, 75, 100]
  expect(valueLabels().map((label) => label.textContent)).toEqual(['0°', '50°', '100°', '150°', '200°'])
  expect(gridLines().map((line) => inArea(line)).map(({ left, bottom, width }) => ({ left, bottom, width }))).toEqual(
    heights.map((bottom) => ({ left: 0, bottom, width: 200 })),
  )
  valueLabels().forEach((label, i) => {
    const box = label.getBoundingClientRect()
    expect(ground.left - box.right).toBeCloseTo(6, 0)
    expect(Math.abs(ground.bottom - (box.top + box.bottom) / 2 - heights[i])).toBeLessThan(2)
  })
  const line = getComputedStyle(gridLines()[1])
  const label = getComputedStyle(valueLabels()[1])
  expect([line.stroke, line.strokeWidth, label.fill, label.fontSize]).toEqual([
    computed('color', 'var(--line)'),
    '1px',
    computed('color', 'var(--muted-foreground)'),
    '11px',
  ])
  expect(line.strokeDasharray).not.toBe('none')
  // Behind the bars: an element later in the drawing covers one before it
  expect(gridLines()[4].compareDocumentPosition(only('[data-datum="0"][data-segment="x"]')) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0)
})

// charts::REQ-003/AC-02: what the amounts of the whole chart have to do with the step
test('a chart of small counts labels no fractions, and one of fractions does', () => {
  const upTo = (amount: number) => chart({ data: [{ key: 'a', floor: 1, values: { x: 2 } }, { key: 'b', floor: 2, values: { x: amount } }] })
  mount(upTo(1))
  expect(valueLabels().map((label) => label.textContent)).toEqual(['0°', '1°', '2°'])
  rerender(upTo(1.5))
  expect(valueLabels().map((label) => label.textContent)).toEqual(['0°', '0.5°', '1°', '1.5°', '2°'])
})

// charts::REQ-003/AC-03, charts::REQ-004/AC-02: the text as the page around the chart has it drawn, also when that changes
test('the labels keep clear of one another and of the edge in widely spaced capitals', async () => {
  const canvas = mount(chart({ formatValue: (amount) => `${amount} kilowatt hours`, categoryLabel: ({ key }) => `room ${key}` }, { width: 400 }))
  const place = canvas.firstElementChild as HTMLElement
  const room = () => {
    const labels = [...document.querySelectorAll('[data-category-label]')].map((label) => label.getBoundingClientRect())
    return {
      left: Math.min(...valueLabels().map((label) => label.getBoundingClientRect().left)) - place.getBoundingClientRect().left,
      between: Math.min(...labels.slice(1).map((label, i) => label.left - labels[i].right)),
    }
  }
  const { left } = area().getBoundingClientRect()
  place.style.letterSpacing = '0.3em'
  place.style.textTransform = 'uppercase'
  await expect.poll(() => area().getBoundingClientRect().left).toBeGreaterThan(left + 20)
  expect(room().left).toBeGreaterThanOrEqual(-0.5)
  expect(room().between).toBeGreaterThanOrEqual(3.5)
})

// charts::REQ-003/AC-03. Web fonts come in parts by script: the part that draws these labels loads once they are drawn.
test('the value axis makes room for a font that loads late', async () => {
  const canvas = mount(chart({ formatValue: (amount) => `${amount} киловатт часов` }, { fontFamily: 'Late, sans-serif', width: 400 }))
  const before = area().getBoundingClientRect().left
  const monospaced = ['Courier New', 'Liberation Mono', 'DejaVu Sans Mono'].map((name) => `local("${name}")`).join(', ')
  const font = new FontFace('Late', monospaced, { unicodeRange: 'U+400-4FF' })
  document.fonts.add(font)
  try {
    await font.load()
    await expect.poll(() => area().getBoundingClientRect().left).toBeGreaterThan(before + 5)
    const edge = (canvas.firstElementChild as HTMLElement).getBoundingClientRect().left
    expect(Math.min(...valueLabels().map((label) => label.getBoundingClientRect().left))).toBeGreaterThanOrEqual(edge - 0.5)
  } finally {
    document.fonts.delete(font)
  }
})

// charts::REQ-003/AC-03, charts::REQ-003/AC-04
test('the value axis widens for a long label, and is bare when every total is 0', () => {
  const canvas = mount(chart({ formatValue: (amount) => `${amount} kilowatt hours` }))
  const edge = (canvas.firstElementChild as HTMLElement).getBoundingClientRect().left
  const boxes = valueLabels().map((label) => label.getBoundingClientRect())
  expect(Math.min(...boxes.map(({ left }) => left))).toBeGreaterThanOrEqual(edge)
  expect(area().getBoundingClientRect().left - Math.max(...boxes.map(({ right }) => right))).toBeCloseTo(6, 0)

  rerender(chart({ data: rooms.map((room) => ({ ...room, values: {} })) }))
  expect({ labels: valueLabels().length, lines: gridLines().length, bars: segments().length }).toEqual({ labels: 0, lines: 0, bars: 0 })
  expect(area().getBoundingClientRect().left - edge).toBe(32)
})

// charts::REQ-004/AC-01, charts::REQ-004/AC-02, charts::REQ-004/AC-03: the labels as the browser draws them
test('the category labels stand under their bars within the chart, written from the label before', () => {
  const labels = () => [...document.querySelectorAll('[data-category-label]')].map((label) => ({ text: label.textContent, box: label.getBoundingClientRect() }))
  const canvas = mount(chart({ categoryLabel: ({ key }, previous) => `${key} after ${previous?.key ?? 'none'}` }))
  const edge = (canvas.firstElementChild as HTMLElement).getBoundingClientRect()
  const ground = area().getBoundingClientRect()
  expect(labels().map(({ text }) => text)).toEqual(['a after none', 'c after a', 'd after c'])
  const [first, second] = labels()
  expect(second.box.left - first.box.right).toBeGreaterThanOrEqual(3.5)
  expect((second.box.left + second.box.right) / 2 - ground.left).toBeCloseTo(125, 0)
  expect(first.box.top).toBeGreaterThanOrEqual(ground.bottom)
  const { fill, fontSize } = getComputedStyle(only('[data-category-label="0"]'))
  expect([fill, fontSize]).toEqual([computed('color', 'var(--muted-foreground)'), '11px'])

  rerender(chart({ categoryLabel: ({ key }) => (key === 'd' ? 'The last of the rooms' : '') }))
  const [last, ...others] = labels()
  expect(others).toEqual([])
  expect(last.box.right).toBeLessThanOrEqual(edge.right + 0.5)
  expect(last.box.right).toBeGreaterThan(edge.right - 2)
})

// charts::REQ-001/AC-02, charts::REQ-005/AC-01, charts::REQ-005/AC-02, charts::REQ-005/AC-03, charts::REQ-005/AC-04,
// charts::REQ-005/AC-05: from the empty space at the top of the second bar's place
test('the pointer anywhere in a place shows what its bar holds, above the bar', async () => {
  mount(chart({
    tooltip: { ...props.tooltip, value: (amount, { floor }) => `${amount} watts up ${floor}`, note: ({ key }) => (key === 'd' ? 'Estimated' : undefined) },
  }))
  await point(52, 1)
  expect([...tooltip().children].map((line) => line.textContent)).toEqual(['Room b, floor 2', 'Lights 50 watts up 2'])
  const outline = only<HTMLElement>('[data-active-bar]')
  const { outlineWidth, outlineOffset, outlineColor, outlineStyle } = getComputedStyle(outline)
  expect({ ...inArea(outline), outline: [outlineWidth, outlineOffset, outlineStyle, outlineColor] }).toEqual({
    ...{ left: 53.8, bottom: 0, width: 42.5, height: 25 },
    outline: ['1px', '1px', 'solid', computed('color', 'var(--primary)')],
  })
  const box = tooltip().getBoundingClientRect()
  const ground = area().getBoundingClientRect()
  expect(Math.abs(ground.bottom - 25 - box.bottom - 6)).toBeLessThanOrEqual(0.5)
  expect(Math.abs((box.left + box.right) / 2 - (ground.left + 75))).toBeLessThanOrEqual(0.5)
  expect(tooltip().contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBe(false)
  const style = getComputedStyle(tooltip())
  expect({
    ground: style.backgroundColor,
    text: style.color,
    size: style.fontSize,
    corners: style.borderRadius,
    padding: style.padding,
    widest: style.maxWidth,
    shadow: castShadows(style.boxShadow),
    layer: style.zIndex,
  }).toEqual({
    ground: computed('color', 'var(--tooltip)'),
    text: computed('color', 'var(--tooltip-foreground)'),
    size: '12.5px',
    corners: '14px',
    padding: '6px 10px',
    widest: '440px',
    shadow: castShadows(computed('box-shadow', 'var(--shadow-tooltip)')),
    layer: '70',
  })

  // Each series above 0 in the order of the series, with its colour, then the note; held within the chart at its end
  await point(199, 99)
  expect([...tooltip().children].map((line) => line.textContent)).toEqual([
    'Room d, floor 4',
    'Lights 100 watts up 4',
    'Heat 20 watts up 4',
    'Estimated',
  ])
  expect([...tooltip().querySelectorAll('rect')].map((key) => getComputedStyle(key).fill)).toEqual(['rgb(10, 20, 30)', 'rgb(200, 100, 0)'])
  expect(Math.abs(tooltip().getBoundingClientRect().right - ground.right)).toBeLessThanOrEqual(0.5)

  await userEvent.hover(document.body, { position: { x: 5, y: 5 } })
  expect(tooltips()).toEqual([])
  expect(document.querySelector('[data-active-bar]')).toBeNull()
})

// charts::REQ-005/AC-04, charts::REQ-005/AC-08, charts::REQ-005/AC-02 for `formatValue`
test('the tooltip keeps clear of the top of the window, and of a chart narrower than it', async () => {
  const wide = { ...props.tooltip, title: () => 'A title that takes more room than the whole of this narrow chart' }
  mount(chart({ tooltip: wide }, { margin: '0 0 0 0', width: 132 }))
  await point(2, 50)
  const box = tooltip().getBoundingClientRect()
  expect([box.left, box.top]).toEqual([0, 8])
  expect(box.width).toBeGreaterThan(132)

  rerender(chart())
  await point(125, 10)
  expect(tooltip().textContent).toBe('Room c, floor 3')
  expect(document.querySelector('[data-active-bar]')).toBeNull()
  expect(Math.abs(area().getBoundingClientRect().bottom - tooltip().getBoundingClientRect().bottom - 6)).toBeLessThanOrEqual(0.5)

  await point(75, 10)
  expect(tooltip().lastElementChild?.textContent).toBe('Lights 50°')
})

// charts::REQ-005/AC-07
test('the tooltip follows its datum when the data changes under a resting pointer, and closes when it is gone', async () => {
  mount(chart())
  await point(75, 50)
  expect(title()).toEqual(['Room b, floor 2'])
  const first: Room = { key: 'new', floor: 0, values: { x: 400 } }
  rerender(chart({ data: [first, ...rooms.map((room) => (room.key === 'b' ? { ...room, values: { x: 200 } } : room))] }))
  expect([...tooltip().children].map((line) => line.textContent)).toEqual(['Room b, floor 2', 'Lights 200°'])
  const ground = area().getBoundingClientRect()
  // The third of five places, and half the height of the new tallest bar. The value axis takes more than its 32px where
  // the font draws the new tallest amount wider, and the places share what is left.
  const place = ground.width / 5
  expect(inArea(only('[data-active-bar]'))).toEqual({ left: round(place * 2.075), bottom: 0, width: round(place * 0.85), height: 50 })
  const box = tooltip().getBoundingClientRect()
  expect(Math.abs((box.left + box.right) / 2 - (ground.left + place * 2.5))).toBeLessThanOrEqual(0.5)
  expect(Math.abs(ground.bottom - 50 - 6 - box.bottom)).toBeLessThanOrEqual(0.5)

  rerender(chart({ data: rooms.filter(({ key }) => key !== 'b') }))
  expect(tooltips()).toEqual([])
  rerender(chart())
  expect(tooltips()).toEqual([])
})

// charts::REQ-005/AC-04, charts::REQ-005/AC-06
test('a scroll or a resize of the window closes the tooltip until the pointer moves again', async () => {
  const canvas = mount(scrolling)
  const scrolls = only<HTMLElement>('[data-area]', canvas)
  const bars = canvas.querySelectorAll<HTMLElement>('[role="application"]')[0]
  const move = async (x: number) => {
    await userEvent.hover(bars, { position: { x, y: 40 } })
    await frames(1)
  }
  // The first bar, the tallest
  await move(5)
  // Above the edge of the area, which clips its content
  expect(tooltip().getBoundingClientRect().top).toBeLessThan(scrolls.getBoundingClientRect().top)
  scrolls.scrollTop = 10
  await frames(3)
  expect(tooltips()).toEqual([])
  await move(104)
  expect(tooltips()).toHaveLength(1)
  window.scrollTo(0, 5)
  await frames(3)
  expect(tooltips()).toEqual([])
  await move(100)
  expect(tooltips()).toHaveLength(1)
  await page.viewport(viewport.width - 40, viewport.height)
  await expect.poll(tooltips).toEqual([])
})

// charts::REQ-006/AC-01
test('a legend names two series or more in their order, and wraps', () => {
  const canvas = mount(chart())
  const legend = only<HTMLElement>('ul', canvas)
  expect([...legend.children].map((item) => item.textContent)).toEqual(['Lights', 'Heat'])
  const keys = [...legend.querySelectorAll('rect')]
  expect(keys.map((key) => getComputedStyle(key).fill)).toEqual(['rgb(10, 20, 30)', 'rgb(200, 100, 0)'])
  expect(keys.map((key) => key.getBoundingClientRect()).map(({ width, height }) => [width, height])).toEqual([[10, 10], [10, 10]])
  expect(getComputedStyle(keys[0]).rx).toBe('3px')
  expect([getComputedStyle(legend).fontSize, getComputedStyle(legend).color]).toEqual(['11px', computed('color', 'var(--muted-foreground)')])
  const label = document.querySelector('[data-category-label]')
  expect(legend.getBoundingClientRect().top).toBeGreaterThanOrEqual(label?.getBoundingClientRect().bottom ?? Infinity)

  const named = (label: string) => ({ series: props.series.map((one) => ({ ...one, label })) })
  rerender(chart(named('A name that takes most of the chart')))
  const [first, second] = [...legend.children].map((item) => item.getBoundingClientRect())
  expect(second.top).toBeGreaterThanOrEqual(first.bottom)

  rerender(chart({ series: props.series.slice(0, 1) }))
  expect(canvas.querySelector('ul')).toBeNull()
})

// charts::REQ-007
test('the keyboard reads every bar, one stop in the Tab order', async () => {
  const canvas = mount(
    <div>
      <button type="button">Before</button>
      {chart()}
      <button type="button">After</button>
    </div>,
  )
  const [before, after] = canvas.querySelectorAll('button')
  before.focus()
  await userEvent.keyboard('{Tab}')
  expect(document.activeElement).toBe(area())
  expect(area()).toHaveAccessibleName('Use by room')
  const { outlineWidth, outlineOffset, outlineColor, outlineStyle } = getComputedStyle(area())
  expect([outlineWidth, outlineOffset, outlineStyle, outlineColor]).toEqual(['2px', '-2px', 'solid', computed('color', 'var(--ring)')])
  expect(title()).toEqual(['Room a, floor 1'])
  expect(announced()).toBe('Room a, floor 1Lights 150°Heat 50°')
  expect(tooltip().textContent).toBe(announced())

  const reached: (string | null | undefined)[] = []
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Home', 'End', 'ArrowLeft']) {
    await userEvent.keyboard(`{${key}}`)
    expect(announced()).toBe(tooltip().textContent)
    reached.push(title()[0]?.slice(0, 6))
  }
  expect(reached).toEqual(['Room a', 'Room b', 'Room c', 'Room d', 'Room d', 'Room a', 'Room d', 'Room c'])

  await userEvent.keyboard('{Escape}')
  expect({ open: tooltips().length, focused: document.activeElement === area(), announced: announced() }).toEqual({ open: 0, focused: true, announced: '' })
  await userEvent.keyboard('{ArrowRight}')
  expect(title()).toEqual(['Room d, floor 4'])
  await userEvent.keyboard('{Tab}')
  expect(document.activeElement).toBe(after)
  expect(tooltips()).toEqual([])
})

// charts::REQ-007/AC-01: the chart takes the pointer's focus with no outline and no jump to the first bar
test('a press on a bar leaves that bar active, and the arrow keys go on from it', async () => {
  mount(<div>{chart()}<button type="button">After</button></div>)
  await userEvent.click(area(), { position: { x: 75, y: 50 } })
  expect(getComputedStyle(area()).outlineStyle).toBe('none')
  expect(title()).toEqual(['Room b, floor 2'])
  // Read by the pointer, so there is nothing to announce
  expect(announced()).toBe('')
  await userEvent.keyboard('{ArrowRight}')
  expect(title()).toEqual(['Room c, floor 3'])

  // charts::REQ-007/AC-04, with the pointer still over the bar
  await userEvent.click(area(), { position: { x: 76, y: 50 } })
  expect(title()).toEqual(['Room b, floor 2'])
  await userEvent.keyboard('{Tab}')
  expect(document.activeElement).toBe(document.querySelector('button'))
  expect(tooltips()).toEqual([])
})

// charts::REQ-007/AC-04, with the focus in the drawer and not on the chart
test('Esc closes the tooltip the pointer opened, and the drawer under it at the next press', async () => {
  const closed = vi.fn()
  mount(
    <Drawer open onOpenChange={closed} title="Use" closeLabel="Close">
      <BarChart {...props} />
    </Drawer>,
  )
  await expect.poll(() => document.querySelector('[role="application"]')).not.toBeNull()
  await expect.poll(() => document.activeElement?.closest('[role="dialog"]')).not.toBeNull()
  const focused = document.activeElement
  await point(75, 50)
  expect(title()).toHaveLength(1)
  await userEvent.keyboard('{Escape}')
  expect({ open: tooltips().length, sameFocus: document.activeElement === focused, closed: closed.mock.calls.length }).toEqual({ open: 0, sameFocus: true, closed: 0 })
  await userEvent.keyboard('{Escape}')
  expect(closed).toHaveBeenCalledTimes(1)
})

// charts::REQ-005/AC-06 for the scroll the browser makes to show a chart that takes the focus
test('the tooltip of a chart the focus scrolls into view stays, above its bar', async () => {
  const canvas = mount(scrolling)
  canvas.querySelector('button')?.focus()
  await userEvent.keyboard('{Tab}')
  await userEvent.keyboard('{Tab}')
  // The scrolling area, which the browser lets the keyboard focus, may stand between the two charts
  if (document.activeElement?.getAttribute('role') !== 'application') await userEvent.keyboard('{Tab}')
  await frames(5)
  expect(document.activeElement).toBe(canvas.querySelectorAll('[role="application"]')[1])
  expect(only<HTMLElement>('[data-area]', canvas).scrollTop).toBeGreaterThan(1000)
  const bar = only('[data-active-bar]').getBoundingClientRect()
  expect(Math.abs(bar.top - 6 - tooltip().getBoundingClientRect().bottom)).toBeLessThanOrEqual(0.5)
})

// charts::REQ-002/AC-07
test('a faded bar comes forward while it is active', async () => {
  mount(chart({ data: rooms.map((room) => ({ ...room, faded: room.key !== 'a' })) }))
  const opacities = () => [...document.querySelectorAll<SVGGElement>('[data-segment="x"]')].map((group) => getComputedStyle(group).opacity)
  expect(opacities()).toEqual(['1', '0.16', '0.16'])
  await point(75, 50)
  expect(opacities()).toEqual(['1', '0.5', '0.16'])
  await point(25, 50)
  expect(opacities()).toEqual(['1', '0.16', '0.16'])
})

// The charts spec's failure modes: no data, and hundreds of bars
test('a chart with no data keeps its height and its legend and takes no focus', async () => {
  const canvas = mount(
    <div>
      {chart({ data: [] })}
      <button type="button">After</button>
    </div>,
  )
  const empty = only<HTMLElement>('[role="img"]', canvas)
  expect(empty).toHaveAccessibleName('Use by room')
  expect(empty.getBoundingClientRect().height).toBe(100)
  expect(canvas.querySelectorAll('[data-value-label], [data-category-label]')).toHaveLength(0)
  expect(canvas.querySelectorAll('li')).toHaveLength(2)
  await userEvent.hover(empty)
  expect(tooltips()).toEqual([])
  await userEvent.keyboard('{Tab}')
  expect(document.activeElement).toBe(canvas.querySelector('button'))
})

test('the pointer and the keyboard reach bars thinner than a pixel', async () => {
  const data = Array.from({ length: 800 }, (_, i): Room => ({ key: String(i), floor: i, values: { x: i + 1 } }))
  // With no unit, so that the widest amount fits the value axis's 32px in any font
  mount(chart({ data, formatValue: String }))
  // Four places to a pixel: the pointer is at the left edge of its pixel
  await point(100, 50)
  expect(title()).toEqual(['Room 400, floor 400'])
  area().focus()
  await userEvent.keyboard('{End}')
  expect(title()).toEqual(['Room 799, floor 799'])
  await userEvent.keyboard('{ArrowLeft}')
  expect(title()).toEqual(['Room 798, floor 798'])
})

// The charts spec's failure modes: a long name
test('a long name wraps in the tooltip and in the legend', async () => {
  const canvas = mount(<LongNames />)
  await LongNames.play?.({ canvasElement: canvas })
  expect(tooltip().getBoundingClientRect().width).toBe(440)
  expect(tooltip().scrollWidth).toBeLessThanOrEqual(tooltip().clientWidth)
  const legend = only<HTMLElement>('ul', canvas)
  expect(legend.scrollWidth).toBeLessThanOrEqual(legend.clientWidth)
})

// The charts spec's failure modes: what it counts is checked in packages/ui/tests/bar-layout.test.ts
test('data the chart cannot draw is warned about once', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  try {
    const bad = (): Room[] => [
      { key: 'a', floor: 1, values: { x: -5, y: 100 } },
      { key: 'b', floor: 2, values: { x: 50, gone: 900 } },
    ]
    mount(<StrictMode>{chart({ data: bad() })}</StrictMode>)
    rerender(<StrictMode>{chart({ data: bad() })}</StrictMode>)
    expect(warn.mock.calls).toEqual([
      ['BarChart: the datum "a" has the amount -5 for the series "x", which counts as 0.'],
      ['BarChart: the datum "b" has an amount for "gone", the id of no series, so it is neither drawn nor counted.'],
    ])
    expect(segments().map(({ datum, id, box }) => [datum, id, box.height])).toEqual([[0, 'y', 100], [1, 'x', 50]])
  } finally {
    warn.mockRestore()
  }
})
