import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { cn } from "cn"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { DayPicker, type ClassNames, type DayButtonProps, type Formatters, type Labels } from "react-day-picker"
import { useCloseOnOutsideScroll } from "../../hooks/use-close-on-outside-scroll"
import { focusOnFillClass, focusVisibleClass } from "../../lib/focus"
import { popupTransitionClass, stateTransitionClass } from "../../lib/motion"
import { chevronClass, fieldBoxClass, popupPlacement, positionerClass, surfaceClass, triggerClass, valueClass } from "../../lib/select-look"
import { Button } from "./button"

// date-picker::REQ-001, date-picker::REQ-002, date-picker::REQ-003, date-picker::REQ-004, date-picker::REQ-005,
// date-picker::REQ-006, components::CON-003: built on react-day-picker. The trigger and the popup are drawn from
// lib/select-look.ts. The caption row is the kit's own; react-day-picker draws the grid of days and moves the focus in
// it.

type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

type Words = {
  // date-picker::REQ-002/AC-04, date-picker::REQ-002/AC-05, date-picker::REQ-003/AC-02, date-picker::REQ-003/AC-03,
  // date-picker::REQ-005/AC-02
  popup: string
  previousMonth: string
  nextMonth: string
  year: string
  month: string
  // date-picker::REQ-004/AC-08, date-picker::REQ-005/AC-02
  today: string
}

type BaseProps = {
  // date-picker::REQ-001/AC-01
  label: string
  // date-picker::REQ-005/AC-01
  locale: string
  labels: Words
  // date-picker::REQ-003/AC-03, date-picker::REQ-003/AC-04
  fromYear: number
  toYear: number
  // date-picker::REQ-005/AC-05
  weekStartsOn?: Weekday
  // date-picker::REQ-003/AC-01
  defaultMonth?: Date
  // Sets the trigger's width and place in the layout
  className?: string
  disabled?: boolean
  // date-picker::REQ-004/AC-01, date-picker::REQ-004/AC-07
  onValueChange?: (day: Date) => void
}

// date-picker::REQ-004/AC-02, date-picker::REQ-004/AC-03
type SelectedDayProps = { value: Date | null; defaultValue?: never } | { value?: never; defaultValue?: Date | null }

// date-picker::CON-001
export type DatePickerProps = BaseProps & SelectedDayProps

// date-picker::REQ-004/AC-07
const localDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const firstOfMonth = (year: number, month: number) => new Date(year, month, 1)

