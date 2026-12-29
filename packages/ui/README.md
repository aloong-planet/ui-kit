# @aloong-planet/ui

React components and themes, built on shadcn/ui and styled by your own Tailwind CSS v4. Requires React 19.

## Setup

Both steps go in your app's Tailwind CSS v4 entry stylesheet:

1. Import the kit's theme stylesheet after Tailwind CSS: `@import "@aloong-planet/ui/theme.css";`.
2. Register the package's files as a Tailwind source, so that the class names inside the kit's components are
   compiled: `@source "../node_modules/@aloong-planet/ui/dist";` (the path is relative to the stylesheet).

```css
@import "tailwindcss";
@import "@aloong-planet/ui/theme.css";
@source "../node_modules/@aloong-planet/ui/dist";
```

Without the second step the components render unstyled, and nothing reports an error.

## Theme, light/dark and look

```tsx
import { ThemeProvider } from '@aloong-planet/ui'

root.render(
  <ThemeProvider theme={settings.theme} mode={settings.mode} look={settings.look}>
    <App />
  </ThemeProvider>,
)
```

- `theme` is <!-- members: Theme -->`purple` (the default), `blue`, `amber` or `green`.
- `mode` is <!-- members: Mode -->`system`, `light` or `dark`. With `system`, light/dark follows the system appearance, also when it
  changes while the page is open.
- `look` is <!-- members: Look -->`glass` (the default) or `lifted`, and sets what the page and the components are made of: in `glass`
  controls are clear glass, a chosen item takes a tint of the theme's colour (in `green`, a green edge), popups, drawers
  and dialogs are frosted and keyboard focus has a glow; in `lifted` cards and popups are opaque sheets on a grey page, a
  choice sits recessed and the chosen one rises. The prop is optional.
- The kit stores nothing. Your app reads the preference from its own settings, stores it, and passes it in. An
  unknown value is taken as `purple`, `system` or `glass`.
- Use one ThemeProvider per document: every ThemeProvider writes the same root element, where the theme is the
  `data-theme` attribute, light/dark is the class `dark` and the look is the `data-look` attribute.

### Before the first frame

A page that renders before the ThemeProvider mounts first shows the root's defaults: purple, `glass`, and light unless
the root already carries `dark`. To make the first frame show the final theme, light/dark and look, call the apply
function before anything renders: in an Electron preload script, or in a classic (not `type="module"`) script in the
page's `<head>`, bundled from this:

```ts
import { applyTheme } from '@aloong-planet/ui/apply-theme'

applyTheme(theme, mode, look) // look is optional: `glass` when left out
```

It loads no React, and resolves `system` against the system appearance at the moment of the call. An Electron app
whose content security policy allows only `script-src 'self'` passes the preference from its main process and applies
it in its preload script.

## Tables

```tsx
import { Table, type TableColumn } from '@aloong-planet/ui'

type Project = { id: string; name: string; status: string; issues: number }
const columns: TableColumn<Project>[] = [
  { id: 'name', header: dict.project, value: row => row.name, sortable: true },
  { id: 'status', header: dict.status, value: row => row.status,
    filter: { label: dict.filterStatus, allLabel: dict.allStatuses, options: statusOptions } },
]

function Projects({ rows }: { rows: Project[] }) {
  return <Table aria-label={dict.projects} rows={rows} columns={columns} rowKey={row => row.id}
    search={{ label: dict.searchProjects, placeholder: dict.searchHint }} emptyMessage={dict.noMatches}
    rowLink={row => ({ href: `/projects/${encodeURIComponent(row.id)}`, label: row.name })} />
}
```

A filter option has a `value` and a display `label`. Column filters match the underlying `value` exactly. Search matches values across columns unless a column sets `searchable: false`. Use `cell` to format a value or render a separate action. Return `null` from `rowLink` for records without destinations.

To make **only the name cell** open details, give the column a `cellAction` and omit `rowLink`. The cell keeps its table semantics; a native link inside it covers the value and padding:

```tsx
const nameColumn: TableColumn<Project> = {
  id: 'name', header: dict.project, value: row => row.name,
  cellAction: row => ({ href: `/projects/${encodeURIComponent(row.id)}`, label: row.name }),
}
```

