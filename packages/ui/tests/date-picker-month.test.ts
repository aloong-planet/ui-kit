// The month a date picker's popup opens on (date-picker::REQ-003/AC-01, AC-05), as the rule that picks it. That the
// popup opens on the month it picks is checked in the browser, in storybook/tests/date-picker.test.tsx.
import { expect, test } from 'vitest'
import { openingMonth } from '../src/components/ui/date-picker'

// The year, month (1 to 12), day and hour of a `Date` in the time zone the test runs in
const parts = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours()]

const years = { fromYear: 2020, toYear: 2027 }

// date-picker::REQ-003/AC-01: `defaultMonth` first, then the selected day's month, then the current month, each a
// different month, taken away in turn; the month opened is given as its first day at local midnight
test.each([
  ['defaultMonth', { defaultMonth: new Date(2024, 2, 10), selected: new Date(2025, 6, 20) }, [2024, 3, 1, 0]],
  ['the selected day', { selected: new Date(2025, 6, 20, 15) }, [2025, 7, 1, 0]],
  ['the current day', { selected: null }, [2026, 12, 1, 0]],
] as const)('the popup opens on the month of %s when nothing before it is given', (_, given, month) => {
  expect(parts(openingMonth({ ...given, today: new Date(2026, 11, 6, 9, 30), ...years }))).toEqual(month)
})

// date-picker::REQ-003/AC-05: a month before January of `fromYear` opens January of `fromYear`, one after December of
// `toYear` opens December of `toYear`, and one between them opens itself
test.each([
  ['before the first year', 'January of the first year', new Date(2019, 4, 1), [2020, 1, 1, 0]],
  ['after the last year', 'December of the last year', new Date(2028, 1, 1), [2027, 12, 1, 0]],
  ['within the years', 'itself', new Date(2024, 6, 1), [2024, 7, 1, 0]],
] as const)('a month %s opens %s', (_, __, defaultMonth, month) => {
  expect(parts(openingMonth({ defaultMonth, selected: null, today: new Date(2026, 11, 6), ...years }))).toEqual(month)
})