/**
 * The month the popup opens on, as its first day at local midnight (date-picker::REQ-003/AC-01,
 * date-picker::REQ-003/AC-05).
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

// The popup (date-picker::REQ-002/AC-03, date-picker::REQ-006/AC-01, components::REQ-001/AC-04). Its height is at most
// the room Base UI measures on the side it opens (date-picker::REQ-002/AC-09). Its width is at most the width Base UI
// measures, which with the alignment shift on is the window's, whichever side of it the trigger stands
// (date-picker::REQ-002/AC-10).
const popupClass = cn("max-h-(--available-height) max-w-(--available-width) overflow-y-auto p-3", surfaceClass, popupTransitionClass)

// The placement of the select popup (date-picker::REQ-002/AC-02), except that the select turns off Base UI's alignment
// flip and shift and the date picker keeps them (date-picker::REQ-002/AC-08). The room kept from the window's edges is
// Base UI's 5px above and below, and none at the sides, so that a popup that fits keeps an edge on its trigger's even
// where the trigger touches the window's edge.
const placement = {
  ...popupPlacement,
  collisionAvoidance: { ...popupPlacement.collisionAvoidance, align: "flip" },
  collisionPadding: { top: 5, right: 0, bottom: 5, left: 0 },
} as const
// The caption row (date-picker::REQ-002/AC-05, date-picker::REQ-002/AC-10)
const captionClass = "mb-2 flex flex-wrap items-center gap-1"
const dropdownsClass = "flex items-center gap-1"
const buttonsClass = "ms-auto flex items-center"

// date-picker::REQ-006/AC-03. A dropdown is the system's own `<select>`, without the trigger's drop shadow, since it
// stands in a popup. The end padding is the chevron's inset and
// width and 2px more, so the value stops 2px before the chevron.
const dropdownClass = cn(fieldBoxClass, "cursor-pointer appearance-none ps-2 pe-6 font-semibold shadow-choice")
const dropdownRootClass = "relative inline-flex"
const dropdownChevronClass = "pointer-events-none absolute end-2 top-1/2 size-3.5 -translate-y-1/2 text-faint-foreground"

type DropdownProps = {
  label: string
  value: number
  onChange: (value: number) => void
  children: ReactNode
}

// A dropdown's focus (date-picker::REQ-006/AC-07, components::REQ-001/AC-01). Chromium counts the focus a click gives a
// `<select>` as keyboard focus (`:focus-visible`), where it does not for a button, so a press of the pointer on a
// dropdown takes its keyboard focus away until a key is pressed on it, as Chromium then shows a clicked button's, or
// the focus leaves it.
function Dropdown({ label, value, onChange, children }: DropdownProps) {
  const [fromPointer, setFromPointer] = useState(false)
  return (
    <span className={dropdownRootClass}>
      <select
        aria-label={label}
        className={cn(dropdownClass, !fromPointer && focusVisibleClass)}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerDown={() => setFromPointer(true)}
        onKeyDown={() => setFromPointer(false)}
        onBlur={() => setFromPointer(false)}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className={dropdownChevronClass} />
    </span>
  )
}

// date-picker::REQ-006/AC-02, date-picker::REQ-003/AC-04, components::REQ-001/AC-02. The month buttons stay focusable
// when disabled, so the focus is not lost from a button that becomes disabled under it.
const monthButtonVariant = "ghost"
const monthButtonSize = "icon"
const monthButtonClass = "data-disabled:pointer-events-none data-disabled:opacity-45"

// date-picker::REQ-006/AC-09. `todayButtonClass` takes the place of the text button's own padding
const todayButtonVariant = "ghost"
const todayButtonClass = "px-2"

// The keys of the two dropdowns, which the caption row orders by the language
const yearKey = "year"
const monthKey = "month"

// One day is chosen at a time
const selectionMode = "single"

/**
 * The columns, counted from 1, of Saturday and Sunday in a week that starts on `weekStartsOn`, Sunday being 0
 * (date-picker::REQ-005/AC-05, date-picker::REQ-006/AC-10).
 */
export function weekendColumns(weekStartsOn: Weekday): number[] {
  return [6, 0].map((weekday) => ((weekday - weekStartsOn + 7) % 7) + 1).sort((a, b) => a - b)
}

// date-picker::REQ-006/AC-10: the weekday names of Saturday and Sunday. react-day-picker gives a weekday name's cell
// no date, so the two are coloured by their column; Tailwind compiles only a class name written whole, so the class of
// each column is written out.
const weekendColumnClasses = [
  "nth-1:text-weekend",
  "nth-2:text-weekend",
  "nth-3:text-weekend",
  "nth-4:text-weekend",
  "nth-5:text-weekend",
  "nth-6:text-weekend",
  "nth-7:text-weekend",
]

// The grid (date-picker::REQ-006/AC-05). A table spaces its cells from its own edges as well as from each other; its
// negative margin puts the outer cells on the popup's padding, so the grid's box runs from the first column to the last
// and from the weekday row to the last row of days. The weekday row is 16px tall, a whole number of pixels, so that a
// popup opened above its trigger stands a whole 6px from it.
function gridClassNames(weekStartsOn: Weekday): Partial<ClassNames> {
  return {
    month_caption: "sr-only",
    month_grid: "-m-1 border-separate border-spacing-1",
    // date-picker::REQ-006/AC-04
    weekday: cn(
      "w-7 p-0 text-center text-xs leading-4 font-normal text-muted-foreground",
      weekendColumns(weekStartsOn).map((column) => weekendColumnClasses[column - 1]),
    ),
    // date-picker::REQ-002/AC-04: react-day-picker leaves a day after December of `toYear` without a button, so a
    // cell is as tall as a day itself and a row of such days keeps its height
    day: "h-7 p-0",
  }
}

