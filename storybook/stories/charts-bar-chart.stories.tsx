// The BarChart (the charts spec) in a consumer of the kit, for the owner to confirm its look (charts::CON-001). Where
// its parts stand, and what the pointer and the keyboard do to it, are checked in tests/charts-bar-chart.test.tsx.
import {
  BarChart,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SegmentedControl,
  type BarChartDatum,
  type BarChartProps,
  type BarChartSeries,
} from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { frames } from './support/frames'

const meta = {
  title: 'Charts/Bar chart',
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

type Day = BarChartDatum & { day: Date }

const solar = { id: 'solar', label: 'Solar', color: 'var(--chart-1)' }
const wind = { id: 'wind', label: 'Wind', color: 'var(--chart-2)' }
const hydro = { id: 'hydro', label: 'Hydro', color: 'var(--chart-3)' }
const gas = { id: 'gas', label: 'Gas', color: 'var(--chart-4)' }
const grid = { id: 'grid', label: 'Grid', color: 'var(--chart-5)' }

// A run of days with amounts that look like a real record: a swing over the week, some days with nothing
function days(count: number, series: readonly BarChartSeries[], first = new Date(2026, 9, 19)): Day[] {
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i)
    const values = Object.fromEntries(
      series.map(({ id }, at) => {
        const swing = 1 + Math.sin(i / 3 + at) + Math.cos(i * (at + 2))
        return [id, i % 13 === 5 ? 0 : Math.round(Math.max(0, swing) * (900 - at * 150))]
      }),
    )
    return { key: day.toDateString(), day, values }
  })
}

const month = new Intl.DateTimeFormat('en', { month: 'short' })
const fullDay = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const energy = (amount: number) => (amount >= 1000 ? `${amount / 1000}k` : String(amount))

// The month where it changes, and the day
const byDay = {
  label: 'Energy used each day, by source',
  categoryLabel: ({ day }: Day, previous: Day | null) =>
    previous?.day.getMonth() === day.getMonth() ? String(day.getDate()) : `${month.format(day)} ${day.getDate()}`,
  formatValue: energy,
  tooltip: {
    title: ({ day }: Day) => fullDay.format(day),
    value: (amount: number) => `${amount.toLocaleString('en')} kWh`,
    note: ({ values }: Day) => `Total ${Object.values(values).reduce((sum, amount) => sum + amount, 0).toLocaleString('en')} kWh`,
  },
} satisfies Partial<BarChartProps<Day>>

const card = (chart: React.ReactNode, width = 'w-[720px]') => (
  <div className={`${width} max-w-full rounded-lg border border-border bg-card p-4`}>{chart}</div>
)

const three = [solar, wind, hydro]

export const Default: Story = {
  render: () => card(<BarChart {...byDay} series={three} data={days(60, three)} />),
}

// charts::REQ-006/AC-01: no legend
export const OneSeries: Story = {
  render: () => card(<BarChart {...byDay} series={[solar]} data={days(30, [solar])} />),
}

// What an app adds around the chart, which has none of it built in: a card, the switches in its header, adding up by
// week and month, and a note on what the stripes mean
type Unit = 'day' | 'week' | 'month'

const units = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const

const counts = { day: ['30', '60', '90', '180'], week: ['13', '26', '52', 'all'], month: ['12', '24', '48', 'all'] }

const sources = [{ value: 'total', label: 'Total' }, ...three.map(({ id, label }) => ({ value: id, label }))]

const monthAndYear = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })

// The year where it changes, since weeks and months can go back several years
const byUnit = {
  day: byDay,
  week: {
    categoryLabel: ({ day }: Day, previous: Day | null) =>
      `${month.format(day)} ${day.getDate()}${day.getFullYear() === (previous?.day ?? today).getFullYear() ? '' : `, ${day.getFullYear()}`}`,
    tooltip: { title: ({ day }: Day) => `Week of ${fullDay.format(day)}` },
  },
  month: {
    categoryLabel: ({ day }: Day, previous: Day | null) =>
      `${month.format(day)}${previous?.day.getFullYear() === day.getFullYear() ? '' : ` ${day.getFullYear()}`}`,
    tooltip: { title: ({ day }: Day) => monthAndYear.format(day) },
  },
}

