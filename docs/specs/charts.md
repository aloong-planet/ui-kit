# Charts

> Related: [components](components.md), [theming](theming.md), [package](package.md)

## Problem Statement

People read amounts over time or across categories: how much was used each day, and which part of it came from where.
A table gives every number but not the shape of the change, and a chart each app draws for itself has its own axes,
colours and tooltips, and usually cannot be read without a pointer.

## Solution

Charts are a category of their own beside the kit's other components. `BarChart` is its first component: one bar for
each category, split into stacked segments, with a value axis, labels under the bars, a tooltip and a legend. The app
passes the amounts, the words and the series' colours. The controls that choose what a chart shows stay in the app.

## Terms

- **Datum**: what one bar shows: its amount for each series.
- **Series**: one thing measured across all the bars, with one name and one colour.
- **Segment**: the part of a bar that shows one series.
- **Hatched part**: the part of a segment the app sets apart with diagonal stripes. What it means is the app's to say.

## Functional Requirements

### charts::REQ-001 What the app passes

`@aloong-planet/ui` exports `BarChart`, `BarChartProps`, `BarChartDatum` and `BarChartSeries`.

| Prop | Required | What it is |
|---|---|---|
| `label` | yes | The chart's accessible name |
| `data` | yes | The datums, in the order the bars stand from left to right |
| `series` | yes | The series, in the order the segments stand from the foot of a bar up |
| `categoryLabel` | yes | Writes the label under a bar, given its datum and the datum of the label before it, or `null` for the first |
| `formatValue` | yes | Writes an amount, on the value axis and in the tooltip |
| `tooltip` | yes | What the tooltip says: charts::REQ-005 |
| `height` | no | The height of the bars' area in pixels, 88 when not given |
| `className` | no | The chart's width and place in the layout |

| Field of a datum | Required | What it is |
|---|---|---|
| `key` | yes | A string no other datum has |
| `values` | yes | An amount by series `id`; a series with no entry counts as 0 |
| `hatched` | no | By series `id`, how much of that series' amount is hatched |
| `faded` | no | Draws the whole bar faded |

| Field of a series | Required | What it is |
|---|---|---|
| `id` | yes | A string no other series has |
| `label` | yes | Its name in the tooltip and the legend |
| `color` | yes | Any CSS colour, such as `var(--chart-1)` or an app token |

- charts::REQ-001/AC-01: Omitting a required prop or field fails the type check.
- charts::REQ-001/AC-02: A datum can carry fields of the app's own, and `categoryLabel` and the functions of `tooltip`
  receive it with them.
- charts::REQ-001/AC-03: The chart is as wide as its place in the layout and follows a change of that width.

### charts::REQ-002 Bars

- charts::REQ-002/AC-01: Each datum has one place, all the same width, and its bar stands in the middle of it. The
  tallest bar fills the height of the bars' area, and every bar's height is in proportion to its total.
- charts::REQ-002/AC-02: A bar's segments stack in the order of `series`, the first at the foot, each as tall as its
  amount's share of the bar.
- charts::REQ-002/AC-03: A bar whose total is above 0 is at least 2px tall and a segment whose amount is above 0 at
  least 1px, whatever their share. A datum whose total is 0 has no bar and keeps its place.
- charts::REQ-002/AC-04: A bar is as wide as its place less 15% of the place's width, the 15% at most 10px, and at most
  80px wide.
- charts::REQ-002/AC-05: The top segment of a bar has 2px top corners, and every other corner is square.
- charts::REQ-002/AC-06: The hatched part of a segment lies at its foot, in the segment's colour with diagonal stripes of
  the card's ground at 45% opacity over it: 3px wide, 3px apart and falling to the right at 45°. An amount in
  `hatched` above the series' amount counts as the whole amount.
- charts::REQ-002/AC-07: A faded bar is drawn at 16% opacity, and at 50% while it is the active bar (charts::REQ-005).
- charts::REQ-002/AC-08: Nothing moves as the chart appears or its data changes.

### charts::REQ-003 Value axis

- charts::REQ-003/AC-01: The axis stands left of the bars: labels from 0 up, each with a 1px dashed `--border` line
  across the bars' area, behind the bars, at the height a bar of that amount reaches. The bars' area starts 9px under
  the chart's top, which is the room half of the topmost label takes.
- charts::REQ-003/AC-02: The labels are the multiples of one step, from 0 to the last that does not exceed the tallest
  bar's total. The step is the smallest of 1, 2 or 5 times a power of ten, fractions included, that gives at most five
  labels above 0; when every amount drawn is a whole number, the step is at least 1.
- charts::REQ-003/AC-03: The labels are `text-xs` in `--muted-foreground`, end 6px left of the bars' area and are never
  cut: the axis is 32px wide, or as wide as its longest label and that space need.
- charts::REQ-003/AC-04: When every total is 0, there are no labels and no lines.

### charts::REQ-004 Category labels

- charts::REQ-004/AC-01: A label stands under its bar's middle, `text-xs` in `--muted-foreground`, its baseline 15px
  under the bars' area in a row 20px high, moved sideways at the ends of the row so that it stays within the chart.