// date-picker::REQ-006/AC-10: the days that are Saturday and Sunday, Sunday being 0
const modifiers = { weekend: { dayOfWeek: [0, 6] } }

// date-picker::REQ-006/AC-08
const gridAreaClass = "mx-auto w-fit"

// A day: date-picker::REQ-006/AC-05, date-picker::REQ-006/AC-06, date-picker::REQ-006/AC-07, date-picker::REQ-006/AC-10
// and selection-look::REQ-006; keyboard focus: components::REQ-001/AC-01. The selected day is not given the wash;
// `lookClasses` holds each look and `dayLook` picks one.
const dayClass = cn("grid size-7 cursor-pointer place-items-center rounded-xl text-sm outline-none", stateTransitionClass, focusVisibleClass)
const lookClasses = {
  selected: cn("border border-selected-day-border bg-selected-day font-semibold text-selected-day-foreground shadow-selected-day", focusOnFillClass),
  today: "hover:bg-item-hover font-semibold text-primary-strong",
  todayWeekend: "hover:bg-item-hover font-semibold text-weekend",
  outside: "hover:bg-item-hover text-muted-foreground hover:text-foreground",
  outsideWeekend: "hover:bg-item-hover text-weekend-muted hover:text-weekend",
  weekend: "hover:bg-item-hover text-weekend",
  own: "hover:bg-item-hover text-foreground",
}

/**
 * Which look a day takes, the first that applies of: selected, the current day, a day of the months before and after,
 * a day of the month's own; the last three each with a look of their own for a Saturday or Sunday
 * (date-picker::REQ-006/AC-05, date-picker::REQ-006/AC-06, date-picker::REQ-006/AC-10).
 */
export function dayLook(day: { selected: boolean; today: boolean; outside: boolean; weekend: boolean }): keyof typeof lookClasses {
  if (day.selected) return "selected"
  if (day.today) return day.weekend ? "todayWeekend" : "today"
  if (day.outside) return day.weekend ? "outsideWeekend" : "outside"
  return day.weekend ? "weekend" : "own"
}

// The button of a day. react-day-picker moves the focus by marking a day focused, and the day's button takes the focus
// when it is marked. This button sets `aria-current` (date-picker::REQ-005/AC-03); the selection is marked on the day's
// cell by react-day-picker.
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
        lookClasses[
          dayLook({
            selected: Boolean(modifiers.selected),
            today: Boolean(modifiers.today),
            outside: day.outside,
            weekend: Boolean(modifiers.weekend),
          })
        ],
      )}
    />
  )
}

const components = { DayButton }

/**
 * Whether `locale` writes a year before its month (date-picker::REQ-002/AC-05): true for "2026年12月", false for
 * "Dec 2026".
 */
export function writesYearFirst(locale: string): boolean {
  const parts = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short" }).formatToParts(firstOfMonth(2000, 0))
  return parts.findIndex((part) => part.type === "year") < parts.findIndex((part) => part.type === "month")
}