// The first day of the day's week, from Monday, or of its month
function firstDay(day: Date, unit: Unit): Date {
  const back = { day: 0, week: (day.getDay() + 6) % 7, month: day.getDate() - 1 }[unit]
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() - back)
}

// Longer than the largest count of each unit, so that `all` shows more
const record = days(1753, three, new Date(2022, 2, 1))
const today = record[record.length - 1].day
const estimated = (day: Date) => day >= new Date(2026, 10, 10) && day < new Date(2026, 11, 1)

// One datum for each day, week or month of the record, the amounts of the estimated days hatched
function addUp(unit: Unit, series: readonly BarChartSeries[]) {
  type Bar = { key: string; day: Date; values: Record<string, number>; hatched: Record<string, number> }
  const bars = new Map<string, Bar>()
  for (const { day, values } of record) {
    const first = firstDay(day, unit)
    const key = first.toDateString()
    const bar = bars.get(key) ?? { key, day: first, values: {}, hatched: {} }
    for (const { id } of series) {
      bar.values[id] = (bar.values[id] ?? 0) + values[id]
      if (estimated(day)) bar.hatched[id] = (bar.hatched[id] ?? 0) + values[id]
    }
    bars.set(key, bar)
  }
  return [...bars.values()]
}

export const InCardWithSwitches: Story = {
  render: function Render() {
    const [unit, setUnit] = useState<Unit>('day')
    const [count, setCount] = useState({ day: '30', week: '13', month: '12' })
    const [source, setSource] = useState('total')
    const series = source === 'total' ? three : three.filter(({ id }) => id === source)
    const bars = addUp(unit, series)
    const span = count[unit] === 'all' ? `all ${unit}s` : `last ${count[unit]} ${unit}s`
    const from = source === 'total' ? 'by source' : `from ${series[0].label}`
    return (
      <Card className="w-[720px] max-w-full">
        <CardHeader>
          <CardTitle>Energy used</CardTitle>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <SegmentedControl aria-label="Group by" size="sm" options={units} value={unit} onValueChange={setUnit} />
            <span>Last</span>
            <SegmentedControl
              aria-label={`Number of ${unit}s`}
              size="sm"
              options={counts[unit].map((value) => ({ value, label: value }))}
              value={count[unit]}
              onValueChange={(next) => setCount({ ...count, [unit]: next })}
            />
            <span>{unit}s</span>
            <SegmentedControl
              aria-label="Source"
              className="ml-auto"
              size="sm"
              options={sources}
              value={source}
              onValueChange={setSource}
            />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <BarChart
            label={`Energy used each ${unit}, ${from}, ${span}`}
            categoryLabel={byUnit[unit].categoryLabel}
            formatValue={energy}
            tooltip={{ ...byDay.tooltip, ...byUnit[unit].tooltip, note: source === 'total' ? byDay.tooltip.note : undefined }}
            series={series}
            data={count[unit] === 'all' ? bars : bars.slice(-Number(count[unit]))}
            height={110}
          />
          <CardDescription>Striped amounts are estimates: the meters were being replaced from November 10 to 30.</CardDescription>
        </CardContent>
      </Card>
    )
  },
}

const five = [solar, wind, hydro, gas, grid]

// The five chart colours (theming::REQ-004), in a taller bars' area
export const FiveSeries: Story = {
  render: () => card(<BarChart {...byDay} series={five} data={days(45, five)} height={180} />),
}

// charts::REQ-002/AC-06 and charts::REQ-002/AC-07: estimated amounts hatched, and the days before a period faded
export const HatchedAndFaded: Story = {
  render: () =>
    card(
      <BarChart
        {...byDay}
        series={three}
        data={days(40, three).map((day, i) => ({
          ...day,
          faded: i < 12,
          hatched: i % 3 === 0 ? day.values : i % 3 === 1 ? { solar: day.values.solar / 2, wind: day.values.wind } : undefined,
        }))}
        height={140}
      />,
    ),
}

const places = {
  label: 'Energy used in each building',
  categoryLabel: ({ key }: BarChartDatum) => key,
  formatValue: energy,
  tooltip: { title: ({ key }: BarChartDatum) => key },
}

