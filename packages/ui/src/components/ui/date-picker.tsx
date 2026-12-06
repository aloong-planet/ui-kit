import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { cn } from "cn"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { DayPicker, type ClassNames, type DayButtonProps, type Formatters, type Labels } from "react-day-picker"
import { useCloseOnOutsideScroll } from "../../hooks/use-close-on-outside-scroll"
import { chevronClass, fieldBoxClass, popupPlacement, positionerClass, surfaceClass, triggerClass, valueClass } from "../../lib/select-look"
import { Button } from "./button"

// date-picker::REQ-001 to REQ-006, built on react-day-picker after shadcn/ui's Mira `calendar` and `popover`, in the
// kit's look and scale (components::CON-003). The trigger is the select's trigger and the popup opens where a select
// popup opens and is drawn as one (lib/select-look.ts). The caption row (the month buttons and the year and month
// dropdowns) and the today row under the grid are the kit's own; react-day-picker draws the grid of days and moves the
// focus in it.

type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

type Words = {
  // date-picker::REQ-002/AC-04, REQ-002/AC-05, REQ-003/AC-02, REQ-003/AC-03, REQ-005/AC-02: the popup's name, the two
  // buttons' accessible names and the two dropdowns' accessible names
  popup: string
  previousMonth: string
  nextMonth: string
  year: string
  month: string
  // date-picker::REQ-004/AC-08, REQ-005/AC-02: the today button's text
  today: string
}

type BaseProps = {
  // date-picker::REQ-001/AC-01: the trigger's text and its accessible name
  label: string
  // date-picker::REQ-005/AC-01: a BCP 47 language tag, in which the browser's `Intl` writes the dates
  locale: string
  labels: Words
  // date-picker::REQ-003/AC-03, AC-04: the first and the last year the popup shows, both included
  fromYear: number
  toYear: number
  // date-picker::REQ-005/AC-05: the first column of the week, Sunday being 0; Monday without it
  weekStartsOn?: Weekday
  // date-picker::REQ-003/AC-01: the month the popup opens on, before the selected day's
  defaultMonth?: Date
  // Sets the trigger's width and place in the layout
  className?: string
  disabled?: boolean
  // date-picker::REQ-004/AC-01, AC-07: the day chosen, at its local midnight, also when it is the selected day
  onValueChange?: (day: Date) => void
}

// date-picker::REQ-004/AC-02, AC-03: the selected day is the app's, `value`, a day or `null` for none; or the picker's,
// starting at `defaultValue`, and at the current day without either
type SelectedDayProps = { value: Date | null; defaultValue?: never } | { value?: never; defaultValue?: Date | null }

// date-picker::CON-001: the dates are written by `Intl` in `locale`; every other text, the trigger's included, is the
// app's, and a missing one fails the type check
export type DatePickerProps = BaseProps & SelectedDayProps

// A calendar day at its local midnight (date-picker::REQ-004/AC-07)
const localDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const firstOfMonth = (year: number, month: number) => new Date(year, month, 1)

/**
 * The month the popup opens on, as its first day at local midnight: `defaultMonth`'s, otherwise the selected day's,
 * otherwise the current day's (date-picker::REQ-003/AC-01), brought within January of `fromYear` to December of
 * `toYear` (date-picker::REQ-003/AC-05).
 */
export function openingMonth({
  defaultMonth,
  selected,
  today,
  fromYear,
  toYear,
}: {
  defaultMonth?: Date
  selected: Date | null
  today: Date
  fromYear: number
  toYear: number
}): Date {
  const month = defaultMonth ?? selected ?? today
  if (month.getFullYear() < fromYear) return firstOfMonth(fromYear, 0)
  if (month.getFullYear() > toYear) return firstOfMonth(toYear, 11)
  return firstOfMonth(month.getFullYear(), month.getMonth())
}

/** Whether the today button can be pressed (date-picker::REQ-004/AC-08). */
export function canChooseToday({ today, fromYear, toYear }: { today: Date; fromYear: number; toYear: number }): boolean {
  return today.getFullYear() >= fromYear && today.getFullYear() <= toYear
}

// The popup: a floating surface with 10px of padding, the caption row 8px above the weekday row
// (date-picker::REQ-002/AC-03, REQ-006/AC-01). Nothing moves as it opens or closes (components::REQ-001/AC-04). Where
// it fits neither below nor above its trigger, it is as tall as the room Base UI measures on the side it opens and its
// days scroll inside it (date-picker::REQ-002/AC-09), as the select's options do; its width is never limited, which
// would cut the grid's columns.
const popupClass = cn("max-h-(--available-height) overflow-y-auto p-2.5", surfaceClass)

