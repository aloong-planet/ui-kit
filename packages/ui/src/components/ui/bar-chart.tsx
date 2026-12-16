import { cn } from "cn"
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react"
import { createPortal } from "react-dom"
import { Bar, CartesianGrid, BarChart as Recharts, XAxis, YAxis, type BarShapeProps } from "recharts"
import { useCloseTooltipOnScroll } from "../../hooks/use-close-tooltip-on-scroll"
import { useDataProblemWarnings } from "../../hooks/use-data-problem-warnings"
import { barWidth, layoutLabels, readBars, segmentHeights, valueTicks, type Bar as BarData, type CategoryLabel, type Segment } from "../../lib/bar-layout"
import { focusVisibleClass } from "../../lib/focus"
import { tooltipClass, tooltipLayerClass } from "../../lib/tooltip-look"

// charts::REQ-001, charts::CON-001.
//
// Recharts draws the value axis, its lines and the stacked bars, all on one scale. The sizes it would round or cannot
// give (charts::REQ-002/AC-03, charts::REQ-002/AC-04) come from lib/bar-layout. The pointer and the keyboard meet one
// element that covers the bars' area, so one state says which bar is active however it was reached; Recharts' own
// handling of them is off.

export type BarChartDatum = {
  key: string
  values: Readonly<Record<string, number>>
  hatched?: Readonly<Record<string, number>>
  faded?: boolean
}

export type BarChartSeries = {
  id: string
  label: string
  // charts::CON-002
  color: string
}

export type BarChartProps<Datum extends BarChartDatum = BarChartDatum> = {
  label: string
  data: readonly Datum[]
  series: readonly BarChartSeries[]
  categoryLabel: (datum: Datum, previous: Datum | null) => string
  formatValue: (amount: number) => string
  // charts::REQ-005
  tooltip: {
    title: (datum: Datum) => string
    value?: (amount: number, datum: Datum) => string
    note?: (datum: Datum) => string | undefined
  }
  height?: number
  className?: string
}

const defaultHeight = 88

// Around the bars' area, in pixels: above it, half a line of the value axis's topmost label; below it, the row of
// category labels, whose baseline is `categoryBaseline` under the bars; and left of it, the value axis
// (charts::REQ-003/AC-03)
const topMargin = 9
const categoryRow = 20
const categoryBaseline = 15
const minAxisWidth = 32
const axisGap = 6

// charts::REQ-002/AC-07
const fadedOpacity = 0.16
const fadedActiveOpacity = 0.5

// charts::REQ-003/AC-03, charts::REQ-004/AC-01, charts::REQ-006/AC-01: the text of the axes and the legend
const rootClass = "relative flex w-full min-w-0 flex-col gap-1.5 text-xs text-muted-foreground"
const areaClass = cn("absolute outline-none", focusVisibleClass)
// charts::REQ-005/AC-02
const activeBarClass = "pointer-events-none absolute outline-1 outline-offset-1 outline-primary outline-solid"
const legendClass = "flex flex-wrap gap-x-4 gap-y-1"
const legendItemClass = "flex min-w-0 items-start gap-1.5"
const legendKeyClass = "mt-[3px]"
// charts::REQ-005/AC-03, charts::REQ-005/AC-05
const floatingClass = cn("pointer-events-none fixed top-0 left-0", tooltipLayerClass, tooltipClass)
const nameClass = "min-w-0 wrap-anywhere"

// charts::CON-003
function ColourKey({ color, className }: { color: string; className?: string }) {
  return (
    <svg aria-hidden width={10} height={10} className={cn("shrink-0", className)}>
      <rect width={10} height={10} rx={3} fill={color} />
    </svg>
  )
}

const sample = "Mix 0,123"

// The width `text` has when `probe`, an element of the chart, draws it: with every style the chart's own text takes from
// the page around it. It is asked again for the same texts as the chart's width changes, so it keeps what it read.
function textMeter(probe: SVGTextElement) {
  const widths = new Map<string, number>()
  return (text: string): number => {
    const known = widths.get(text)
    if (known !== undefined) return known
    probe.textContent = text
    const width = probe.getComputedTextLength()
    probe.textContent = sample
    widths.set(text, width)
    return width
  }
}

