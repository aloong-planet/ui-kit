// Whether a date picker's today button can be pressed (date-picker::REQ-004/AC-08), as the rule that decides it. That
// the button is disabled when the rule says no is checked in the browser, in storybook/tests/date-picker.test.tsx.
import { expect, test } from 'vitest'
import { canChooseToday } from '../src/components/ui/date-picker'

// date-picker::REQ-004/AC-08 and the failure mode "The current day outside `fromYear` to `toYear`": on 16 December
// 2026, years after it, years before it, and its year alone
test.each([
  ['after the current year', 2027, 2030, false],
  ['before the current year', 2020, 2025, false],
  ['of the current year alone', 2026, 2026, true],
] as const)('with years %s, the today button can be pressed: %s', (_, fromYear, toYear, choosable) => {
  expect(canChooseToday({ today: new Date(2026, 11, 16, 12), fromYear, toYear })).toBe(choosable)
})
