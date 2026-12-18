import { expect, it } from 'vitest'
import { pageCount, pageItems, pageRange, pageWithin } from '../src/lib/pagination'

// pagination::REQ-001/AC-03
it.each([
  [1, 1, [1]],
  [3, 5, [1, 2, 3, 4, 5]],
  [1, 7, [1, 2, 'gap', 7]],
  [4, 7, [1, 2, 3, 4, 5, 6, 7]],
  [5, 10, [1, 'gap', 4, 5, 6, 'gap', 10]],
  [3, 10, [1, 2, 3, 4, 'gap', 10]],
  [10, 10, [1, 'gap', 9, 10]],
])('shows page %i of %i as %j', (current, count, expected) => {
  expect(pageItems(current, count)).toEqual(expected)
})

// pagination::REQ-001, pagination::REQ-002
it.each([
  [0, 20, 1, 1, { from: 0, to: 0, total: 0 }],
  [45, 20, 3, 3, { from: 41, to: 45, total: 45 }],
  [40, 20, 2, 2, { from: 21, to: 40, total: 40 }],
])('counts %i items in pages of %i and gives the range of page %i', (total, size, page, count, range) => {
  expect(pageCount(total, size)).toBe(count)
  expect(pageRange(page, size, total)).toEqual(range)
})

// pagination Failure modes and boundaries: a page past the count or below 1
it.each([
  [12, 10, 10],
  [0, 10, 1],
  [4, 10, 4],
])('keeps page %i within %i pages as %i', (page, count, expected) => {
  expect(pageWithin(page, count)).toBe(expected)
})