// What the chart's sizes come from, read once it is on the page: the width of `element`, the device pixels to a CSS
// pixel, and the width of a text. `probe` holds the sample between two readings, so that a change of its size tells of a
// change in how the chart's text is drawn. A font that loads can leave the sample as it was, since web fonts come in
// parts by script, so a font that has loaded starts the measuring anew whatever it changed.
type Box = { width: number; pixelRatio: number; sampleWidth: number; textWidth: (text: string) => number }

function useMeasuredBox(element: RefObject<HTMLElement | null>, probe: RefObject<SVGTextElement | null>) {
  const [box, setBox] = useState<Box | null>(null)
  useLayoutEffect(() => {
    const measured = element.current
    const text = probe.current
    if (!measured || !text) return undefined
    const read = () => {
      // No width at all while the chart is not displayed
      const width = parseFloat(getComputedStyle(measured).width) || 0
      const pixelRatio = devicePixelRatio
      const sampleWidth = text.getComputedTextLength()
      setBox((box) => {
        if (box?.sampleWidth !== sampleWidth) return { width, pixelRatio, sampleWidth, textWidth: textMeter(text) }
        return box.width === width && box.pixelRatio === pixelRatio ? box : { ...box, width, pixelRatio }
      })
    }
    read()
    // charts::REQ-001/AC-03
    const observer = new ResizeObserver(read)
    observer.observe(measured)
    observer.observe(text)
    const fontsLoaded = () => setBox((box) => box && { ...box, sampleWidth: text.getComputedTextLength(), textWidth: textMeter(text) })
    document.fonts.addEventListener("loadingdone", fontsLoaded)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener("loadingdone", fontsLoaded)
    }
  }, [element, probe])
  // A zoom or a move to another screen, which leaves a chart of a fixed width as wide as it was. The query asks for the
  // ratio it has, so it is made again for each new one.
  const pixelRatio = box?.pixelRatio
  useEffect(() => {
    if (pixelRatio === undefined) return undefined
    const query = matchMedia(`(resolution: ${pixelRatio}dppx)`)
    const changed = () => setBox((box) => box && { ...box, pixelRatio: devicePixelRatio })
    query.addEventListener("change", changed)
    return () => query.removeEventListener("change", changed)
  }, [pixelRatio])
  return box
}

// Where one bar stands, from the left of the bars' area, and the heights of its segments from the foot up
type Place = { left: number; width: number; heights: number[]; height: number }

// One bar as Recharts is given it
type Row = { index: number; segments: Segment[]; place: Place; faded: boolean }

type PlotProps = {
  width: number
  height: number
  pixelRatio: number
  axisWidth: number
  ticks: number[]
  largest: number
  bars: BarData[]
  places: Place[]
  labels: CategoryLabel[]
  series: readonly BarChartSeries[]
  formatValue: (amount: number) => string
  faded: readonly boolean[]
  // The faded bar that is active, or -1; another bar looks the same active or not
  activeFaded: number
}

// A column with its two top corners rounded by `radius`
const column = (x: number, top: number, width: number, bottom: number, radius: number) =>
  `M${x},${bottom}V${top + radius}q0,${-radius} ${radius},${-radius}h${width - 2 * radius}q${radius},0 ${radius},${radius}V${bottom}z`

