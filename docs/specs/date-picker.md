# Date picker

> Related: [components](components.md)

## Problem Statement

An app asks people for a day: when a plan is, which day of a calendar to look at, a birthday. Paging a month at a
time reaches a day a few weeks away, and a day years away only after dozens of presses; typing a date asks people for
a format they have to guess. People need to see the days of a month laid out by week, move to any year and month in a
step or two, and choose a day with the pointer, the keyboard or a screen reader.

## Solution

`DatePicker` is a button showing the app's text. It opens a popup holding one month of days, its weekends in red and the
month's number faint behind them. Above the days are a year and a month to choose directly, the
previous and the next month, and a button that chooses the current day. A press on a day chooses it, tells the app,
and closes the popup.

## Functional Requirements

### date-picker::REQ-001 The trigger

- date-picker::REQ-001/AC-01: `@aloong-planet/ui` exports `DatePicker` and `DatePickerProps`. `label: string` is
  required: it is the trigger's text and its accessible name, and omitting it fails the type check.
- date-picker::REQ-001/AC-02: The trigger has the look and height of the select's trigger
  ([components::REQ-004/AC-01](components.md), [components::REQ-004/AC-06](components.md)), its text in the place of
  the selected option's label.
- date-picker::REQ-001/AC-03: The trigger is announced as a button that opens a dialog.
- date-picker::REQ-001/AC-04: `className?: string` sets the trigger's width and place in the layout.
- date-picker::REQ-001/AC-05: With `disabled`, the trigger follows [components::REQ-001/AC-02](components.md) and the
  popup cannot be opened.

### date-picker::REQ-002 The popup

- date-picker::REQ-002/AC-01: A press on the trigger, or Enter or Space on it, opens the popup; a second press on the
  trigger closes it.
- date-picker::REQ-002/AC-02: The popup opens where a select popup opens ([components::REQ-004/AC-02](components.md)),
  its left edge on the trigger's.
- date-picker::REQ-002/AC-03: The popup is a floating surface: it is drawn as [components::REQ-001/AC-03](components.md)
  draws a select popup, stands where [components::REQ-001/AC-06](components.md) puts select popups, and follows its
  trigger as [components::REQ-014](components.md) states for a select popup.
- date-picker::REQ-002/AC-04: The popup is a dialog named by `labels.popup`. From top to bottom it holds the caption
  row, the row of weekday names and six rows of seven days.
- date-picker::REQ-002/AC-05: The caption row holds at its start the year and the month, in the order the language
  writes a year and a month, and at its end the previous-month button, the today button and the next-month button, in
  that order.
- date-picker::REQ-002/AC-06: Esc closes the popup and moves the focus to the trigger; a click outside closes it and
  acts on the element it lands on, as it would with the popup closed.
- date-picker::REQ-002/AC-07: While the popup is open, Tab and Shift+Tab move the focus among its controls and the
  grid's focused day, and do not move it out of the popup.
- date-picker::REQ-002/AC-08: Where the popup, its left edge on the trigger's (date-picker::REQ-002/AC-02), would
  cross the window's right edge, its right edge stands on the trigger's; where that would cross the window's left
  edge, it moves sideways until it stands on the window's edge.
- date-picker::REQ-002/AC-09: Where the popup fits neither below nor above its trigger, it opens on the side with more
  room and ends 5px inside the window, its content scrolling inside it.
- date-picker::REQ-002/AC-10: Where the popup, its caption row on one line, would be wider than the window, it is as
  wide as the window, and the caption row puts the previous-month, today and next-month buttons on a second line 4px
  under the year and the month, at its end.

### date-picker::REQ-003 The month shown

- date-picker::REQ-003/AC-01: The popup opens on the month of `defaultMonth` when the app passes one; otherwise on the
  month of the selected day; otherwise on the current month.
- date-picker::REQ-003/AC-02: The previous- and next-month buttons show the month before and after; PageUp and
  PageDown in the grid do the same, and Shift+PageUp and Shift+PageDown move a year.