// The popup opens where a select popup opens (date-picker::REQ-002/AC-02), except at the window's edges: the select
// turns off Base UI's alignment flip and shift, the date picker keeps them, so a popup that would cross the right edge
// puts its right edge on the trigger's, and moves in from there to the window's edge if it must
// (date-picker::REQ-002/AC-08). The room kept from the window's edges is Base UI's 5px above and below, and none at
// the sides, so that a popup that fits keeps an edge on its trigger's even where the trigger touches the window's edge.
const placement = {
  ...popupPlacement,
  collisionAvoidance: { ...popupPlacement.collisionAvoidance, align: "flip" },
  collisionPadding: { top: 5, right: 0, bottom: 5, left: 0 },
} as const
const captionClass = "mb-2 flex items-center justify-between gap-1"
const dropdownsClass = "flex items-center gap-1"

// date-picker::REQ-006/AC-03: a dropdown is the system's own `<select>`, drawn in the select trigger's box with its value
// and a 14px chevron. The chevron stands 12px in from the right edge, as in the trigger, and the value stops 10px before
// it, the trigger's gap.
const dropdownClass = cn("cursor-pointer appearance-none ps-3 pe-9 font-semibold", fieldBoxClass)
const dropdownRootClass = "relative inline-flex"
const dropdownChevronClass = "pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"

// date-picker::REQ-006/AC-02, REQ-003/AC-04: the month buttons are `ghost` `icon` buttons. On the first or the last month
// they stay focusable, so the focus is not lost from a button that becomes disabled under it, and are announced as
// disabled and muted (components::REQ-001/AC-02).
const monthButtonVariant = "ghost"
const monthButtonSize = "icon"
const monthButtonClass = "data-disabled:pointer-events-none data-disabled:opacity-45"

// date-picker::REQ-006/AC-09. The grid's negative margin puts its last row of days on this row's top margin, so the
// margin is the whole gap.
const todayRowClass = "mt-2 flex justify-end"
const todayButtonVariant = "ghost"

// The keys of the two dropdowns, which the caption row orders by the language
const yearKey = "year"
const monthKey = "month"

// One day is chosen at a time
const selectionMode = "single"

// The grid: seven 28px columns 4px apart, and the rows 4px apart (date-picker::REQ-006/AC-05). A table spaces its
// cells from its own edges as well as from each other; its negative margin puts the outer cells on the popup's padding.
// The caption row is wider than the grid in some languages (the year and month as Chinese writes them need 237px, the
// grid 220px), and the popup is as wide as the wider of the two: the grid is centred under the caption row. The weekday
// row is 16px tall, a whole number of pixels, so that a popup opened above its trigger stands a whole 6px from it.
const classNames: Partial<ClassNames> = {
  root: "mx-auto w-fit",
  month_caption: "sr-only",
  month_grid: "-m-1 border-separate border-spacing-1",
  // date-picker::REQ-006/AC-04
  weekday: "w-7 p-0 text-center text-xs leading-4 font-normal text-muted-foreground",
  // date-picker::REQ-002/AC-04: react-day-picker leaves a day after December of `toYear` without a button, so a cell
  // is as tall as a day itself and a row of such days keeps its height
  day: "h-7 p-0",
}

// date-picker::REQ-006/AC-05 to AC-07: a day is a 28px square with `rounded-md` corners and its number centred. Under
// the pointer it shows the wash; the selected day has a `--primary` ground under the pointer as well, so it is not
// given the wash; the current day, when not selected, has its number in `--primary`; the days of the months before
// and after are muted. The selected day and the current day are in a heavier weight. Keyboard focus draws the 2px
// `--ring` outline 2px outside it, pointer focus none.
const dayClass =
  "grid size-7 cursor-pointer place-items-center rounded-md text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring"
const selectedDayClass = "bg-primary font-semibold text-primary-foreground"
const otherDayClass = "hover:bg-accent"
const todayClass = "font-semibold text-primary"
const outsideDayClass = "text-muted-foreground"
const ownDayClass = "text-foreground"

// The button of a day. react-day-picker moves the focus by marking a day focused, and the day's button takes the focus
// when it is marked. The current day is announced as the current date (date-picker::REQ-005/AC-03); the selected day is
// announced as selected by its cell, which react-day-picker marks.
// react-day-picker's own class name for the button is replaced.
function DayButton({ day, modifiers, ...props }: DayButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])
  return (
    <button
      ref={ref}
      {...props}
      aria-current={modifiers.today ? "date" : undefined}
      className={cn(
        dayClass,
        modifiers.selected
          ? selectedDayClass
          : [otherDayClass, modifiers.today ? todayClass : day.outside ? outsideDayClass : ownDayClass],
      )}
    />
  )
}