// The drawing, which a screen reader does not read: charts::REQ-007/AC-03 gives it the same content. The call is marked
// pure, or a bundler keeps it, and all of Recharts with it, in an app that uses no chart (charts::CON-004).
const Plot = /* @__PURE__ */ memo(function Plot(props: PlotProps) {
  const { width, height, pixelRatio, axisWidth, ticks, largest, bars, places, labels, series, formatValue, faded, activeFaded } = props
  const hatch = useId()
  const hatchFill = `url(#${hatch})`
  // When the data changes, Recharts draws its old rows once more before it takes the new ones, so a row holds all that
  // drawing it needs
  const rows = useMemo(
    () => bars.map(({ segments }, index): Row => ({ index, segments, place: places[index], faded: faded[index] })),
    [bars, places, faded],
  )
  const scale = largest || 1

  // The amount Recharts stacks for a segment: the one that stands as tall as the segment is drawn
  const drawn = ({ segments, place }: Row, id: string) => {
    const at = segments.findIndex((segment) => segment.id === id)
    return at < 0 ? 0 : (place.heights[at] / height) * scale
  }

  const segment = ({ y, height: tall, payload }: BarShapeProps, { id, color }: BarChartSeries) => {
    const { index, segments, place, faded } = payload as unknown as Row
    const at = segments.findIndex((candidate) => candidate.id === id)
    if (at < 0) return <g />
    const { amount, hatched } = segments[at]
    const { left, width: wide } = place
    const x = axisWidth + left
    // To whole device pixels, so that no light line shows between two segments that meet inside one. The two edges of a
    // segment can both stand half way between two, off by a rounding error each, and have to go the same way.
    const snap = (value: number) => Math.round(value * pixelRatio + 1e-6) / pixelRatio
    const top = snap(y)
    const bottom = snap(y + tall)
    // charts::REQ-002/AC-05
    const radius = at === segments.length - 1 ? Math.min(2, wide / 2, bottom - top) : 0
    const opacity = !faded ? 1 : index === activeFaded ? fadedActiveOpacity : fadedOpacity
    return (
      <g opacity={opacity} data-segment={id} data-datum={index}>
        <path d={column(x, top, wide, bottom, radius)} fill={color} />
        {hatched > 0 && (
          <path
            data-hatched
            d={hatched === amount
              ? column(x, top, wide, bottom, radius)
              : column(x, bottom - (bottom - top) * (hatched / amount), wide, bottom, 0)}
            fill={hatchFill}
          />
        )}
      </g>
    )
  }

  return (
    // Out of the layout, or a flex item or a grid track around the chart could not become narrower than the last drawing
    <div aria-hidden className={"absolute top-0 left-0"}>
      <Recharts
        // Recharts stacks the bars in the order they were first drawn in, whatever their order is now
        key={JSON.stringify(series.map(({ id }) => id))}
        width={width}
        height={topMargin + height + categoryRow}
        data={rows}
        margin={{ top: topMargin, right: 0, bottom: categoryRow, left: 0 }}
        accessibilityLayer={false}
      >
        <defs>
          {/* charts::REQ-002/AC-06 */}
          <pattern id={hatch} width={6} height={6} patternUnits={"userSpaceOnUse"} patternTransform={"rotate(-45)"}>
            <rect x={3} width={3} height={6} fill={"var(--card)"} fillOpacity={0.45} />
          </pattern>
        </defs>
        {/* charts::REQ-003/AC-01 */}
        {ticks.length > 0 && (
          <CartesianGrid vertical={false} syncWithTicks stroke={"var(--border)"} strokeDasharray={"3 3"} shapeRendering={"crispEdges"} />
        )}
        <XAxis dataKey={"index"} hide />
        <YAxis
          width={axisWidth}
          domain={[0, scale]}
          ticks={ticks}
          interval={0}
          axisLine={false}
          tickLine={false}
          tick={({ y, payload }: { y: number | string; payload: { value: number } }) => (
            <text data-value-label x={axisWidth - axisGap} y={y} dy={"0.35em"} textAnchor={"end"} fill={"currentColor"}>
              {formatValue(payload.value)}
            </text>
          )}
        />
        {series.map((one) => (
          <Bar
            key={one.id}
            stackId={"bar"}
            dataKey={(row: Row) => drawn(row, one.id)}
            // charts::REQ-002/AC-08
            isAnimationActive={false}
            shape={(shape: BarShapeProps) => segment(shape, one)}
          />
        ))}
        {labels.map(({ index, text, left }) => (
          <text key={index} data-category-label={index} x={left} y={topMargin + height + categoryBaseline} fill={"currentColor"}>
            {text}
          </text>
        ))}
      </Recharts>
    </div>
  )
})

// What the tooltip says, drawn in the tooltip and announced from the same elements (charts::REQ-007/AC-03)
function TooltipText<Datum extends BarChartDatum>({ datum, bar, series, tooltip, formatValue }: {
  datum: Datum
  bar: BarData
} & Pick<BarChartProps<Datum>, "series" | "tooltip" | "formatValue">) {
  const note = tooltip.note?.(datum)
  return (
    <>
      <div className={"font-semibold wrap-anywhere"}>{tooltip.title(datum)}</div>
      {bar.segments.map(({ id, amount }) => {
        const one = series.find((candidate) => candidate.id === id)
        return one && (
          <div key={id} className={"flex items-start gap-1.5"}>
            <ColourKey color={one.color} className={"mt-1"} />
            <span className={cn(nameClass, "flex-1")}>{one.label}</span>{" "}
            <span className={"ml-3 text-right tabular-nums"}>{tooltip.value?.(amount, datum) ?? formatValue(amount)}</span>
          </div>
        )
      })}
      {note !== undefined && <div className={"wrap-anywhere"}>{note}</div>}
    </>
  )
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high))

