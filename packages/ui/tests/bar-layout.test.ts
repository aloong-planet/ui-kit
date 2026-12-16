// What a bar chart draws, from the amounts alone. How the chart puts it on the page, and the pointer and the keyboard,
// are checked in storybook/tests/charts-bar-chart.test.tsx.
import { describe, expect, it } from 'vitest'
import { barWidth, layoutLabels, readBars, segmentHeights, valueTicks } from '../src/lib/bar-layout'

// charts::REQ-003/AC-02, charts::REQ-003/AC-04
describe('the amounts the value axis labels', () => {
  it.each([
    { largest: 12.5, whole: false, ticks: [0, 5, 10] },
    { largest: 60, whole: true, ticks: [0, 20, 40, 60] },
    { largest: 59, whole: true, ticks: [0, 10, 20, 30, 40, 50] },
    // Off by a rounding error each: 0.3 / 0.1 is just under 3, and 3 * 0.1 is just over 0.3
    { largest: 0.3, whole: false, ticks: [0, 0.1, 0.2, 0.3] },
    { largest: 0.1 + 0.2, whole: false, ticks: [0, 0.1, 0.2, 0.3] },
    { largest: 0.000_021, whole: false, ticks: [0, 0.000_005, 0.000_01, 0.000_015, 0.000_02] },
    { largest: 2, whole: false, ticks: [0, 0.5, 1, 1.5, 2] },
    { largest: 2, whole: true, ticks: [0, 1, 2] },
    { largest: 1, whole: true, ticks: [0, 1] },
    { largest: 0, whole: true, ticks: [] },
  ])('up to $largest (whole amounts: $whole)', ({ largest, whole, ticks }) => {
    expect(valueTicks(largest, whole)).toEqual(ticks)
  })
})

const bar = (...amounts: number[]) => ({
  total: amounts.reduce((sum, amount) => sum + amount, 0),
  segments: amounts.map((amount, i) => ({ id: String(i), amount, hatched: 0 })),
})

// charts::REQ-002/AC-01, charts::REQ-002/AC-02, charts::REQ-002/AC-03
describe('the heights of a bar, in an area 100px tall where the tallest bar is 200', () => {
  it.each([
    { name: 'the tallest bar fills the area', amounts: [150, 50], heights: [75, 25] },
    { name: 'a quarter of the tallest', amounts: [50], heights: [25] },
    { name: 'no bar for a total of 0', amounts: [], heights: [] },
    { name: 'a bar too small to see', amounts: [0.01], heights: [2] },
    { name: 'a segment too small to see, taken from the others in their proportion', amounts: [0.01, 150, 49.99], heights: [1, 74.255, 24.745] },
    { name: 'a small bar of a large and a small segment', amounts: [3.9, 0.1], heights: [1, 1] },
    { name: 'more segments than a bar of 2px can show', amounts: [0.01, 0.01, 0.02], heights: [1, 1, 1] },
    // 10px for the bar: 0.1 is raised to 1px, after which 1.02 has 0.918px of the 9px left and is raised too
    { name: 'a segment brought under the minimum by raising another', amounts: [18.88, 1.02, 0.1], heights: [8, 1, 1] },
    // 1px is 1.5 device pixels, so the smallest is 2 of them; 2px is 3
    { name: 'a segment too small to see, on a screen of 1.5 device pixels to a pixel', pixelRatio: 1.5, amounts: [0.01, 20], heights: [1.333, 8.672] },
    { name: 'a bar too small to see, on that screen', pixelRatio: 1.5, amounts: [0.01], heights: [2] },
    { name: 'a bar too small to see, zoomed out to 0.9', pixelRatio: 0.9, amounts: [0.01], heights: [2.222] },
  ])('$name', ({ amounts, heights, pixelRatio = 1 }) => {
    const actual = segmentHeights(bar(...amounts), 200, 100, pixelRatio)
    expect(actual).toHaveLength(heights.length)
    actual.forEach((height, i) => expect(height).toBeCloseTo(heights[i], 2))
  })
})

// charts::REQ-002/AC-04
it.each([
  { place: 20, width: 17 },
  { place: 85, width: 75 },
  { place: 300, width: 80 },
])('a bar in a place $place px wide is $width px wide', ({ place, width }) => {
  expect(barWidth(place)).toBeCloseTo(width, 6)
})

