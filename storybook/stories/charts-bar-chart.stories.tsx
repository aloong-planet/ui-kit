// The BarChart (the charts spec) in a consumer of the kit, for the owner to confirm its look (charts::CON-001). Where
// its parts stand, and what the pointer and the keyboard do to it, are checked in tests/charts-bar-chart.test.tsx.
import { BarChart, type BarChartDatum, type BarChartProps, type BarChartSeries } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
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
function days(count: number, series: readonly BarChartSeries[]): Day[] {
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(2026, 9, 19 + i)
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