// charts::REQ-005/AC-04. It is rendered at the end of the page, out of any ancestor of the chart that clips, and placed
// each time it is drawn, since what it says and the bar under it can change while it is open, and on each scroll that
// leaves it open (charts::REQ-005/AC-06). It is moved from the window's corner rather than set at its place, so that
// the window's edge never narrows it.
const tooltipGap = 6
const windowGap = 8

function Floating({ chart, area, place, children }: {
  chart: RefObject<HTMLElement | null>
  area: RefObject<HTMLElement | null>
  place: Place
  children: React.ReactNode
}) {
  const layer = useRef<HTMLDivElement>(null)
  const { left, width, height } = place
  const stand = useCallback(() => {
    if (!layer.current || !chart.current || !area.current) return
    const own = layer.current.getBoundingClientRect()
    const within = chart.current.getBoundingClientRect()
    const bars = area.current.getBoundingClientRect()
    const [low, high] = own.width > within.width ? [0, document.documentElement.clientWidth] : [within.left, within.right]
    const x = clamp(bars.left + left + width / 2 - own.width / 2, low, high - own.width)
    const y = Math.max(windowGap, bars.bottom - height - tooltipGap - own.height)
    layer.current.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
  }, [chart, area, left, width, height])
  useLayoutEffect(stand)
  useEffect(() => {
    document.addEventListener("scroll", stand, true)
    return () => document.removeEventListener("scroll", stand, true)
  }, [stand])
  return createPortal(
    <div ref={layer} aria-hidden data-chart-tooltip className={floatingClass}>
      {children}
    </div>,
    document.body,
  )
}

// The bar the pointer or the keyboard is on, by its datum's key (charts::REQ-005/AC-07). It stays once its tooltip has
// closed, as the place the arrow keys go on from.
type Active = { key: string; by: "pointer" | "keyboard"; open: boolean }