- charts::REQ-004/AC-02: Labels never overlap: at least 4px stands between two. Where they do not fit, the later of two
  that collide is left out, from left to right, until the rest fit. At least one label stays.
- charts::REQ-004/AC-03: `categoryLabel` is given the datum of the nearest earlier label that is shown, so a label can
  carry a month or a year only where it changes, also after labels were left out.
- charts::REQ-004/AC-04: A datum whose label is an empty string has none, and is no earlier label for the next.

### charts::REQ-005 Tooltip

| Field of `tooltip` | Required | What it writes |
|---|---|---|
| `title` | yes | The first line, from the datum |
| `value` | no | A series' amount, from the amount and the datum; `formatValue` writes it when not given |
| `note` | no | A last line, from the datum; none when it gives `undefined` |

- charts::REQ-005/AC-01: The pointer over a datum's place, at any height of the bars' area, makes its bar the active
  bar; leaving the bars' area ends that.
- charts::REQ-005/AC-02: The active bar has a 1px `--primary` outline 1px outside it, and its tooltip shows at once: the
  title in semibold, then one line for each series whose amount is above 0, in the order of `series`, then the note. A
  series' line has a 10px key in its colour, its name 6px after it, and the amount at the line's end, at least 18px
  after the name.
- charts::REQ-005/AC-03: The tooltip has the ground, text colour, text size, corners, padding, widest width and shadow
  of the kit's tooltip ([components::REQ-008](components.md)) and stands in front of the page as it does
  ([components::REQ-001/AC-06](components.md)).
- charts::REQ-005/AC-04: The tooltip stands 6px above its bar, centred on it, moved sideways to stay within the chart,
  or within the window where the chart is narrower than the tooltip, and down to stay 8px below the window's top edge.
  Nothing that clips the chart clips it.
- charts::REQ-005/AC-05: The pointer passes through the tooltip to the bars behind it.
- charts::REQ-005/AC-06: The tooltip closes when anything outside it scrolls or the window is resized, and opens again at
  the pointer's next move over the chart. The scroll the browser makes to bring the chart into view as it takes keyboard
  focus leaves the tooltip open, as [components::REQ-014/AC-01](components.md) has it for a tooltip's trigger.
- charts::REQ-005/AC-07: When the data changes under a resting pointer, the tooltip follows its datum, by `key`, and
  closes when that datum is gone.
- charts::REQ-005/AC-08: A datum with no bar (charts::REQ-002/AC-03) has no outline, and its tooltip stands above the foot
  of its place.

### charts::REQ-006 Legend

- charts::REQ-006/AC-01: With two series or more, a legend under the category labels lists every series in the order of
  `series`: a 10px swatch in its colour and its name 6px after it, `text-xs` in `--muted-foreground`. It starts 6px
  under the labels' row, has 16px between two entries, and wraps where the chart is too narrow for one line, with 4px
  between two lines. With one series there is no legend.

### charts::REQ-007 Keyboard and screen readers

- charts::REQ-007/AC-01: The bars' area is one stop in the Tab order, with the keyboard focus outline of
  [components::REQ-001/AC-01](components.md), and is announced under `label`.
- charts::REQ-007/AC-02: On keyboard focus the first bar becomes the active bar. → and ← move to the next and the previous
  datum, those without a bar included, and stop at the ends; Home and End move to the first and the last.
- charts::REQ-007/AC-03: The active bar reached by keyboard shows its tooltip as it does under the pointer, and
  everything the tooltip says is announced.
- charts::REQ-007/AC-04: Esc closes the tooltip, opened by pointer or keyboard, and the focus stays. A drawer or a
  dialog the chart stands in stays open, and closes at the next press. Leaving the chart with the keyboard closes the
  tooltip too.

## Constraints

### charts::CON-001 The shared component rules (direct acceptance)

Applies to: every chart. [components::CON-001](components.md), [components::CON-002](components.md),
[components::REQ-001/AC-04](components.md) and [components::REQ-015](components.md) hold for a chart as for any other
component. As an exception to [components::CON-003](components.md), a chart takes from its counterpart the library that
draws it, and none of its source. In Storybook the charts stand in a group of their own, Charts.

### charts::CON-002 A series' colour is the app's (direct acceptance)

Applies to: the colour of a segment, a legend swatch and a tooltip's colour key, as an exception to
[components::CON-004](components.md). The chart draws the colour the app passes and picks none itself. Every other
colour of a chart follows components::CON-004.

### charts::CON-003 Corners of marks (direct acceptance)

Applies to: bars, legend swatches and the tooltip's colour keys, as an exception to
[theming::REQ-008/AC-01](theming.md). A bar's corners are those of charts::REQ-002/AC-05; a swatch and a colour key
have 3px corners.

### charts::CON-004 Nothing more to install (direct acceptance)

Applies to: every consumer. The kit brings the library its charts are drawn with, and everything that library needs
beyond React. The code of the charts is left out of the bundle of an app that imports no chart.

## Failure modes and boundaries

