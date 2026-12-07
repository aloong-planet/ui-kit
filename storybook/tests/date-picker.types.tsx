// date-picker::REQ-001/AC-01, date-picker::REQ-003/AC-04, date-picker::REQ-005/AC-01, date-picker::REQ-005/AC-02 and
// date-picker::REQ-005/AC-05, type-checked by `pnpm typecheck`, never run: each use marked `@ts-expect-error` breaks
// one rule and fails the type check, and the first uses keep every rule while passing the props an app passes.
import { DatePicker, type DatePickerProps } from '@aloong-planet/ui'

declare const day: Date | null
declare const setDay: (day: Date) => void

const labels = { popup: 'Choose a day', previousMonth: 'Previous month', nextMonth: 'Next month', year: 'Year', month: 'Month', today: 'Today' }
const picker = { label: 'December 2026', locale: 'en-US', labels, fromYear: 2020, toYear: 2030 } satisfies DatePickerProps

// The props without one of them, and the labels without one of theirs
declare function pickerWithout<K extends keyof typeof picker>(key: K): Omit<typeof picker, K>
declare function labelsWithout<K extends keyof typeof labels>(key: K): Omit<typeof labels, K>

export const examples = <>
  <DatePicker {...picker} />
  <DatePicker
    {...picker}
    value={day}
    onValueChange={(chosen: Date) => setDay(chosen)}
    defaultMonth={new Date(2026, 11, 1)}
    weekStartsOn={0}
    disabled
    className="w-40"
  />
  <DatePicker {...picker} defaultValue={null} />
  <DatePicker {...picker} defaultValue={new Date(2026, 11, 16)} />
  {/* @ts-expect-error A picker needs its label. */}
  <DatePicker {...pickerWithout('label')} />
  {/* @ts-expect-error The label is plain text. */}
  <DatePicker {...picker} label={<strong>December 2026</strong>} />
  {/* @ts-expect-error A picker needs its language. */}
  <DatePicker {...pickerWithout('locale')} />
  {/* @ts-expect-error A picker needs its first year. */}
  <DatePicker {...pickerWithout('fromYear')} />
  {/* @ts-expect-error A picker needs its last year. */}
  <DatePicker {...pickerWithout('toYear')} />
  {/* @ts-expect-error A picker needs its labels. */}
  <DatePicker {...pickerWithout('labels')} />
  {/* @ts-expect-error The popup needs its name. */}
  <DatePicker {...picker} labels={labelsWithout('popup')} />
  {/* @ts-expect-error The previous-month button needs its name. */}
  <DatePicker {...picker} labels={labelsWithout('previousMonth')} />
  {/* @ts-expect-error The next-month button needs its name. */}
  <DatePicker {...picker} labels={labelsWithout('nextMonth')} />
  {/* @ts-expect-error The year dropdown needs its name. */}
  <DatePicker {...picker} labels={labelsWithout('year')} />
  {/* @ts-expect-error The month dropdown needs its name. */}
  <DatePicker {...picker} labels={labelsWithout('month')} />
  {/* @ts-expect-error The today button needs its text. */}
  <DatePicker {...picker} labels={labelsWithout('today')} />
  {/* @ts-expect-error A week starts on a day from Sunday, 0, to Saturday, 6. */}
  <DatePicker {...picker} weekStartsOn={7} />
  {/* @ts-expect-error The selected day is the app's or the picker's, not both. */}
  <DatePicker {...picker} value={day} defaultValue={day} />
</>