function BarChart<Datum extends BarChartDatum>({
  label,
  data,
  series,
  categoryLabel,
  formatValue,
  tooltip,
  height = defaultHeight,
  className,
}: BarChartProps<Datum>) {
  const plotRef = useRef<HTMLDivElement>(null)
  const areaRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<SVGTextElement>(null)
  const box = useMeasuredBox(plotRef, probeRef)
  const [active, setActive] = useState<Active | null>(null)

  const { bars, problems } = useMemo(() => readBars(data, series.map(({ id }) => id)), [data, series])
  useDataProblemWarnings("BarChart", problems)

  const layout = useMemo(() => {
    const largest = bars.reduce((most, { total }) => Math.max(most, total), 0)
    const whole = bars.every(({ segments }) => segments.every(({ amount }) => Number.isInteger(amount)))
    const ticks = valueTicks(largest, whole)
    const { width, pixelRatio, textWidth: measure } = box ?? { width: 0, pixelRatio: 1, textWidth: () => 0 }
    const axisWidth = Math.max(minAxisWidth, ...ticks.map((tick) => Math.ceil(measure(formatValue(tick))) + axisGap))
    const areaWidth = Math.max(0, width - axisWidth)
    const placeWidth = areaWidth / Math.max(1, bars.length)
    const wide = barWidth(placeWidth)
    const places = bars.map((bar, index): Place => {
      const heights = segmentHeights(bar, largest, height, pixelRatio)
      return { left: placeWidth * index + (placeWidth - wide) / 2, width: wide, heights, height: heights.reduce((sum, one) => sum + one, 0) }
    })
    const centres = bars.map((_, index) => axisWidth + placeWidth * (index + 0.5))
    const labels = box
      ? layoutLabels(centres, width, measure, (index, previous) => categoryLabel(data[index], previous === null ? null : data[previous]))
      : []
    return { largest, ticks, axisWidth, areaWidth, placeWidth, places, labels }
  }, [bars, box, categoryLabel, data, formatValue, height])
  const { areaWidth, axisWidth, placeWidth, places } = layout

  const index = active ? data.findIndex(({ key }) => key === active.key) : -1
  // charts::REQ-005/AC-07: a datum that comes back does not open the tooltip again
  if (active && index < 0) setActive(null)
  const shown = active?.open && index >= 0 ? index : -1
  const open = shown >= 0

  const close = useCallback(() => setActive((now) => (now?.open ? { ...now, open: false } : now)), [])
  useCloseTooltipOnScroll(open, areaRef, close)
  // charts::REQ-007/AC-04. The pointer opens the tooltip with the focus anywhere on the page, so the key is heard on the
  // page. It goes no further: the tooltip is the surface in front, and a drawer under it stays open.
  useEffect(() => {
    if (!open) return undefined
    const pressed = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.stopPropagation()
      close()
    }
    document.addEventListener("keydown", pressed, true)
    return () => document.removeEventListener("keydown", pressed, true)
  }, [open, close])

  const show = (next: number, by: Active["by"]) => {
    const { key } = data[clamp(next, 0, data.length - 1)]
    if (active?.key !== key || active.by !== by || !active.open) setActive({ key, by, open: true })
  }
  // charts::REQ-005/AC-01
  const pointed = (event: PointerEvent<HTMLDivElement>) => {
    if (data.length === 0 || placeWidth === 0) return
    show(Math.floor((event.clientX - event.currentTarget.getBoundingClientRect().left) / placeWidth), "pointer")
  }
  // charts::REQ-007/AC-02
  const keyed = (event: KeyboardEvent<HTMLDivElement>) => {
    if (data.length === 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: data.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    show(next, "keyboard")
  }

  const text = open && (
    <TooltipText datum={data[shown]} bar={bars[shown]} series={series} tooltip={tooltip} formatValue={formatValue} />
  )
  // Kept while the bars and the active faded bar are the same, so that moving over the bars does not draw them again
  const faded = useMemo(() => data.map((datum) => datum.faded === true), [data])

  return (
    <div className={cn(rootClass, className)}>
      <div ref={plotRef} className={"relative"} style={{ height: topMargin + height + categoryRow }}>
        <svg aria-hidden width={1} height={1} className={"invisible absolute"}>
          <text ref={probeRef}>{sample}</text>
        </svg>
        {box && box.width > 0 && (
          <Plot
            width={box.width}
            height={height}
            pixelRatio={box.pixelRatio}
            axisWidth={axisWidth}
            ticks={layout.ticks}
            largest={layout.largest}
            bars={bars}
            places={places}
            labels={layout.labels}
            series={series}
            formatValue={formatValue}
            faded={faded}
            activeFaded={open && faded[shown] ? shown : -1}
          />
        )}
        {/* charts::REQ-007/AC-01. `application` has a screen reader pass the arrow keys on to the chart. */}
        <div
          ref={areaRef}
          role={data.length > 0 ? "application" : "img"}
          aria-label={label}
          tabIndex={data.length > 0 ? 0 : undefined}
          className={areaClass}
          style={{ left: axisWidth, top: topMargin, width: areaWidth, height }}
          onPointerMove={pointed}
          onPointerDown={pointed}
          onPointerLeave={close}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) show(0, "keyboard")
          }}
          onBlur={close}
          onKeyDown={keyed}
        >
          {open && places[shown].height > 0 && (
            <div
              data-active-bar
              className={activeBarClass}
              style={{ left: places[shown].left, bottom: 0, width: places[shown].width, height: places[shown].height }}
            />
          )}
        </div>
      </div>
      {series.length > 1 && (
        <ul className={legendClass}>
          {series.map(({ id, label: name, color }) => (
            <li key={id} className={legendItemClass}>
              <ColourKey color={color} className={legendKeyClass} />
              <span className={nameClass}>{name}</span>
            </li>
          ))}
        </ul>
      )}
      {/* charts::REQ-007/AC-03 */}
      <div role={"status"} className={"sr-only"}>
        {active?.by === "keyboard" && text}
      </div>
      {open && (
        <Floating chart={plotRef} area={areaRef} place={places[shown]}>
          {text}
        </Floating>
      )}
    </div>
  )
}

export { BarChart }
