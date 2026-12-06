// The order of the year and month dropdowns in a date picker's caption row (date-picker::REQ-002/AC-05), as the rule
// that picks it: the order in which the language writes a year and a month. That the caption row follows it is checked
// in the browser, in storybook/tests/date-picker.test.tsx.
import { expect, test } from 'vitest'
import { writesYearFirst } from '../src/components/ui/date-picker'

// date-picker::REQ-002/AC-05: languages that write the month first ("Jan 2000", "Jan. 2000") and the year first
// ("2000年1月", "2000. jan.")
test.each([
  ['en-US', false],
  ['de-DE', false],
  ['zh-CN', true],
  ['ja-JP', true],
  ['hu-HU', true],
] as const)('%s writes the year first: %s', (locale, yearFirst) => {
  expect(writesYearFirst(locale)).toBe(yearFirst)
})
