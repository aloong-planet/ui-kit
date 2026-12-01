import { expect, it } from 'vitest'
import { compareComponents, compareMembers, readmeComponents, specColumn } from '../scripts/component-inventory.ts'

it('reports a missing component and the member repeated in its place', () => {
  const list = readmeComponents('It provides the following components (button, search box,\nbutton and in-page alert).')
  expect(compareComponents(['Button', 'SearchBox', 'Card', 'Alert'], list)).toEqual([
    'duplicate button', 'missing Card',
  ])
})

it('accepts a new public member and the component spellings used in prose', () => {
  const list = readmeComponents('It provides the following components (search box, in-page alert and calendar).')
  expect(compareComponents(['SearchBox', 'Alert', 'Calendar'], list)).toEqual([])
})

it.each([
  ['| `default` | 14px |', ['missing sm']],
  ['| `default` | 14px |\n| `SM` | 10px |', ['unexpected SM', 'missing sm']],
  ['', ['missing default', 'missing sm']],
])('compares only the named sizes in the component section (%j)', (rows, problems) => {
  const spec = [
    '### components::REQ-002 Button', '| Size | Box |', '|---|---|', '| `sm` | 22px |', '',
    '### components::REQ-006 Card', ...(rows ? ['| Size | Spacing |', '|---|---|', rows] : []), '',
    '| Variant | Look |', '|---|---|', '| `dashed` | Dashed border |',
  ].join('\n')
  expect(compareMembers(['default', 'sm'], specColumn(spec, 'Size', 'Card'))).toEqual(problems)
})