const components = { DayButton }

/**
 * Whether `locale` writes a year before its month, as the caption row orders the year and month dropdowns
 * (date-picker::REQ-002/AC-05): true for "2026年12月", false for "Dec 2026".
 */
export function writesYearFirst(locale: string): boolean {
  const parts = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short" }).formatToParts(firstOfMonth(2000, 0))
  return parts.findIndex((part) => part.type === "year") < parts.findIndex((part) => part.type === "month")
}

// date-picker::REQ-005/AC-01, AC-03, AC-04 and REQ-002/AC-05: what `Intl` writes in the language passed, and the order
// in which the language writes a year and a month
function datesIn(locale: string) {
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "narrow" })
  const weekdayName = new Intl.DateTimeFormat(locale, { weekday: "long" })
  const dayNumber = new Intl.NumberFormat(locale, { useGrouping: false })
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: "full" })
  const monthOfYear = new Intl.DateTimeFormat(locale, { year: "numeric", month: "long" })
  const year = new Intl.DateTimeFormat(locale, { year: "numeric" })
  const month = new Intl.DateTimeFormat(locale, { month: "short" })
  const formatters: Partial<Formatters> = {
    formatCaption: (date) => monthOfYear.format(date),
    formatDay: (date) => dayNumber.format(date.getDate()),
    formatWeekdayName: (date) => weekday.format(date),
  }
  const labels: Partial<Labels> = {
    labelGrid: (date) => monthOfYear.format(date),
    labelDayButton: (date) => fullDate.format(date),
    labelWeekday: (date) => weekdayName.format(date),
  }
  return { formatters, labels, yearFirst: writesYearFirst(locale), year: (value: number) => year.format(firstOfMonth(value, 0)), month: (value: number) => month.format(firstOfMonth(2000, value)) }
}

type CalendarProps = {
  locale: string
  labels: Words
  fromYear: number
  toYear: number
  weekStartsOn: Weekday
  defaultMonth?: Date
  selected: Date | null
  onChoose: (day: Date) => void
}