For a detail drawer instead, use `cellAction: row => ({ label: row.name, onClick: () => setDetail(row) })`. A keyboard-operable button inside the cell covers the same area; the app renders the detail view. Return `null` to omit the action for a particular record. When using `rowLink` as well, it applies to the remaining cells, not to a cell with its own action. Controls inside custom cell content keep their own clicks. An embedded Web Component owns the area of its host, including any controls in its shadow tree; the surrounding cell padding still activates the cell action.

The default `compact` density uses 8px cell padding. Use `density="middle"` for 12px vertical and 8px horizontal padding, or `density="spacious"` for 16px on all sides. Set `bordered` at any density to draw a grid.

Group columns by nesting `children` under a unique `id` and `header`. The `TableColumnDefinition<Row>` type accepts both leaves and groups. The following report pins the first and last columns, sets a minimum table width of 960px and keeps all header tiers visible within a 360px scroll area.

```tsx
<Table aria-label={dict.projects} rows={rows} rowKey={row => row.id} emptyMessage={dict.noMatches}
  columns={[columns[0], { id: 'activity', header: dict.activity, children: [columns[1],
    { id: 'issues', header: dict.issues, value: row => row.issues, sortable: true },
  ] }]}
  density="middle" bordered scroll={{ x: 960, y: 360 }} fixedColumns="both"
  summary={visible => ({ name: dict.total, issues: visible.reduce((sum, row) => sum + row.issues, 0) })} />
```