- date-picker::REQ-003/AC-03: The year dropdown lists every year from `fromYear` to `toYear`, both included, earliest
  first; the month dropdown lists the twelve months. Choosing either shows that year or month and leaves the popup
  open. Each opens the system's own list.
- date-picker::REQ-003/AC-04: `fromYear: number` and `toYear: number` are required, and omitting either fails the type
  check. The popup shows no month before January of `fromYear` or after December of `toYear`: the previous-month
  button is disabled on January of `fromYear`, and the next-month button on December of `toYear`.
- date-picker::REQ-003/AC-05: A month to open on that lies before January of `fromYear` opens January of `fromYear`;
  one after December of `toYear` opens December of `toYear`.
- date-picker::REQ-003/AC-06: In the grid, Shift+← and Shift+→ show the month before and after, and Shift+↑ and
  Shift+↓ the year before and after.
- date-picker::REQ-003/AC-07: A month button that becomes disabled while it has the focus keeps the focus; a disabled
  month button stays in the Tab order and is announced as disabled.

### date-picker::REQ-004 Choosing a day

- date-picker::REQ-004/AC-01: A press on a day, or Enter or Space on the focused day, calls `onValueChange` with that
  day, closes the popup and moves the focus to the trigger. A press on the selected day does the same.
- date-picker::REQ-004/AC-02: With `value` a day, that day is selected; with `value` `null`, no day is selected. With
  `value`, the picker shows the app's value until the app passes another.
- date-picker::REQ-004/AC-03: Without `value`, the picker holds its own selection: it starts at `defaultValue`, a day
  or `null`, and at the current day when `defaultValue` is not passed either; a day chosen becomes the selection.
- date-picker::REQ-004/AC-04: On opening, the focus moves to the selected day when the month shown holds it; otherwise
  to the current day when the month shown holds it; otherwise to the first day of the month shown.
- date-picker::REQ-004/AC-05: In the grid, the arrow keys move the focus a day left or right and a week up or down,
  across into the next or previous month; Home and End move it to the first and last day of its week.
- date-picker::REQ-004/AC-06: The days that fill the first and last rows from the months before and after can be
  chosen like the month's own, and choosing one reports that day.
- date-picker::REQ-004/AC-07: A day is a calendar day in the browser's time zone: the picker reads the year, month and
  day of a `Date` there, and reports the chosen day as a `Date` at its local midnight. The current day is the
  browser's date when the popup opens.
- date-picker::REQ-004/AC-08: A press on the today button, or Enter or Space on it, does what
  date-picker::REQ-004/AC-01 states for a press on the current day, whichever month is shown. The button is disabled
  when the current day's year is before `fromYear` or after `toYear`.

### date-picker::REQ-005 The words

- date-picker::REQ-005/AC-01: `locale: string`, a BCP 47 language tag, is required; omitting it fails the type check.
  The weekday names, the day numbers, the year and month in the caption and in the dropdowns, the month's number
  behind the days, the grid's name and each day's accessible name are written by the browser's `Intl` in that
  language.
- date-picker::REQ-005/AC-02: `labels` is required with `popup`, `previousMonth`, `nextMonth`, `year`, `month` and
  `today`, all strings: the popup's name, the two month buttons' accessible names, the two dropdowns' accessible names
  and the today button's text, which is its accessible name. Omitting `labels` or any of them fails the type check.
- date-picker::REQ-005/AC-03: Each day's accessible name is its full date with its weekday; the selected day is
  announced as selected and the current day as the current date.
