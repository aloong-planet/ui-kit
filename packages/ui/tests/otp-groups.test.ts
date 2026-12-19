import { expect, it } from 'vitest'
import { groupsAddUp } from '../src/lib/otp-groups'

// otp-field::REQ-001/AC-07 and the boundary of group sizes in otp-field: sizes split the slots only when each is a
// whole number above 0 and they add up to the length
it.each([
  [6, [3, 3], true],
  [6, [6], true],
  [8, [4, 4], true],
  [6, [2, 2, 2], true],
  [6, [2, 3], false],
  [6, [4, 3], false],
  [6, [], false],
  [6, [0, 6], false],
  [6, [-1, 7], false],
  [6, [2.5, 3.5], false],
])('length %i with sizes %j: %s', (length, sizes, expected) => {
  expect(groupsAddUp(length, sizes)).toBe(expected)
})
