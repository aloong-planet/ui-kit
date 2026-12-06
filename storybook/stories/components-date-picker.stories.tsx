// date-picker::REQ-001 to REQ-006 on the DatePicker, in a consumer of the kit. The owner confirms the date picker's look
// on these stories, the popup included, switching the theme and light/dark with the toolbar (components::CON-002). Its
// look under the pointer and under keyboard focus, its keys, and what choosing, scrolls and resizes do are checked with
// a real pointer and keyboard in tests/date-picker.test.tsx, since a play function's events do not make the browser
// apply `:hover` or `:focus-visible`.
import { Button, DatePicker, Select } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { computed } from './support/computed'
import { castShadows, positionerAncestorsWith } from './support/floating'
import { calendar, days, monthButton } from './support/date-picker'

const meta = {
  title: 'Components/Date picker',
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

const english = { popup: 'Choose a day', previousMonth: 'Previous month', nextMonth: 'Next month', year: 'Year', month: 'Month', today: 'Today' }
const chinese = { popup: '选择日期', previousMonth: '上个月', nextMonth: '下个月', year: '年', month: '月', today: '今天' }

// The trigger's text an app passes: the chosen day in words, or a prompt when none is chosen
const longDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' })

// A date picker as an app uses one: the selected day held in the app's state and changed by `onValueChange`, beside a
// select and a button of its height. `onValueChange` and the button's `onClick` are logged in Storybook's actions panel,
// where the owner sees what the picker reported and that a click outside the open popup reaches the button.
export const Default: StoryObj<{ onValueChange: (day: Date) => void; onClick: () => void }> = {
  args: { onValueChange: fn(), onClick: fn() },
  render: function Render({ onValueChange, onClick }) {
    const [day, setDay] = useState<Date | null>(new Date(2026, 11, 16))
    return (
      <div className="flex items-center gap-3">
        <DatePicker
          className="w-48"
          label={day ? longDate.format(day) : 'No day chosen'}
          locale="en-US"
          labels={english}
          fromYear={2020}
          toYear={2030}
          value={day}
          onValueChange={(next) => {
            onValueChange(next)
            setDay(next)
          }}
        />
        <Select aria-label="Sort by" options={[{ value: 'name', label: 'Name' }]} defaultValue="name" />
        <Button onClick={onClick}>Refresh</Button>
      </div>
    )
  },
  // date-picker::REQ-001/AC-01, AC-02 and AC-04 at rest: the trigger, named by its text, has the select trigger's box,
  // ground, border, text and chevron, in the 192px `className` gives it
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'December 16, 2026' })
    const select = canvas.getByRole('combobox', { name: 'Sort by' })
    const look = (element: HTMLElement) => {
      const style = getComputedStyle(element)
      const chevron = element.querySelector('svg')
      const text = element.querySelector('span')
      if (!chevron || !text) throw new Error('no chevron or text')
      const icon = chevron.getBoundingClientRect()
      return {
        height: element.getBoundingClientRect().height,
        ground: style.backgroundColor,
        border: [style.borderTopWidth, style.borderTopColor],
        radius: style.borderTopLeftRadius,
        padding: [style.paddingLeft, style.paddingRight],
        text: [getComputedStyle(text).fontSize, getComputedStyle(text).fontWeight, getComputedStyle(text).color],
        chevron: [icon.width, getComputedStyle(chevron).color, getComputedStyle(chevron).rotate],
      }
    }
    await expect({ ...look(trigger), width: trigger.getBoundingClientRect().width }).toEqual({ ...look(select), width: 192 })
    await expect(look(trigger)).toEqual(
      expect.objectContaining({ height: 28, ground: computed('color', 'var(--background)'), radius: '7px' }),
    )
  },
}

