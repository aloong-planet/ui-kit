import { expect, it } from 'vitest'
import { checkboxGroupValue } from '../src/lib/checkbox-group'

const options = [{ value: 'a' }, { value: 'b' }, { value: 'c' }]

// checkbox::REQ-002/AC-03: the reported value follows the order of the options; the boundary "a group value holding a
// value none of the options has": such values stay, in the app's order, before the ticked options
it.each([
  [[], 'b', true, ['b']],
  [['c'], 'a', true, ['a', 'c']],
  [['c', 'a'], 'b', true, ['a', 'b', 'c']],
  [['a', 'c'], 'a', false, ['c']],
  [['x', 'c'], 'a', true, ['x', 'a', 'c']],
  [['y', 'x'], 'b', true, ['y', 'x', 'b']],
  [['c', 'x', 'a'], 'c', false, ['x', 'a']],
])('%j with %s ticked %s gives %j', (current, changed, checked, expected) => {
  expect(checkboxGroupValue(options, current, changed, checked)).toEqual(expected)
})