// charts::REQ-002/AC-04: the widest bars
export const FewCategories: Story = {
  render: () =>
    card(
      <BarChart
        {...places}
        series={[solar, grid]}
        data={[
          { key: 'North hall', values: { solar: 420, grid: 130 } },
          { key: 'Workshop', values: { solar: 180, grid: 610 } },
          { key: 'Library', values: { solar: 260, grid: 90 } },
        ]}
      />,
    ),
}

// charts::REQ-003/AC-02: a step below 1, and labels wider than the axis at its narrowest
export const FractionalAmounts: Story = {
  render: () =>
    card(
      <BarChart
        {...places}
        label="Cost in each building"
        formatValue={(amount) => `$${amount.toFixed(2)} per day`}
        series={[solar, grid]}
        data={[
          { key: 'North hall', values: { solar: 0.12, grid: 0.3 } },
          { key: 'Workshop', values: { solar: 0.05, grid: 0.21 } },
          { key: 'Library', values: { solar: 0.18, grid: 0.02 } },
        ]}
      />,
      'w-96',
    ),
}

// charts::REQ-002/AC-03: a bar and segments too small to see at their own height, beside a place with no bar
export const TinyAmounts: Story = {
  render: () =>
    card(
      <BarChart
        {...places}
        series={three}
        data={[
          { key: 'North hall', values: { solar: 90_000, wind: 12, hydro: 40_000 } },
          { key: 'Workshop', values: { solar: 3 } },
          { key: 'Shed', values: { solar: 0 } },
          { key: 'Library', values: { solar: 2, wind: 2, hydro: 2 } },
        ]}
      />,
      'w-96',
    ),
}

// charts::REQ-003/AC-04
export const NoAmounts: Story = {
  render: () => card(<BarChart {...byDay} series={three} data={days(14, three).map((day) => ({ ...day, values: {} }))} />),
}

export const NoData: Story = {
  render: () => card(<BarChart {...byDay} series={three} data={[]} />),
}

// Bars thinner than a pixel
export const ManyBars: Story = {
  render: () => card(<BarChart {...byDay} series={three} data={days(700, three)} />, 'w-[480px]'),
}

const longNames = [
  { ...solar, label: 'Rooftop panels on the north and south wings, including the covered bicycle stands behind the workshop' },
  { ...grid, label: 'Public grid' },
]

// Names that wrap in the legend and the tooltip, which shows as it does on keyboard focus (charts::REQ-007/AC-02)
export const LongNames: Story = {
  render: () => card(<BarChart {...byDay} series={longNames} data={days(10, longNames)} />, 'mt-40 w-72'),
  play: ({ canvasElement }) => openByKeyboard(canvasElement, 1),
}

// The focus outline, the active bar's outline and its tooltip, as the keyboard leaves them (charts::REQ-007); focus moved
// by a script shows the keyboard's outline when no pointer has been used on the page
export const KeyboardFocus: Story = {
  render: () => card(<BarChart {...byDay} series={three} data={days(30, three)} />, 'mt-32 w-[720px]'),
  play: ({ canvasElement }) => openByKeyboard(canvasElement, 12),
}

async function openByKeyboard(canvas: HTMLElement, steps: number) {
  const area = canvas.querySelector<HTMLElement>('[role="application"]')
  if (!area) throw new Error('no chart')
  area.focus()
  for (let step = 0; step < steps; step++) {
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await frames(1)
  }
}

// charts::REQ-005/AC-04 and charts::REQ-005/AC-06: a chart in an area that clips and scrolls, on a page that scrolls,
// for the tests
export const InScrollingArea: Story = {
  render: () => (
    <div>
      <button type="button">Before</button>
      <div data-area className="h-52 w-96 overflow-y-auto border border-dashed border-border-strong">
        <BarChart {...byDay} series={three} data={days(20, three)} />
        <p className="h-[1600px] text-muted-foreground">An area that scrolls</p>
        <BarChart {...byDay} label="The same at the end of the area" series={three} data={days(20, three)} />
      </div>
      <div className="h-[150vh]" />
    </div>
  ),
}