// The popup open in English, for the owner to confirm its look. date-picker::REQ-002/AC-02 to AC-05, REQ-006/AC-01 to
// AC-05, AC-08 and AC-09: 6px below the trigger on its left edge, a floating surface that nothing clips, with 10px of
// padding and `rounded-lg` corners; the caption row holds the month and the year at its start and the previous-month,
// today and next-month buttons at its end, 8px above the weekday row; six rows of seven days, 28px squares 4px apart
// and centred under the caption row, the days of the months before and after muted. The weekend in red and the
// month's number behind the days (REQ-006/AC-10, AC-11) are checked in tests/date-picker.test.tsx.
export const Open: Story = {
  render: () => (
    <DatePicker label="December 16, 2026" locale="en-US" labels={english} fromYear={2020} toYear={2030} defaultValue={new Date(2026, 11, 16)} />
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'December 16, 2026' })
    await userEvent.click(trigger)
    const surface = await calendar()
    const box = surface.getBoundingClientRect()
    const anchor = trigger.getBoundingClientRect()
    const style = getComputedStyle(surface)
    await expect({
      top: box.top - anchor.bottom,
      left: box.left - anchor.left,
      ground: style.backgroundColor,
      border: [style.borderTopWidth, style.borderTopColor],
      shadow: castShadows(style.boxShadow),
      radius: style.borderTopLeftRadius,
      padding: style.padding,
    }).toEqual({
      top: 6,
      left: 0,
      ground: computed('color', 'var(--popover)'),
      border: ['1px', computed('color', 'var(--border-strong)')],
      shadow: [computed('box-shadow', 'var(--shadow-pop)')],
      radius: '8.75px',
      padding: '10px',
    })
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    await expect({ hitsPopup: hit ? surface.contains(hit) : false, clippingAncestors: positionerAncestorsWith(surface) }).toEqual({
      hitsPopup: true,
      clippingAncestors: [],
    })

    // The caption row: the dropdowns at its start and the previous-month, today and next-month buttons at its end, on
    // one line (which dropdown comes first is the language's, checked in packages/ui/tests/date-picker-caption.test.ts
    // and tests/date-picker.test.tsx), and its controls' boxes; each dropdown's value 8px in from its start and its
    // chevron 8px in from its end (date-picker::REQ-006/AC-03); the today button a `ghost` text button of the kit's
    // default height, drawn as the month buttons, with 8px each side of its text and against the month buttons on
    // either side (date-picker::REQ-006/AC-09, components::REQ-002)
    const previous = monthButton(surface, 'Previous month')
    const next = monthButton(surface, 'Next month')
    const today = within(surface).getByRole('button', { name: 'Today' })
    const year = within(surface).getByRole('combobox', { name: 'Year' })
    const month = within(surface).getByRole('combobox', { name: 'Month' })
    const caption = surface.firstElementChild?.getBoundingClientRect()
    if (!caption) throw new Error('no caption row')
    const controls = [month, year, previous, today, next].map((element) => ({
      name: element.getAttribute('aria-label') ?? element.textContent,
      rect: element.getBoundingClientRect(),
    }))
    const look = (element: HTMLElement) => {
      const style = getComputedStyle(element)
      return [style.color, style.backgroundColor, style.borderTopColor]
    }
    await expect({
      order: [...controls].sort((a, b) => a.rect.left - b.rect.left).map((control) => control.name),
      middles: new Set(controls.map((control) => control.rect.top + control.rect.height / 2)).size,
      fromStart: controls[0].rect.left - caption.left,
      fromEnd: caption.right - controls[4].rect.right,
      today: { height: today.getBoundingClientRect().height, look: look(today) },
    }).toEqual({
      order: ['Month', 'Year', 'Previous month', 'Today', 'Next month'],
      middles: 1,
      fromStart: 0,
      fromEnd: 0,
      today: { height: 28, look: look(next) },
    })
    const ghost = getComputedStyle(previous)
    const chevron = (element: HTMLElement) => {
      const found = element.nextElementSibling
      if (!found) throw new Error('no chevron')
      return found.getBoundingClientRect()
    }
    const todayBox = today.getBoundingClientRect()
    await expect({
      buttons: [previous, next].map((element) => [element.getBoundingClientRect().width, element.getBoundingClientRect().height]),
      buttonGround: ghost.backgroundColor,
      dropdowns: [year, month].map((element) => {
        const dropdown = getComputedStyle(element)
        return [element.getBoundingClientRect().height, dropdown.backgroundColor, dropdown.borderTopColor, dropdown.fontSize]
      }),
      dropdownInsets: [year, month].map((element) => [
        getComputedStyle(element).paddingLeft,
        element.getBoundingClientRect().right - chevron(element).right,
      ]),
      todayPadding: [getComputedStyle(today).paddingLeft, getComputedStyle(today).paddingRight],
      todayAgainst: [todayBox.left - previous.getBoundingClientRect().right, next.getBoundingClientRect().left - todayBox.right],
    }).toEqual({
      buttons: [
        [28, 28],
        [28, 28],
      ],
      buttonGround: computed('color', 'transparent'),
      dropdowns: Array(2).fill([28, computed('color', 'var(--background)'), computed('color', 'var(--border-strong)'), '12.5px']),
      dropdownInsets: Array(2).fill(['8px', 8]),
      todayPadding: ['8px', '8px'],
      todayAgainst: [0, 0],
    })

    // The weekday row and the days
    const grid = within(surface).getByRole('grid')
    const weekdays = [...grid.querySelectorAll<HTMLElement>('th')]
    const all = days(surface)
    const rects = all.map((day) => day.getBoundingClientRect())
    await expect({
      weekdays: weekdays.length,
      weekdayText: [getComputedStyle(weekdays[0]).fontSize, getComputedStyle(weekdays[0]).color],
      captionGap: weekdays[0].getBoundingClientRect().top - caption.bottom,
      days: all.length,
      size: [rects[0].width, rects[0].height],
      radius: getComputedStyle(all[0]).borderTopLeftRadius,
      across: rects[1].left - rects[0].right,
      down: rects[7].top - rects[0].bottom,
      // 10px of padding inside the 1px border, from the caption row's ends; the grid centred, to a fraction of a pixel
      // where the popup's width, set by the today button's text, is not whole
      captionInset: [caption.left - box.left, box.right - caption.right],
      centred: Math.abs(rects[0].left - box.left - (box.right - rects[6].right)) < 0.1,
      outside: getComputedStyle(all[0]).color,
      own: getComputedStyle(all[1]).color,
    }).toEqual({
      weekdays: 7,
      weekdayText: ['11px', computed('color', 'var(--muted-foreground)')],
      captionGap: 8,
      days: 42,
      size: [28, 28],
      radius: '7px',
      across: 4,
      down: 4,
      captionInset: [11, 11],
      centred: true,
      // December 2026 starts on a Tuesday, so its first row opens with Monday 30 November
      outside: computed('color', 'var(--muted-foreground)'),
      own: computed('color', 'var(--foreground)'),
    })
  },
}