// The open popup's content. It is rendered as the popup opens, so the current day is read then
// (date-picker::REQ-004/AC-07) and the month shown starts again from date-picker::REQ-003/AC-01 at each opening.
function Calendar({ locale, labels, fromYear, toYear, weekStartsOn, defaultMonth, selected, onChoose }: CalendarProps) {
  const [today] = useState(() => new Date())
  const [month, setMonth] = useState(() => openingMonth({ defaultMonth, selected, today, fromYear, toYear }))
  const dates = useMemo(() => datesIn(locale), [locale])
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const first = year === fromYear && monthIndex === 0
  const last = year === toYear && monthIndex === 11
  const years = Array.from({ length: toYear - fromYear + 1 }, (_, index) => fromYear + index)

  const yearDropdown = (
    <span key={yearKey} className={dropdownRootClass}>
      <select
        aria-label={labels.year}
        className={dropdownClass}
        value={year}
        onChange={(event) => setMonth(firstOfMonth(Number(event.target.value), monthIndex))}
      >
        {years.map((value) => (
          <option key={value} value={value}>
            {dates.year(value)}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className={dropdownChevronClass} />
    </span>
  )
  const monthDropdown = (
    <span key={monthKey} className={dropdownRootClass}>
      <select
        aria-label={labels.month}
        className={dropdownClass}
        value={monthIndex}
        onChange={(event) => setMonth(firstOfMonth(year, Number(event.target.value)))}
      >
        {Array.from({ length: 12 }, (_, value) => (
          <option key={value} value={value}>
            {dates.month(value)}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className={dropdownChevronClass} />
    </span>
  )

  return (
    <>
      <div className={captionClass}>
        <Button
          variant={monthButtonVariant}
          size={monthButtonSize}
          aria-label={labels.previousMonth}
          className={monthButtonClass}
          disabled={first}
          focusableWhenDisabled
          onClick={() => setMonth(firstOfMonth(year, monthIndex - 1))}
        >
          <ChevronLeft />
        </Button>
        <div className={dropdownsClass}>{dates.yearFirst ? [yearDropdown, monthDropdown] : [monthDropdown, yearDropdown]}</div>
        <Button
          variant={monthButtonVariant}
          size={monthButtonSize}
          aria-label={labels.nextMonth}
          className={monthButtonClass}
          disabled={last}
          focusableWhenDisabled
          onClick={() => setMonth(firstOfMonth(year, monthIndex + 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      <DayPicker
        mode={selectionMode}
        // A press on the selected day chooses it again rather than clearing it (date-picker::REQ-004/AC-01)
        required
        selected={selected ?? undefined}
        onSelect={(day) => onChoose(localDay(day))}
        month={month}
        onMonthChange={setMonth}
        startMonth={firstOfMonth(fromYear, 0)}
        endMonth={firstOfMonth(toYear, 11)}
        today={today}
        weekStartsOn={weekStartsOn}
        // date-picker::REQ-002/AC-04, REQ-004/AC-06: six rows in every month, the days of the months before and after
        // shown and chosen like the month's own
        fixedWeeks
        showOutsideDays
        hideNavigation
        lang={locale}
        formatters={dates.formatters}
        labels={dates.labels}
        classNames={classNames}
        components={components}
      />
      {/* date-picker::REQ-004/AC-08: `today` is the day the grid marks as current. Unlike the month buttons, nothing
          done in the popup disables this one, so a disabled one leaves the Tab order. */}
      <div className={todayRowClass}>
        <Button
          variant={todayButtonVariant}
          disabled={!canChooseToday({ today, fromYear, toYear })}
          onClick={() => onChoose(localDay(today))}
        >
          {labels.today}
        </Button>
      </div>
    </>
  )
}

// On opening, the focus moves to the grid's day that takes it: the selected day, the current day or the first day of
// the month, in that order (date-picker::REQ-004/AC-04), which react-day-picker makes the day reached by Tab
function focusTarget(popup: HTMLElement | null): HTMLElement | true {
  return popup?.querySelector<HTMLElement>('[role="grid"] button[tabindex="0"]') ?? true
}

// date-picker::REQ-002/AC-07: Tab from the popup's last control moves to its first, and Shift+Tab from its first to its
// last. Base UI traps the focus only in a popover holding a close button, which the date picker has none of; and a trap
// of the keyboard alone leaves a touch screen reader free to move out of the popup, which Base UI's trap would hide the
// page from.
function keepTabInside(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab") return
  const controls = [...event.currentTarget.querySelectorAll<HTMLElement>("button, select")].filter(
    (control) => control.tabIndex >= 0 && !control.hasAttribute("disabled"),
  )
  const edge = event.shiftKey ? controls[0] : controls.at(-1)
  const other = event.shiftKey ? controls.at(-1) : controls[0]
  if (!other || document.activeElement !== edge) return
  event.preventDefault()
  other.focus()
}

function DatePicker({
  label,
  locale,
  labels,
  fromYear,
  toYear,
  weekStartsOn = 1,
  defaultMonth,
  className,
  disabled,
  onValueChange,
  value,
  defaultValue,
}: DatePickerProps) {
  const [own, setOwn] = useState<Date | null>(() => (defaultValue === undefined ? localDay(new Date()) : defaultValue))
  const selected = value === undefined ? own : value
  const [open, setOpen] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)
  // A scroll outside the open popup closes it (date-picker::REQ-002/AC-03, components::REQ-014/AC-01)
  useCloseOnOutsideScroll(open, popupRef, setOpen)

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={setOpen}
      // Not modal: a click outside closes the popup and acts on what it lands on, and the page keeps scrolling
      // (date-picker::REQ-002/AC-06); the keyboard is kept inside by `keepTabInside` (AC-07)
      modal={false}
    >
      <PopoverPrimitive.Trigger disabled={disabled} className={cn(triggerClass, className)}>
        <span className={valueClass}>{label}</span>
        <ChevronDown aria-hidden className={chevronClass} />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner {...placement} className={positionerClass}>
          <PopoverPrimitive.Popup
            ref={popupRef}
            aria-label={labels.popup}
            className={popupClass}
            initialFocus={() => focusTarget(popupRef.current)}
            onKeyDown={keepTabInside}
          >
            {/* Base UI renders the popup only while it is open, so the calendar starts afresh at each opening. It is
                not taken away before the popup: the focused day would go first, and Base UI would move the focus to
                the popup, which scrolls the page to it. */}
            <Calendar
              locale={locale}
              labels={labels}
              fromYear={fromYear}
              toYear={toYear}
              weekStartsOn={weekStartsOn}
              defaultMonth={defaultMonth}
              selected={selected}
              onChoose={(day) => {
                if (value === undefined) setOwn(day)
                onValueChange?.(day)
                setOpen(false)
              }}
            />
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

export { DatePicker }