`summary` receives the filtered rows in display order, including an empty array when no rows match (with `pagination` alone, below, the current page's rows, and every matching row as a second argument). Return content keyed by leaf ID. Omitted cells stay blank. Use `fixedColumns="first"` or `"last"` to pin just one edge. Both scroll dimensions are optional and measured in pixels. In a narrow or shallow viewport, fixed cells scroll with the table on any axis where they would leave less than one line-height for the records. They pin again when space permits.

Give `pagination` to page the matching rows, starting at its `pageSize`. Its texts come from your dictionary, and `pageSizes` adds a select for the page size. Changing the search text, a filter, the sort or the page size shows page 1.

```tsx
<Table aria-label={dict.projects} rows={rows} columns={columns} rowKey={row => row.id} emptyMessage={dict.noMatches}
  pagination={{
    'aria-label': dict.projectPages, previousLabel: dict.previousPage, nextLabel: dict.nextPage,
    pageLabel: page => dict.pageNumber(page),
    rangeLabel: ({ from, to, total }) => dict.range(from, to, total),
    pageSizes: { label: dict.perPage, options: [10, 20, 50], optionLabel: size => dict.sizeOption(size) },
    pageSize: 20,
  }} />
```

To load one page at a time, also give `remote={{ state, total, onChange }}` and pass that page as `rows`. The table then shows `rows` as supplied and does not search, filter, sort or page them, and `summary` receives them alone. Each change in its controls calls `onChange` with the whole new state (`search`, `filters`, `sort`, `page` and `pageSize`, the `TableQuery` type), which your app keeps, passes back as `state` and uses to load the next page; `total` is the number of records in the whole result. The table has no loading state. `Pagination` is also exported for lists that are not tables; it takes `page`, `pageSize`, `total` and `onPageChange` beside the same texts.

## Charts

```tsx
import { BarChart, type BarChartDatum } from '@aloong-planet/ui'

type Day = BarChartDatum & { day: Date }

<BarChart<Day>
  label={dict.usePerDay}
  data={days.map(({ day, solar, grid }) => ({ key: day.toISOString(), day, values: { solar, grid } }))}
  series={[
    { id: 'solar', label: dict.solar, color: 'var(--chart-1)' },
    { id: 'grid', label: dict.grid, color: 'var(--chart-2)' },
  ]}
  categoryLabel={({ day }, previous) => formatDay(day, previous?.day)}
  formatValue={formatShort}
  tooltip={{ title: ({ day }) => formatFullDay(day), value: formatExact, note: totalOf }}
/>
```

One bar stands for each entry of `data`, from left to right, with a segment for each series, the first at the foot. Give
every entry a unique `key`, and its amounts in `values` by series `id`. Fields of your own, such as `day`, reach
`categoryLabel` and the functions of `tooltip`.

- `color` is any CSS colour. `theme.css` has five for charts, `--chart-1` to `--chart-5`, which are the same in every
  theme, some a little deeper in light than in dark, and can be told apart with a colour vision deficiency. In light
  some of them are still pale against a white card.
- `categoryLabel` also receives the entry of the label before it, or `null`, so it can write the month only where it
  changes. Labels that would overlap are left out.
- `hatched` in an entry, also by series `id`, says how much of an amount to draw with stripes, such as an estimate.
  `faded` draws the whole bar faded.
- `height` is the height of the bars' area in pixels, 88 when left out. `className` sets the chart's width.
- To hide a series, leave it out of `series` and out of `values`. An amount under an unknown `id` is not drawn, and a
  negative, infinite or `NaN` amount counts as 0; both log a warning in development.

The keyboard reaches the chart with Tab and its bars with the arrow keys, Home and End. An app that uses no chart does not
load the charts' code.

## Application navigation

```tsx
import { Sidebar, Breadcrumb } from '@aloong-planet/ui'

const projects = { href: '/projects', label: dict.projects }

function ProjectNavigation() {
  return (
    <>
      <Sidebar
        aria-label={dict.mainNavigation}
        groups={[{ id: 'workspace', label: dict.workspace, items: [projects] }]}
        currentHref={projects.href}
      />
      <Breadcrumb aria-label={dict.pageHierarchy} ancestors={[projects]} current={project.name} />
    </>
  )
}
```

Use `currentHref` to highlight the active section, including on its detail pages. Give each navigation landmark its own accessible name. For a top-level page, pass an empty `ancestors` array.

## Touch-friendly buttons

```tsx
import { Button } from '@aloong-planet/ui'

<Button variant="primary" size="lg">Save changes</Button>
```

Use `size="lg"` on a `default`, `primary`, `danger` or `ghost` text button for a target 44px tall and at least 44px wide. A leading icon is optional. Link buttons take their size from the surrounding text.

## Collapsible details

```tsx
import { Collapsible } from '@aloong-planet/ui'

<Collapsible label="Build details" defaultOpen>
  <p>{build.summary}</p>
</Collapsible>
```

With neither `open` nor `defaultOpen`, the disclosure starts closed. Pass `open` to control it from the app. The optional `onOpenChange` callback reports the state the user requested. Closing unmounts the detail, so keep any draft or cached result your app needs across openings in the parent.

## Standalone toggle

```tsx
import { Toggle } from '@aloong-planet/ui'

<Toggle pressed={bold} onPressedChange={setBold}>Bold</Toggle>
```

Keep the text label the same in both states. `onPressedChange` reports the state the user requested. When you pass `pressed`, your app decides whether to apply that request. To let the button manage its own state, omit `pressed`. It starts off by default. Set `defaultPressed` to `true` to start it pressed.

## Switches

```tsx
import { Switch } from '@aloong-planet/ui'

<Switch label={dict.emailNotifications} checked={notify} onCheckedChange={setNotify} />
```

Use a switch for a setting that takes effect as soon as it changes; for an option a form submits later, use a
checkbox. `label` is required: it stands before the switch and is its name in both states, so the switch takes no
`aria-label`. A click on the switch or its label, Space or Enter requests the opposite state through
`onCheckedChange`; when you pass `checked`, your app decides whether to apply it. Without `checked`, the switch starts
off, or on with `defaultChecked`. With `name`, a form submits `"on"` under that name while the switch is on and nothing
while it is off or disabled. `disabled` mutes it, and `className` places it; a long label wraps within the width it is given.

## Checkboxes

```tsx
import { Checkbox, CheckboxGroup } from '@aloong-planet/ui'

<Checkbox label={dict.acceptTerms} name="terms" />
<CheckboxGroup
  label={dict.emailMeAbout}
  name="topics"
  options={[
    { value: 'releases', label: dict.releases },
    { value: 'tips', label: dict.tips },
  ]}
  value={topics}
  onValueChange={setTopics}
  error={topicsError}
/>
```

Use a checkbox for an option a form submits, or for a choice the person confirms. `label` is required: the box stands
before it and is named by it, so neither component takes an `aria-label`. A click on the box or its label, or Space,
requests the opposite state through `onCheckedChange`; Enter does nothing. `indeterminate` shows a dash, announced as
partly checked, for a box that stands for a set some of whose items are ticked; your app keeps it until it clears it.
With `name`, a form submits `value`, or `"on"`, while the box is ticked and not disabled.

`CheckboxGroup` stacks one box per option under its label and is announced as a group. Its value is the array of the
ticked options' values, reported through `onValueChange` in the order of `options`, however the boxes were ticked; a
value none of the options has is kept as you passed it. With `name`, a form submits each ticked value under that name,
leaving out disabled boxes.
`error` shows your message under the boxes, marks the group invalid and draws every unticked box with the error border.
`disabled` mutes a box, a whole group, or one option; `className` places it, and long labels and messages wrap within
the width it is given.

## Radio groups

```tsx
import { RadioGroup } from '@aloong-planet/ui'

<RadioGroup
  label={dict.plan}
  name="plan"
  options={[
    { value: 'starter', label: dict.starter },
    { value: 'team', label: dict.team },
  ]}
  value={plan}
  onValueChange={setPlan}
  error={planError}
/>
```

Use a radio group for a question with a few answers, of which the person chooses exactly one. `label` is required: it
stands above the answers and names the group, so it takes no `aria-label`. No answer is chosen until the person chooses
one, unless you pass `value` or `defaultValue`; `value` is `null` while none is chosen, and once an answer is chosen
nothing in the group returns it to none. A click on an answer or its label, an arrow key, or Space on the focused answer
chooses it and reports its value through `onValueChange`; choosing the chosen answer again reports nothing. Tab enters
the group on the chosen answer, or on the first enabled one. A value none of the options has is kept as you passed it,
with no answer shown as chosen. With `name`, a form submits the chosen value under that name, unless that answer is
disabled.

Answers stack; `orientation="horizontal"` puts them in a row that wraps. `error` shows your message under the answers,
marks the group invalid and draws every unchosen answer with the error border. `disabled` mutes the whole group, or one
option; `className` places it, and long labels and messages wrap within the width it is given.

## Sliders

```tsx
import { Slider } from '@aloong-planet/ui'

<Slider
  label={dict.volume}
  value={volume}
  onValueChange={setVolume}
  formatValue={(v) => `${v}%`}
/>

<Slider
  label={dict.price}
  min={0}
  max={1000}
  step={10}
  defaultValue={[120, 480]}
  onValueCommit={setPrice}
  formatValue={(v) => `$${v}`}
  formatRange={([lo, hi]) => `$${lo} – $${hi}`}
  thumbLabels={[dict.minPrice, dict.maxPrice]}
/>
```

Use a slider to set a number within known bounds, or a range between two numbers, where the position matters more
than typing an exact figure. `label` is required and stands above the track; the value, written by your
`formatValue`, stands at the end of its line. A number gives one thumb; a pair `[number, number]` gives two thumbs, and
then `formatRange` writes the text shown and `thumbLabels` name the lower and the upper thumb for screen readers.
`min`, `max` and `step` default to 0, 100 and 1.

Dragging a thumb, or a press on the track, moves the nearer thumb and reports each value through `onValueChange`, then
the final value once through `onValueCommit` when the pointer is released. The arrow keys move a thumb one step, Page
Up and Page Down ten steps, Home and End to the bounds. In a range a thumb stops where it meets the other. With `name`,
a form submits the value, a range as two values. A form reset takes the slider back to its `defaultValue`, or keeps
showing your `value`, without calling `onValueChange` or `onValueCommit`; a reset your `onReset` cancels leaves it as
it is. A value outside the bounds is drawn held within them, with a console
warning in development. `disabled` mutes the whole slider; `className` sizes and places it.

## Comboboxes

```tsx
import { Combobox } from '@aloong-planet/ui'

<Combobox
  label={dict.country}
  emptyText={dict.noCountryMatches}
  name="country"
  groups={[
    { heading: dict.europe, options: [{ value: 'fi', label: dict.finland }, { value: 'is', label: dict.iceland }] },
    { heading: dict.asiaPacific, options: [{ value: 'nz', label: dict.newZealand }] },
  ]}
  value={country}
  onValueChange={setCountry}
  error={countryError}
/>

<Combobox
  multiple
  label={dict.notify}
  emptyText={dict.noOneMatches}
  removeLabel={(name) => dict.remove(name)}
  options={people}
  defaultValue={['ana']}
/>
```

Use a combobox when the person chooses from a list too long to scan and finds the item by typing part of its name. Only
items on the list can be chosen; for free text use a text field. `label` is required: it stands above the field and
names it, so it takes no `aria-label`. `emptyText` is required and shows in the popup when nothing matches what was
typed. Typing filters the items by their labels, ignoring case and accents, and keeps each group's heading while one of
its items shows; Down Arrow, a click on the field or on its chevron opens the full list. The arrow keys move a highlight
with the focus staying in the field, Enter or a click chooses, and Esc closes the popup leaving the choice as it was.

One item is chosen at a time: `value` is the chosen item's value or `null`, and choosing reports it through
`onValueChange`. Leaving the field shows the chosen item's label again, so text that names no item is dropped; deleting
all the text and leaving chooses nothing and reports `null`. With `multiple`, the value is an array and each chosen item
shows as a chip in the field; choosing a chosen item again removes it, as does its chip's remove button, which
`removeLabel` names from the item's label, or Backspace in an empty field for the last chip. A value none of the items
holds is kept as you passed it and shows nothing. With `name`, a form submits each chosen value under that name, and
nothing when none is chosen. A form reset takes a combobox left to itself back to its `defaultValue`, or to nothing
chosen, or keeps showing your `value`, drops text typed and not chosen, and does not call `onValueChange`; a reset your
`onReset` cancels leaves it as it is. `error` shows your message under the field and marks it invalid; `disabled` mutes the whole
combobox; `className` sizes and places it.

## Text fields

```tsx
import { TextField } from '@aloong-planet/ui'

<TextField
  ref={nameField}
  label={dict.name}
  value={name}
  onValueChange={setName}
  onKeyDown={(event) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
    start()
  }}
  error={name ? undefined : dict.enterName}
  autoComplete="off"
  spellCheck={false}
  monospace
/>
```

The `onKeyDown` guard skips the Return that commits text typed with an input method (Chinese, Japanese, Korean), which
some browsers mark only with `keyCode` 229.

`label` is required: it is shown above the field and is the field's name, so the field takes no `aria-label`. Every
other prop of a text input reaches the input, `ref` included, so your app can call `focus()` and `select()` on it.
`className` sets the field's width. Pass the message as `error` while the value cannot be accepted: it shows under the
field, marks the field invalid, describes it, and is announced politely when it appears or changes. An empty string is
no error. `monospace` sets the typed text and the placeholder in `font-mono`.

Pass `type="password"` for a password or an API key: the browser hides the characters. Set `autoComplete` as well,
to `current-password` or `new-password`, so that a password manager knows which one the field holds.

For a longer answer over several lines, use `TextArea`. It takes the same `label`, `error`, `monospace`, `className`
and `ref` as `TextField`, and every prop of a `<textarea>`; `onValueChange` reports the new text. `rows` sets its
height in lines, 3 by default, and the person can drag its corner to make it taller. Return inserts a line break, so
the text area never submits the form it is in.

```tsx
import { TextArea } from '@aloong-planet/ui'

<TextArea label={dict.summary} value={summary} onValueChange={setSummary} rows={5} />
```

## One-time code fields

```tsx
import { OtpField } from '@aloong-planet/ui'

<OtpField
  label={dict.verificationCode}
  slotLabel={(position, length) => dict.digitOf(position, length)}
  length={6}
  groups={[3, 3]}
  value={code}
  onValueChange={setCode}
  onComplete={verify}
  error={refused ? dict.codeExpired : undefined}
/>
```

Use a one-time code field for a short code a person receives by message or from an authenticator app. `label` is
required: it stands above the slots and names the first one; `slotLabel` names every other slot for screen readers,
`position` counting from 1. `length` gives the number of slots, and `groups` splits them with a separator, its sizes
adding up to `length`. `characters` is `"digits"` by default, or `"letters-and-digits"`.

Typing fills a slot and moves on, Backspace steps back, and pasting fills the slots from the focused one. Every change
reports the code through `onValueChange`, and `onComplete` is called when the code reaches `length` characters. The
first slot offers itself to the system's autofill as a one-time code, unless you pass another `autoComplete`. With
`name`, a form submits the code. Whether or not it has a `name`, the field stops the form it is in from submitting while
it holds part of a code: the browser's own validation stops it and puts the focus back in the slots. A form reset takes
the field back to its `defaultValue`, or to no code, or keeps showing your `value`, without calling `onValueChange` or
`onComplete`; a reset your `onReset` cancels leaves it as it is. `error` shows your message
under the slots and marks every slot invalid; `disabled` mutes the whole field.

## Native selects

```tsx
import { NativeSelect } from '@aloong-planet/ui'

<NativeSelect
  label={dict.country}
  groups={[
    { heading: dict.europe, options: [{ value: 'ie', label: dict.ireland }, { value: 'nl', label: dict.netherlands }] },
    { heading: dict.asiaPacific, options: [{ value: 'nz', label: dict.newZealand }] },
  ]}
  value={country}
  onValueChange={setCountry}
  name="country"
/>
```

`NativeSelect` is the browser's own `<select>` in the text field's box: a click opens the system's own list, or its
picker on a touch screen, and typing letters moves to the option they begin. Use it in forms where the system's
picker serves people better than the kit's `Select`. It takes `label`, `error` and `className` as `TextField` does,
and `disabled` and `name`. Pass `options`, or `groups` of options under a heading; an option can be `disabled`. It
always holds a value: pass `value` or `defaultValue`, and `onValueChange` reports the chosen option's value. With
`name`, a form submits the value, or nothing while it is a disabled option's. A form reset takes the field back to its
`defaultValue`, or keeps showing your `value`, without calling `onValueChange`; a reset your `onReset` cancels leaves
it as it is.

## Date pickers

```tsx
import { DatePicker } from '@aloong-planet/ui'

<DatePicker
  label={day ? formatDay(day) : dict.chooseDay}
  locale="zh-CN"
  labels={{ popup: dict.chooseDay, previousMonth: dict.previousMonth, nextMonth: dict.nextMonth, year: dict.year, month: dict.month, today: dict.today }}
  fromYear={2000}
  toYear={2030}
  value={day}
  onValueChange={setDay}
/>
```

`label` is the trigger's text and name, and your app writes it, the chosen day included. `locale` is a BCP 47
language tag: the browser writes the weekday and month names, the day numbers, the year and each day's spoken date
in it, in its digits (a tag such as `ar-EG-u-nu-latn` asks for Latin ones);
`labels` names the popup and its controls. The popup shows the years from `fromYear` to `toYear`, both included, and
opens on `defaultMonth`'s month if given, else on the selected day's, else on the current month. The week starts on
Monday; `weekStartsOn` (0 for Sunday to 6) changes it.

`onValueChange` receives the chosen day as a `Date` at local midnight, every time a day is chosen, the selected day
included, so an app that opens what is on a day can open it again. Pass `value`, a `Date` or `null` for no day, to
hold the selection in your app; without it the picker holds its own, starting at `defaultValue` (a `Date` or `null`),
and at the current day when neither is given.

## In-page errors

```tsx
import { Alert, type AlertProps } from '@aloong-planet/ui'

function SaveErrors({ errors }: { errors: AlertProps['messages'] }) {
  return <Alert aria-label="Save errors" messages={errors} />
}
```

Keep `Alert` mounted even when `messages` is empty. Give each entry a stable, unique `id` and a `text` string. Append a new entry for each failure, including repeated messages. The log shows entries in array order until your app removes them. Pass `aria-labelledby` to use a visible heading as its name.

The log requests polite announcements for additions, including errors that stop an operation. People can keep reading or using the focused control. An initial history is available to read, and passing an empty array clears it.

## Toasts

Render the Toaster once, anywhere in your app's tree, with the label screen readers announce for the region the toasts
appear in. Then raise a toast from any code, inside React or outside it:

```tsx
import { toast, Toaster } from '@aloong-planet/ui'

root.render(
  <>
    <App />
    <Toaster aria-label={dict.notifications} />
  </>,
)

toast.success(dict.saved)
toast.error(dict.saveFailed)
```

- A toast leaves after 3200ms. It waits while the pointer is over the toasts, while keyboard focus is on them, and
  while the window is in the background.
- A toast raised before the Toaster has mounted, at startup for instance, is held and appears when the Toaster mounts.
  If no Toaster ever mounts, it is never shown.
- Use one Toaster per document: every Toaster shows every toast raised.

## Drawers and confirm dialogs

Your app holds whether a drawer or a confirm dialog is open, and is told when the user closes it:

```tsx
import { ConfirmDialog } from '@aloong-planet/ui'

<ConfirmDialog
  open={asking}
  onOpenChange={setAsking}
  title={dict.deleteFile}
  cancelLabel={dict.cancel}
  confirmLabel={dict.delete}
  destructive
  onConfirm={() => remove(file)}
>
  {dict.deleteFileBody}
</ConfirmDialog>
```

- `onConfirm` is called once, before `onOpenChange(false)`.
- On closing, focus returns to the element that had it when the drawer or dialog opened. When the confirmed action has
  removed that element, a dialog opened inside an open drawer moves focus into the drawer; anywhere else focus is left
  on the page, and your app moves it to where the work goes on, such as the next row of a list.

## Tokens

`theme.css` defines the general colour tokens under shadcn/ui's names (`--background`, `--primary`,
`--muted-foreground`, …) for every theme and light/dark, and maps each into Tailwind's theme, so that utilities such
as `bg-primary`, `text-muted-foreground`, `border-border-strong` and `shadow-pop` follow the theme. It also colours the
page itself: the body's background is `--background` and its text `--foreground`. Switching the theme, light/dark or
look redraws the page at once.