// The popup open in Chinese, for the owner to confirm its look: the year before the month in the caption, the weekdays
// and the dropdowns' values written by the browser in Chinese (date-picker::REQ-002/AC-05, REQ-005/AC-01, AC-04; checked
// in tests/date-picker.test.tsx)
export const Chinese: Story = {
  render: () => (
    <DatePicker label="2026年12月16日" locale="zh-CN" labels={chinese} fromYear={2020} toYear={2030} defaultValue={new Date(2026, 11, 16)} />
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: '2026年12月16日' }))
  },
}

// date-picker::REQ-003/AC-04: the popup on January of the first year, for the owner to confirm the disabled
// previous-month button's faded look (components::REQ-001/AC-02)
export const FirstMonth: Story = {
  render: () => <DatePicker label="January 1, 2020" locale="en-US" labels={english} fromYear={2020} toYear={2030} defaultValue={new Date(2020, 0, 1)} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'January 1, 2020' }))
  },
}

// date-picker::REQ-005/AC-05: a week that starts on Sunday, Sunday and Saturday in its first and last columns in the
// theme colour (date-picker::REQ-006/AC-10)
export const SundayFirst: Story = {
  render: () => (
    <DatePicker
      label="December 16, 2026"
      locale="en-US"
      labels={english}
      fromYear={2020}
      toYear={2030}
      weekStartsOn={0}
      defaultValue={new Date(2026, 11, 16)}
    />
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'December 16, 2026' }))
  },
}

// date-picker::REQ-004/AC-02: no day selected; the current day still shows in `--primary` when its month is shown
export const NoDaySelected: Story = {
  render: () => <DatePicker label="No day chosen" locale="en-US" labels={english} fromYear={2020} toYear={2030} defaultValue={null} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'No day chosen' }))
  },
}

// components::REQ-004/AC-02 for the date picker (date-picker::REQ-002/AC-02): a trigger with no room below it opens its
// popup 6px above it
export const NearBottom: Story = {
  render: () => (
    <div className="fixed bottom-3 left-3">
      <DatePicker label="December 16, 2026" locale="en-US" labels={english} fromYear={2020} toYear={2030} defaultValue={new Date(2026, 11, 16)} />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'December 16, 2026' })
    await userEvent.click(trigger)
    const surface = await calendar()
    await expect(trigger.getBoundingClientRect().top - surface.getBoundingClientRect().bottom).toBe(6)
  },
}

// date-picker::REQ-002/AC-08: a trigger at the window's right edge opens its popup with the popup's right edge on its
// own, for the owner to see; tests/date-picker.test.tsx checks where it stands. A window too short for the popup
// (date-picker::REQ-002/AC-09) is seen by making the browser window short on this story or on Open.
export const NearRightEdge: Story = {
  render: () => (
    <div className="fixed top-3 right-3">
      <DatePicker label="December 16, 2026" locale="en-US" labels={english} fromYear={2020} toYear={2030} defaultValue={new Date(2026, 11, 16)} />
    </div>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'December 16, 2026' }))
    await calendar()
  },
}