- **No data**: the bars' area keeps its height and is empty, with no labels; a legend still shows. It takes no keyboard
  focus.
- **An amount that is negative, infinite or not a number**: in `values` or `hatched`, it counts as 0 everywhere in the
  chart, and in development the chart logs one console warning naming the datum's `key` and the series; a production
  build logs nothing.
- **An amount above 0 under an `id` no series has**: it is not drawn and not counted in the total. In development the
  chart logs one console warning for each such `id`, naming it and the first datum that has it; a production build logs
  nothing.
- **A series hidden by the app**: the app leaves it out of `series` and out of every datum; the others keep their colours
  (charts::CON-002).
- **More series than the theme's chart colours**: the app passes colours of its own.
- **Hundreds of bars in a narrow chart**: the bars keep charts::REQ-002/AC-04's share of their place and may be thinner
  than 1px; the active bar's tooltip and the keyboard still reach each of them.
- **A series name or a title longer than the tooltip is wide**: it wraps.

## Implementation Decisions

Each decision carries its reason and the alternative it rejected (this repository keeps decisions in its specs; see
`AGENTS.md`).

- **The component is `BarChart`, and stacking is how it draws several series.** Mantine, Tremor, MUI X and Cloudscape
  name it so and make stacking a property of it. Rejected: a component for each form, as Carbon lists a stacked bar
  chart, under which every further form is another component; and a name for a use, such as a trend chart.
- **Axes, grid lines, tooltip and legend are inside; what chooses the data is outside.** shadcn/ui's dashboard keeps
  the range switch in the card's header, outside its chart. The app also owns the card around the chart, any note
  beside it, and adding amounts up by day, week or month. Rejected: switches built into the chart, as Cloudscape
  builds in a filter of the series, since each app offers its own choices.
- **Drawn with Recharts, behind one component whose props carry what the kit guarantees.** It is what shadcn/ui's
  `chart` is built on, and further charts share its scales, axes and stacking. The owner's choice. The pointer and the
  keyboard are the kit's own work: Recharts' own has no Home or End and leaves its tooltip open on a scroll.
  Rejected: drawing with no library, which an app loads faster but has every further chart written from nothing; and
  shadcn/ui's parts alone, with which each app assembles its own chart and the type check cannot require the texts of
  components::CON-001.
- **The kit's type scale and tooltip, also in a chart** (charts::REQ-003/AC-03, charts::REQ-004/AC-01,
  charts::REQ-005/AC-03). The owner's choice. Rejected: smaller axis text and a tooltip of the chart's own.
- **A series' colour is required** (charts::CON-002), so leaving a series out never repaints the others, and a colour
  that already means something in the app stays with it. Rejected: colours given out in the order of the series.
- **Five chart colours, the same in every theme** (`--chart-1` to `--chart-5`, [theming](theming.md)
  `theming::REQ-004`): they stand for data, which a change of theme does not change. Bright colours in the manner of
  Grafana's series colours, the owner's choice; in light the green, the yellow and the lilac are a little deeper than in
  dark, also the owner's choice. In light and in dark alike, under simulated protanopia and deuteranopia any two differ
  by at least 8 in OKLab (×100), and by at least 15 in full colour vision, since a missing segment can bring any two
  together. In dark each has 3:1 against every theme's `--card` and `--background`, WCAG 2.x SC 1.4.11's bar for
  graphics, which the kit adopts for these five in dark only; in light some fall below it, the owner's choice, and the
  legend, the tooltip and the readout of charts::REQ-007 name every series. Rejected: shades of the theme's
  `--primary`, which cannot be told apart in thin segments; colours in light that reach 3:1 there, with which the
  yellow turns brown.
- **A hatched part is a share of an amount, not a series of its own** (charts::REQ-002/AC-06), so the legend and the
  tooltip keep one entry for each series. Rejected: a pattern on a series.
- **Tiny amounts stay visible** (charts::REQ-002/AC-03): a reader can tell a little from nothing. Rejected: exact
  heights, under which a small segment disappears; the tooltip gives the exact amount.
- **The pointer passes through the tooltip** (charts::REQ-005/AC-05), unlike the kit's tooltip: it would otherwise cover
  the neighbouring bars and hold the pointer. This departs from the "hoverable" condition of WCAG 2.1 SC 1.4.13; the
  keyboard reaches the same content.
- **The whole height of a place is its target** (charts::REQ-005/AC-01), so a bar 2px tall can be pointed at. Rejected:
  the bar alone.
- **Every value can be read without a pointer** (charts::REQ-007), one bar at a time. Rejected: a hidden table beside
  the chart, which repeats the same content to a screen reader.

## Out of Scope

- **Bars side by side, horizontal bars, shares of 100%, negative amounts, and other kinds of chart**: no consumer needs
  them yet; each can be added without breaking a caller.
- **A second value axis**: two scales in one chart suggest a relation the data does not have.
- **Pressing a bar or a legend entry, zooming and exporting**: no consumer needs them yet.
- **A table of the data**: an app that wants one uses the kit's [table](table.md).
- **A message for an empty chart**: the app shows its own in the chart's place.