In `glass` the body also has two faint lights in its left corners, in the theme's colour (in `green`, white in light and
grey in dark). An element of yours that paints its own ground over the whole page, such as a root container with
`bg-background`, hides them; leave the page's ground to the body.

## Type and radius scale

`theme.css` sets the scale the components are drawn with, under the names of Tailwind's own utilities: `font-sans`
and `font-mono`, the type steps `text-xs` (11px), `text-sm` (12.5px), `text-base` (13px, the body text), `text-md`
(14px) and `text-lg` (15px), and the radius steps `rounded-xs` (5px), `rounded-sm` (9px), `rounded-md` (11px),
`rounded-lg` (12px), `rounded-xl` (14px), `rounded-2xl` (16px) and `rounded-3xl` (18px). It also sets the page's body text
in `font-sans` at `text-base`. Your app's own utilities of these names take the kit's values too, so your elements
match the components; Tailwind's other steps (`text-xl` and up; `rounded`, `rounded-4xl`) keep Tailwind's values.

## App tokens

Colours that only your app needs stay in your app. Declare them on the same root element, in your own stylesheet:
a value for the root, a value per theme where the colour changes with the theme, and a value under `dark` for each.

```css
:root { --tag: #ede9fe; }
:root[data-theme="blue"] { --tag: #e0f2fe; }
:root[data-theme="amber"] { --tag: #fef3c7; }
:root[data-theme="green"] { --tag: #dcfce7; }
:root.dark { --tag: #3b2f52; }
:root.dark[data-theme="blue"] { --tag: #1e3a4c; }
:root.dark[data-theme="amber"] { --tag: #4a3a1a; }
:root.dark[data-theme="green"] { --tag: #1f4029; }

/* optional, in your Tailwind entry stylesheet: a `bg-tag` utility that follows the theme */
@theme inline reference { --color-tag: var(--tag); }
```

Write a theme's dark value on `:root.dark[data-theme="…"]`: it outranks both `:root.dark` and
`:root[data-theme="…"]`, whatever the order of the rules.

## Scrollbars

`theme.css` draws a slim scrollbar for every scrolling area, in place of the platform's. Do not set the standard
`scrollbar-width` or `scrollbar-color` on an element: Chromium-based browsers then drop the kit's scrollbar for that
element and draw the platform's.

## License

MIT. The full text is in the `LICENSE` file that comes with the package.