// date-picker::REQ-002/AC-10: a popup wider than the window, in French, whose word for today is longer, in a window
// 280px wide (its caption row needs 298px on one line, so it fits the "Small mobile" viewport's 320px), for the owner
// to see the month buttons and the today button on a second line at the caption row's end; tests/date-picker.test.tsx
// checks where they stand.
const french = { popup: 'Choisir un jour', previousMonth: 'Mois précédent', nextMonth: 'Mois suivant', year: 'Année', month: 'Mois', today: 'Aujourd’hui' }
export const NarrowWindow: Story = {
  globals: { viewport: { value: '280-568', isRotated: false } },
  render: () => <DatePicker label="16 décembre 2026" locale="fr-FR" labels={french} fromYear={2020} toYear={2030} defaultValue={new Date(2026, 11, 16)} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: '16 décembre 2026' }))
    await calendar()
  },
}

// date-picker::REQ-004/AC-08: a picker whose years end before the current day's year, its today button disabled, for
// the owner to see; packages/ui/tests/date-picker-today.test.ts checks when the button is disabled.
export const TodayOutsideYears: Story = {
  render: () => <DatePicker label="No day chosen" locale="en-US" labels={english} fromYear={2000} toYear={2010} defaultValue={null} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'No day chosen' }))
    await calendar()
  },
}

// components::REQ-014 for the date picker (date-picker::REQ-002/AC-03): a date picker above an area that scrolls, on a
// page that scrolls. The trigger is centred, so a window of another width moves it.
export const InScrollingArea: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex justify-center">
        <DatePicker
          className="w-48"
          label="December 16, 2026"
          locale="en-US"
          labels={english}
          fromYear={2020}
          toYear={2030}
          defaultValue={new Date(2026, 11, 16)}
        />
      </div>
      <div data-area className="h-[40vh] overflow-y-auto border border-dashed border-border-strong p-2">
        <p className="h-[1600px] text-muted-foreground">An area that scrolls</p>
      </div>
      <div className="h-[150vh]" />
    </div>
  ),
}

// date-picker::REQ-001/AC-05: a disabled date picker shows its muted look; `onValueChange` is logged in Storybook's
// actions panel, where the owner sees that no day gets chosen
export const Disabled: StoryObj<{ onValueChange: (day: Date) => void }> = {
  args: { onValueChange: fn() },
  render: ({ onValueChange }) => (
    <DatePicker
      label="December 16, 2026"
      locale="en-US"
      labels={english}
      fromYear={2020}
      toYear={2030}
      defaultValue={new Date(2026, 11, 16)}
      onValueChange={onValueChange}
      disabled
    />
  ),
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole('button', { name: 'December 16, 2026' })).opacity).toBe('0.45')
  },
}

// components::REQ-001/AC-01: the look of keyboard focus on the trigger, for the owner to confirm; focus moved by a
// script shows the keyboard's outline when no pointer has been used on the page
export const KeyboardFocus: Story = {
  render: () => <DatePicker label="December 16, 2026" locale="en-US" labels={english} fromYear={2020} toYear={2030} defaultValue={new Date(2026, 11, 16)} />,
  play: ({ canvas }) => {
    canvas.getByRole('button', { name: 'December 16, 2026' }).focus()
  },
}

// components::REQ-001/AC-05 for the trigger: a text longer than the trigger stays on one line and is cut with an
// ellipsis, and the trigger keeps its height inside its column
export const LongLabel: Story = {
  render: () => (
    <div className="w-36 border border-dashed border-border-strong p-2">
      <DatePicker
        className="w-full"
        label="Wednesday, December 16, 2026"
        locale="en-US"
        labels={english}
        fromYear={2020}
        toYear={2030}
        defaultValue={new Date(2026, 11, 16)}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const column = canvasElement.querySelector('div')?.getBoundingClientRect()
    if (!column) throw new Error('no column')
    const trigger = canvas.getByRole('button', { name: 'Wednesday, December 16, 2026' })
    const cut = [...trigger.querySelectorAll<HTMLElement>('*')].filter((node) => {
      const style = getComputedStyle(node)
      return style.textOverflow === 'ellipsis' && node.scrollWidth > node.clientWidth
    })
    const rect = trigger.getBoundingClientRect()
    await expect({ cut: cut.map((node) => node.textContent), height: rect.height, inside: rect.right <= column.right }).toEqual({
      cut: ['Wednesday, December 16, 2026'],
      height: 28,
      inside: true,
    })
  },
}