// date-picker::REQ-005/AC-01, date-picker::REQ-005/AC-03, date-picker::REQ-005/AC-04, date-picker::REQ-002/AC-05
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
  return {
    formatters,
    labels,
    yearFirst: writesYearFirst(locale),
    year: (value: number) => year.format(firstOfMonth(value, 0)),
    month: (value: number) => month.format(firstOfMonth(2000, value)),
  }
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
// (date-picker::REQ-004/AC-07) and the month shown starts again at each opening (date-picker::REQ-003/AC-01).
function Calendar({ locale, labels, fromYear, toYear, weekStartsOn, defaultMonth, selected, onChoose }: CalendarProps) {
  const [today] = useState(() => new Date())
  const [month, setMonth] = useState(() => openingMonth({ defaultMonth, selected, today, fromYear, toYear }))
  const dates = useMemo(() => datesIn(locale), [locale])
  const classNames = useMemo(() => gridClassNames(weekStartsOn), [weekStartsOn])
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const first = year === fromYear && monthIndex === 0
  const last = year === toYear && monthIndex === 11
  const years = Array.from({ length: toYear - fromYear + 1 }, (_, index) => fromYear + index)

  const yearDropdown = (
    <Dropdown key={yearKey} label={labels.year} value={year} onChange={(value) => setMonth(firstOfMonth(value, monthIndex))}>
      {years.map((value) => (
        <option key={value} value={value}>
          {dates.year(value)}
        </option>
      ))}
    </Dropdown>
  )
  const monthDropdown = (
    <Dropdown key={monthKey} label={labels.month} value={monthIndex} onChange={(value) => setMonth(firstOfMonth(year, value))}>
      {Array.from({ length: 12 }, (_, value) => (
        <option key={value} value={value}>
          {dates.month(value)}
        </option>
      ))}
    </Dropdown>
  )

  return (
    <>
      <div className={captionClass}>
        <div className={dropdownsClass}>{dates.yearFirst ? [yearDropdown, monthDropdown] : [monthDropdown, yearDropdown]}</div>
        <div className={buttonsClass}>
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
          {/* date-picker::REQ-004/AC-08: `today` is the day the grid marks as current. Unlike the month buttons,
              nothing done in the popup disables this one, so a disabled one leaves the Tab order. */}
          <Button
            variant={todayButtonVariant}
            className={todayButtonClass}
            disabled={!canChooseToday({ today, fromYear, toYear })}
            onClick={() => onChoose(localDay(today))}
          >
            {labels.today}
          </Button>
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
      </div>
      <div className={gridAreaClass}>
        <DayPicker
          mode={selectionMode}
          // A press on the selected day would clear it without `required` (date-picker::REQ-004/AC-01)
          required
          selected={selected ?? undefined}
          onSelect={(day) => onChoose(localDay(day))}
          month={month}
          onMonthChange={setMonth}
          startMonth={firstOfMonth(fromYear, 0)}
          endMonth={firstOfMonth(toYear, 11)}
          today={today}
          weekStartsOn={weekStartsOn}
          // date-picker::REQ-002/AC-04, date-picker::REQ-004/AC-06
          fixedWeeks
          showOutsideDays
          hideNavigation
          lang={locale}
          formatters={dates.formatters}
          labels={dates.labels}
          classNames={classNames}
          components={components}
          modifiers={modifiers}
        />
      </div>
    </>
  )
}

// The grid's day that takes the focus on opening (date-picker::REQ-004/AC-04) is the day react-day-picker makes
// reachable by Tab
function focusTarget(popup: HTMLElement | null): HTMLElement | true {
  return popup?.querySelector<HTMLElement>('[role="grid"] button[tabindex="0"]') ?? true
}

// date-picker::REQ-002/AC-07. Base UI traps the focus only in a popover holding a close button, which the date picker
// has none of; and a trap of the keyboard alone leaves a touch screen reader free to move out of the popup, which Base
// UI's trap would hide the page from.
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
  // date-picker::REQ-002/AC-03, components::REQ-014/AC-01
  useCloseOnOutsideScroll(open, popupRef, setOpen)

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={setOpen}
      // Not modal, so the page keeps scrolling (date-picker::REQ-002/AC-06); the keyboard is kept inside by
      // `keepTabInside` (date-picker::REQ-002/AC-07)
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
