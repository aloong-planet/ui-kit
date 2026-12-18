// What a bar chart draws, worked out from the amounts alone, in pixels where a size is given: no page is read here. The
// chart measures its width and its texts and hands them in.

/** The fields of a datum the layout reads */
export type BarAmounts = {
  key: string
  values: Readonly<Record<string, number>>
  hatched?: Readonly<Record<string, number>>
}

/** One series' part of a bar; `hatched` is never more than `amount` */
export type Segment = { id: string; amount: number; hatched: number }
/** A datum's segments above 0, from the foot up, and their sum */
export type Bar = { total: number; segments: Segment[] }

/** Something in the data the chart does not draw as it stands, named for the development warning */
export type DataProblem = { kind: "amount" | "series"; key: string; series: string; amount: number }

// The charts spec's failure modes: an amount that is negative, infinite or not a number, and one under an `id` no
// series has. `Object.hasOwn`, so that a series named as a property every object inherits reads as having no entry.
export function readBars(data: readonly BarAmounts[], seriesIds: readonly string[]): { bars: Bar[]; problems: DataProblem[] } {
  const problems: DataProblem[] = []
  const known = new Set(seriesIds)
  const unknown = new Set<string>()
  const bars = data.map(({ key, values, hatched = {} }) => {
    const read = (amounts: Readonly<Record<string, number>>, series: string) => {
      const amount = Object.hasOwn(amounts, series) ? amounts[series] : undefined
      if (amount === undefined) return 0
      if (Number.isFinite(amount) && amount >= 0) return amount
      problems.push({ kind: "amount", key, series, amount })
      return 0
    }
    for (const amounts of [values, hatched]) {
      for (const [series, amount] of Object.entries<number | undefined>(amounts)) {
        if (known.has(series) || unknown.has(series) || amount === undefined || amount === 0) continue
        unknown.add(series)
        problems.push({ kind: "series", key, series, amount })
      }
    }
    const segments = seriesIds
      .map((id) => {
        const amount = read(values, id)
        return { id, amount, hatched: Math.min(read(hatched, id), amount) }
      })
      .filter(({ amount }) => amount > 0)
    return { total: segments.reduce((sum, { amount }) => sum + amount, 0), segments }
  })
  return { bars, problems }
}

// charts::REQ-002/AC-03
const minBarHeight = 2
const minSegmentHeight = 1

// charts::REQ-002/AC-01, charts::REQ-002/AC-02, charts::REQ-002/AC-03. The height of each segment of `bar`, from the
// foot up, where a total of `largest` is `height` tall. Segments whose share is under the minimum take the minimum and
// the others share what is left, which can bring another under it, so it repeats until none is. The minimums are whole
// device pixels, `pixelRatio` of which are a CSS pixel, so that a segment keeps its own when its edges are drawn on them.
export function segmentHeights(bar: Bar, largest: number, height: number, pixelRatio: number): number[] {
  const amounts = bar.segments.map(({ amount }) => amount)
  if (amounts.length === 0) return []
  const inWholePixels = (size: number) => Math.ceil(size * pixelRatio) / pixelRatio
  const minSegment = inWholePixels(minSegmentHeight)
  const barHeight = Math.max((bar.total / largest) * height, inWholePixels(minBarHeight), amounts.length * minSegment)
  const raised = new Set<number>()
  for (;;) {
    const left = barHeight - raised.size * minSegment
    const sum = amounts.reduce((total, amount, i) => (raised.has(i) ? total : total + amount), 0)
    const heights = amounts.map((amount, i) => (raised.has(i) ? minSegment : (amount / sum) * left))
    const under = heights.flatMap((value, i) => (!raised.has(i) && value < minSegment ? [i] : []))
    if (under.length === 0 || raised.size + under.length === amounts.length) {
      return under.length === 0 ? heights : amounts.map(() => barHeight / amounts.length)
    }
    for (const i of under) raised.add(i)
  }
}

// charts::REQ-002/AC-04
export function barWidth(placeWidth: number): number {
  return Math.min(placeWidth - Math.min(placeWidth * 0.15, 10), 80)
}

const mostLabels = 5

// charts::REQ-003/AC-02, charts::REQ-003/AC-04. The amounts the value axis labels, for a chart whose tallest bar is
// `largest`. `whole` says that every amount is a whole number. A multiple of a fractional step is off by a rounding
// error (3 × 0.1 is 0.30000000000000004), which would leave out the last label and show in the labels' text: the count
// allows for it and the multiples are written to the 12 digits that are sure.
export function valueTicks(largest: number, whole: boolean): number[] {
  if (largest <= 0) return []
  const count = (step: number) => Math.floor(largest / step + 1e-9)
  for (let power = Math.floor(Math.log10(largest)) - 1; ; power++) {
    for (const factor of [1, 2, 5]) {
      const step = Number(`${factor}e${power}`)
      if ((whole && step < 1) || count(step) > mostLabels) continue
      return Array.from({ length: count(step) + 1 }, (_, i) => Number((i * step).toPrecision(12)))
    }
  }
}

/** A category label: the datum it belongs to, by index, its text, and its left edge and width */
export type CategoryLabel = { index: number; text: string; left: number; width: number }

const labelGap = 4

// charts::REQ-004. `centres` are the bars' middles and `width` the chart's. The row is made from left to right, each text
// written from the last label kept, so a label always follows from the one the reader sees before it.
export function layoutLabels(
  centres: readonly number[],
  width: number,
  measure: (text: string) => number,
  textOf: (index: number, previous: number | null) => string,
): CategoryLabel[] {
  const row: CategoryLabel[] = []
  centres.forEach((centre, index) => {
    const last = row.at(-1)
    const text = textOf(index, last?.index ?? null)
    if (text === "") return
    const own = measure(text)
    const left = Math.max(0, Math.min(centre - own / 2, width - own))
    if (last && left < last.left + last.width + labelGap) return
    row.push({ index, text, left, width: own })
  })
  return row
}
