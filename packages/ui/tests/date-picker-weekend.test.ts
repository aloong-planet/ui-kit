// Saturday and Sunday in a date picker's grid (date-picker::REQ-006/AC-10), as the rules that place them and colour
// them. That the grid colours the columns and the days these rules give is checked in the browser, in
// storybook/tests/date-picker.test.tsx.
import { expect, test } from 'vitest'
import { dayLook, weekendColumns } from '../src/components/ui/date-picker'

// date-picker::REQ-006/AC-10 with date-picker::REQ-005/AC-05: the columns of Saturday and Sunday, counted by hand, for
// a week from Monday, from Sunday, from Saturday and from Wednesday
test.each([
  ['Monday', 1, [6, 7]],
  ['Sunday', 0, [1, 7]],
  ['Saturday', 6, [1, 2]],
  ['Wednesday', 3, [4, 5]],
] as const)('in a week from %s, Saturday and Sunday stand in columns %j', (_, weekStartsOn, columns) => {
  expect(weekendColumns(weekStartsOn)).toEqual(columns)
})

// date-picker::REQ-006/AC-10 with date-picker::REQ-006/AC-05 and date-picker::REQ-006/AC-06: the look a day takes, for
// each mix of selected, the current day, a day of the months before and after, and a Saturday or Sunday that decides it
test.each([
  ['a selected weekend day that is the current day', { selected: true, today: true, outside: false, weekend: true }, 'selected'],
  ['the current day on a weekend', { selected: false, today: true, outside: false, weekend: true }, 'todayWeekend'],
  ['the current day on a weekend of the month after', { selected: false, today: true, outside: true, weekend: true }, 'todayWeekend'],
  ['the current day on a weekday of the month after', { selected: false, today: true, outside: true, weekend: false }, 'today'],
  ['a weekend day of the month after', { selected: false, today: false, outside: true, weekend: true }, 'outsideWeekend'],
  ['a weekday of the month after', { selected: false, today: false, outside: true, weekend: false }, 'outside'],
  ['a weekend day of the month', { selected: false, today: false, outside: false, weekend: true }, 'weekend'],
  ['a weekday of the month', { selected: false, today: false, outside: false, weekend: false }, 'own'],
] as const)('%s has the look of %s', (_, day, look) => {
  expect(dayLook(day)).toBe(look)
})