- date-picker::REQ-005/AC-04: The weekday names are the narrow names (`Intl`'s `narrow` weekday) and the month names
  in the dropdown the short ones (`short` month).
- date-picker::REQ-005/AC-05: `weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6`, Sunday being 0, sets the first column of
  the week; without it the week starts on Monday.
- date-picker::REQ-005/AC-06: The month shown, as the grid's name writes it, is in a polite live region, so a screen
  reader announces the month reached when it changes.

### date-picker::REQ-006 Look

- date-picker::REQ-006/AC-01: The popup has `rounded-lg` corners and 10px of padding; the caption row stands 8px above
  the weekday row.
- date-picker::REQ-006/AC-02: The previous- and next-month buttons are `ghost` `icon` buttons
  ([components::REQ-002](components.md)) holding a left and a right chevron.
- date-picker::REQ-006/AC-03: Each dropdown shows its value and a 14px chevron in the look and height of the select's
  trigger ([components::REQ-004/AC-01](components.md), [components::REQ-004/AC-06](components.md)), with 8px of
  padding before its value and its chevron 8px in from the dropdown's end.
- date-picker::REQ-006/AC-04: The weekday names are `text-xs` in `--muted-foreground`, each centred over its column.
- date-picker::REQ-006/AC-05: A day is a 28 × 28px button with `rounded-md` corners and its number centred in
  `text-sm`; the days stand 4px apart in both directions. The month's own days are in `--foreground`, the days from
  the months before and after in `--muted-foreground`.
- date-picker::REQ-006/AC-06: A day under the pointer shows the wash. The selected day has a `--primary` ground and
  `--primary-foreground` text in a heavier weight, under the pointer as well. The current day, when not selected, has
  its number in `--primary` in a heavier weight.
- date-picker::REQ-006/AC-07: Keyboard focus on a day, a button or a dropdown shows the outline of
  [components::REQ-001/AC-01](components.md).
- date-picker::REQ-006/AC-08: Where the caption row is wider than the grid of days, the popup is as wide as the
  caption row and the grid stands centred under it.
- date-picker::REQ-006/AC-09: The today button is a `ghost` text button ([components::REQ-002](components.md)) with
  8px of horizontal padding, and stands against the month buttons on either side of it.
- date-picker::REQ-006/AC-10: The weekday names of Saturday and Sunday, in whichever columns
  date-picker::REQ-005/AC-05 puts them, and the numbers of the month's own Saturdays and Sundays are in `--weekend`,
  and the numbers of the Saturdays and Sundays of the months before and after in `--weekend-muted`, in the regular
  weight, in place of the colours of date-picker::REQ-006/AC-04 and AC-05. The current day on a Saturday or Sunday has
  its number in `--weekend` in the heavier weight, in place of the current day's `--primary` of
  date-picker::REQ-006/AC-06; a selected Saturday or Sunday takes the selected day's look of
  date-picker::REQ-006/AC-06.
- date-picker::REQ-006/AC-11: Behind the six rows of days stands the number of the month shown
  (date-picker::REQ-005/AC-01), centred on them, its type two thirds as tall as they are, in `--accent-strong` and the
  heavier weight of date-picker::REQ-006/AC-06; it is not cut where it is wider than the rows. It is under the days,
  takes no pointer, and is hidden from screen readers. Its size is the date picker's exception to
  [theming::REQ-008/AC-01](theming.md).

## Constraints

### date-picker::CON-001 How a date is written (direct acceptance)

Applies to: the date picker. The date picker's exception to [components::CON-001](components.md): the names of
weekdays and months, the day numbers, the year, and the spoken form of each day are written by the browser's `Intl` in
the language the app passes (date-picker::REQ-005/AC-01), not passed by the app, and so is the month's number behind
the days; every other text the picker shows or announces is the app's.

## Failure modes and boundaries

- **A press on the selected day**, such as the current day selected while no other is: date-picker::REQ-004/AC-01.
- **A selected day outside `fromYear` to `toYear`**: no month the popup can show holds it
  (date-picker::REQ-003/AC-04), so no day shows as selected; the popup opens by date-picker::REQ-003/AC-05.
- **`value` a day in another month than `defaultMonth`**: date-picker::REQ-003/AC-01; the selected day shows once its
  month is shown.
- **The arrow keys past the first or last day the popup can show**: the focus stays on that day.
- **A trigger text longer than the trigger is wide**: [components::REQ-001/AC-05](components.md), as for a select's
  trigger.
- **No room below the trigger**: date-picker::REQ-002/AC-02.
- **No room below or above the trigger**: date-picker::REQ-002/AC-09.
- **No room right of the trigger's left edge**: date-picker::REQ-002/AC-08.
- **A window narrower than the popup**, as a long word for today in a small window makes it:
  date-picker::REQ-002/AC-10.
- **The current day outside `fromYear` to `toYear`**: date-picker::REQ-004/AC-08.

## Implementation Decisions

The shared requirements are in [components](components.md). Each decision carries its reason and the alternative it
rejected (this repository keeps decisions in its specs; see `AGENTS.md`).

- **Built on react-day-picker, from shadcn/ui's `calendar` and `popover` in the Mira style**
  ([components::CON-003](components.md)). Base UI 1.9.0 has no calendar, and react-day-picker gives the grid's
  keyboard movement and its announced dates. The kit depends on react-day-picker, which brings date-fns; a consumer
  installs neither. The owner's choice. Rejected: a grid written in the kit, with its keyboard and screen-reader
  behaviour written and checked anew.
- **A year dropdown and a month dropdown in the caption, beside the previous- and next-month buttons**, each the
  system's own list (a wheel on an iPhone). react-day-picker and shadcn/ui's `calendar` offer them. The owner's choice.
  Rejected: a caption that switches the grid to twelve months and then to years, as Ant Design's and MUI's pickers do,
  which react-day-picker does not offer.
- **The app passes the first and the last year** (date-picker::REQ-003/AC-04). A birthday, a plan and a bill need
  different ranges, and react-day-picker's default range ends with the current year, which leaves out next year's
  plans. The owner's choice. Rejected: a fixed wide range in the kit.
- **The language's own names, from the browser** (date-picker::CON-001). A month of days carries dozens of words —
  seven weekdays, twelve months, the caption and every day's spoken date — that every app would otherwise write out
  the same, while the actions' names stay the app's like any other text. The app passes a language tag and needs no
  dependency of its own. The owner's choice. Rejected: the app passing react-day-picker's locale objects, which would
  make every consumer depend on react-day-picker at the kit's version; and the app passing every word.
- **The week starts on Monday unless the app says otherwise** (date-picker::REQ-005/AC-05). The owner's choice.
  Rejected: a required first day; and the language's own first day, which the browsers do not all report.
- **A date picker may have no selected day, and starts at the current day when the app gives none**
  (date-picker::REQ-004/AC-02, AC-03). A date not yet chosen is an ordinary state, as a calendar with no day open is.
  The owner's choice. Rejected: a date picker that always has a selected day, as the select always has a selected
  value, which would make an app pass a day it has not chosen.
- **The trigger is the select's trigger** (date-picker::REQ-001/AC-02): a control that opens a popup to choose from
  looks the same across the kit. The owner's choice. Rejected: a button with a leading calendar icon.
- **A press on the selected day reports it again** (date-picker::REQ-004/AC-01). Choosing a day is an action as well
  as a value: an app that opens what is on the day chosen opens it again. Rejected: react-day-picker's default, which
  clears the selection on that press.
- **The popup keeps the keyboard inside it and lets the pointer act outside** (date-picker::REQ-002/AC-06, AC-07). The
  WAI-ARIA APG's date picker dialog keeps Tab inside the dialog, and the select's popup lets a click outside act on
  what it lands on. Rejected: a modal popup that blocks the page, and a popup Tab leaves without closing.
- **The popup keeps within the window** (date-picker::REQ-002/AC-08 to AC-10) by Base UI's alignment flip and shift:
  an edge lined up with the trigger's first, then moved in, with no room kept at the sides so that a popup that fits
  keeps an edge on its trigger's even where the trigger touches the window's edge. A popup that runs off the window
  cannot be reached without scrolling the page, which closes it (date-picker::REQ-002/AC-03). A popup wider than the
  window wraps its caption row, whose length the app's word for today sets, rather than cut the grid's columns, so
  every control stays on screen. Rejected: a popup running past a narrow window's edge; a tighter caption row, which a
  longer word for today outgrows; and a cut word for today.
- **The day numbers in the language's digits** (date-picker::REQ-005/AC-01), as `Intl` writes the year and the spoken
  dates, so the popup does not mix two sets of digits. An app that wants Latin digits in a language whose default is
  another passes a tag that says so, such as `ar-EG-u-nu-latn`. Rejected: Latin digits always, react-day-picker's
  default.
- **A month button keeps the focus when it becomes disabled** (date-picker::REQ-003/AC-07), so the focus stays where
  the user put it. Rejected: a disabled button out of the Tab order, with the focus moved to the grid.
- **A today button that chooses the current day and closes the popup** (date-picker::REQ-004/AC-08), as the browser's
  own date picker and Ant Design's do, in one press, and disabled, not hidden, where the popup cannot show the current
  day, as theirs are. Its text is the app's, as `Intl` writes the word for today in lower case. Rejected: a button that
  only shows the current month, leaving the press on the day to do.
- **The today button between the month buttons, at the end of the caption row, the year and the month at its start**
  (date-picker::REQ-002/AC-05), at the top of the popup as calendars place it: Element Plus's and Naive UI's calendars
  put their today button between the previous- and next-month buttons, at the end of the row that names the month.
  The owner's choice. Rejected: the today button after the next-month button, apart from the month buttons, as Arco
  Design's calendar places it; and a row of its own, under the grid or above the caption row.
- **Saturday and Sunday in red** (date-picker::REQ-006/AC-10), as printed calendars have them, so the working days and
  the weekend read apart at a glance. The owner's choice. They are Saturday and Sunday whichever day the week starts
  on, as the owner named them; those of the months before and after are a greyer red, so the weekend columns read
  through the whole grid while those days still read as another month's. The two reds are tokens of their own,
  `--weekend` and `--weekend-muted` ([theming](theming.md)), rather than `--error-foreground`, whose red means an
  error. Rejected: the theme colour, which marks the current day; muted weekends, as iOS's calendar has, which would
  read as days of the months before and after; and a wash over the weekend columns, as macOS's calendar has, which
  would hide the wash under the pointer.
- **The month's number faint behind the days** (date-picker::REQ-006/AC-11), so the month shown reads at a glance
  without reading the caption. The owner's choice. In `--accent-strong`, not `--accent`: a day over the number shows
  `--accent` under the pointer, which an `--accent` number would hide. Rejected: the month's short name, whose length
  changes with the language.
- **Six rows of days in every month** (date-picker::REQ-002/AC-04). The popup keeps its height as the months change, so
  a popup opened above its trigger does not move away from it. Rejected: as many rows as the month needs.
- **The selected day is filled, the current day only coloured** (date-picker::REQ-006/AC-06). The fill reads as the
  choice and stays apart from the wash under the pointer; the current day must be found without looking chosen.
  shadcn/ui's `calendar` fills the selected day the same way. Rejected: shadcn/ui's muted ground for the current day,
  which reads as a hovered day.
- **No colour changes with a transition and nothing moves as the popup opens or closes**, as for the select's popup
  ([components::REQ-001/AC-04](components.md)). Rejected: shadcn/ui's fade and zoom on the popover.

## Out of Scope

- **A range of days, several days, or a time of day**: no consumer needs them yet; each would be a component of its own
  or an option added later without breaking a caller.
- **Days that cannot be chosen** within the years given, and **marks on days** (holidays, events, lunar dates): no
  consumer needs them yet.
- **Clearing the selection from the popup, typing a date, and week numbers**: not part of the first release's look.
- **A weekend other than Saturday and Sunday**, or one that follows the language: no consumer needs one yet; an option
  for it can be added later without breaking a caller.
