// The uses of a BarChart its props reject (charts::REQ-001/AC-01, charts::CON-001) and the fields of the app's own it
// hands on (charts::REQ-001/AC-02). Type-checked by `pnpm typecheck`, never run.
import { BarChart, type BarChartDatum, type BarChartProps, type BarChartSeries } from '@aloong-planet/ui'

type Day = BarChartDatum & { day: Date }

declare const name: string
declare const data: Day[]
declare const plain: BarChartDatum[]

const chart = {
  label: name,
  data,
  series: [{ id: 'x', label: name, color: 'var(--chart-1)' }],
  categoryLabel: ({ day }, previous) => `${day.getDate()} ${previous?.day.getDate()}`,
  formatValue: String,
  tooltip: { title: ({ day }) => day.toDateString(), value: (amount, { day }) => `${amount} ${day.getDate()}`, note: ({ day }) => day.toDateString() },
} satisfies BarChartProps<Day>

const { label, data: days, series, categoryLabel, formatValue, tooltip } = chart

export const charts = <>
  <BarChart {...chart} />
  <BarChart {...chart} height={120} className="w-96" />
  {/* @ts-expect-error The chart needs its accessible name. */}
  <BarChart data={days} series={series} categoryLabel={categoryLabel} formatValue={formatValue} tooltip={tooltip} />
  {/* @ts-expect-error The chart needs its data. */}
  <BarChart label={label} series={series} categoryLabel={categoryLabel} formatValue={formatValue} tooltip={tooltip} />
  {/* @ts-expect-error The chart needs its series. */}
  <BarChart label={label} data={days} categoryLabel={categoryLabel} formatValue={formatValue} tooltip={tooltip} />
  {/* @ts-expect-error The chart needs the labels under its bars. */}
  <BarChart label={label} data={days} series={series} formatValue={formatValue} tooltip={tooltip} />
  {/* @ts-expect-error The chart needs to know how an amount is written. */}
  <BarChart label={label} data={days} series={series} categoryLabel={categoryLabel} tooltip={tooltip} />
  {/* @ts-expect-error The chart needs its tooltip's texts. */}
  <BarChart label={label} data={days} series={series} categoryLabel={categoryLabel} formatValue={formatValue} />
  {/* @ts-expect-error A tooltip needs its title. */}
  <BarChart label={label} data={days} series={series} categoryLabel={categoryLabel} formatValue={formatValue} tooltip={{}} />
  {/* @ts-expect-error The data lacks a field the app's functions read. */}
  <BarChart {...chart} data={plain} />
</>

export const datums: BarChartDatum[] = [
  { key: name, values: { x: 1 } },
  { key: name, values: {}, hatched: { x: 1 }, faded: true },
  // @ts-expect-error A datum needs its key.
  { values: { x: 1 } },
  // @ts-expect-error A datum needs its amounts.
  { key: name },
]

export const everySeries: BarChartSeries[] = [
  // @ts-expect-error A series needs its id.
  { label: name, color: name },
  // @ts-expect-error A series needs its name.
  { id: name, color: name },
  // @ts-expect-error A series needs its colour.
  { id: name, label: name },
]