describe('the amounts read from the data', () => {
  // charts::REQ-002/AC-06, charts::REQ-001
  it('stacks the series in their order, leaves out what is 0 or missing, and holds the hatched part within the amount', () => {
    expect(readBars([{ key: 'a', values: { z: 4, x: 10, y: 0 }, hatched: { x: 3, z: 9, y: 2 } }], ['x', 'y', 'z', 'constructor'])).toEqual({
      bars: [{ total: 14, segments: [{ id: 'x', amount: 10, hatched: 3 }, { id: 'z', amount: 4, hatched: 4 }] }],
      problems: [],
    })
  })

  // The charts spec's failure modes
  it.each([-5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])('counts %s as 0 and names its datum and series', (amount) => {
    expect(readBars([{ key: 'a', values: { x: amount, y: 2 }, hatched: { y: amount } }], ['x', 'y'])).toEqual({
      bars: [{ total: 2, segments: [{ id: 'y', amount: 2, hatched: 0 }] }],
      problems: [
        { kind: 'amount', key: 'a', series: 'x', amount },
        { kind: 'amount', key: 'a', series: 'y', amount },
      ],
    })
  })

  it('names a series it does not know also for an amount that is not a number', () => {
    expect(readBars([{ key: 'a', values: { gone: Number.NaN } }], ['x']).problems).toEqual([
      { kind: 'series', key: 'a', series: 'gone', amount: Number.NaN },
    ])
  })

  it('leaves an amount of a series it does not know out of the total, and names that series once', () => {
    // An app can hide a series this way, and the type check lets it
    const hiding: { x: number; gone: number; hidden?: number } = { x: 1, gone: 0, hidden: undefined }
    const data = [
      { key: 'a', values: hiding },
      { key: 'b', values: { x: 1, gone: 7 } },
      { key: 'c', values: { x: 1, gone: 7 }, hatched: { gone: 7 } },
    ]
    const { bars, problems } = readBars(data, ['x'])
    expect(bars.map(({ total }) => total)).toEqual([1, 1, 1])
    expect(problems).toEqual([{ kind: 'series', key: 'b', series: 'gone', amount: 7 }])
  })
})

// charts::REQ-004, with every character 6px wide
describe('the labels under the bars', () => {
  const measure = (text: string) => text.length * 6
  const layout = (centres: number[], width: number, textOf: (index: number, previous: number | null) => string) =>
    layoutLabels(centres, width, measure, textOf).map(({ index, text, left }) => [index, text, left])

  it('stand under their bars, held within the chart at its ends', () => {
    expect(layout([10, 50, 90], 100, () => 'abcde')).toEqual([[0, 'abcde', 0], [1, 'abcde', 35], [2, 'abcde', 70]])
  })

  it('stay with exactly 4px between them, and lose the later one with less', () => {
    expect(layout([50, 84], 200, () => 'abcde')).toEqual([[0, 'abcde', 35], [1, 'abcde', 69]])
    expect(layout([50, 83], 200, () => 'abcde')).toEqual([[0, 'abcde', 35]])
  })

  it('leave out the later of two that collide, from left to right', () => {
    expect(layout([50, 70, 90, 110, 130], 200, () => 'abcde').map(([index]) => index)).toEqual([0, 2, 4])
  })

  it('keep one where the chart is narrower than any of them', () => {
    expect(layout([5, 15], 20, () => 'abcde')).toEqual([[0, 'abcde', 0]])
  })

  it('are written from the label shown before them, also once labels were left out', () => {
    // The month shows where it changes from the label before: day 3 is left out, so day 4 has to carry the month itself
    const months = ['Nov', 'Nov', 'Nov', 'Dec', 'Dec', 'Dec']
    const textOf = (index: number, previous: number | null) =>
      previous === null || months[previous] !== months[index] ? `${months[index]} ${index}` : String(index)
    expect(layout([20, 43, 60, 70, 100, 125], 200, textOf)).toEqual([
      [0, 'Nov 0', 5],
      [1, '1', 40],
      [2, '2', 57],
      [4, 'Dec 4', 85],
      [5, '5', 122],
    ])
  })

  it('a datum with an empty text has none, and is not the label before the next', () => {
    const previous: (number | null)[] = []
    const row = layout([20, 60, 100], 200, (index, before) => {
      previous.push(before)
      return index === 1 ? '' : 'abc'
    })
    expect(row).toEqual([[0, 'abc', 11], [2, 'abc', 91]])
    expect(previous).toEqual([null, 0, 0])
  })
})
