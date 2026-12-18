// The page rules of the pagination control (pagination::REQ-001, pagination::REQ-002), shared with the table's paging.

/** A page button's number, or a gap standing for two or more pages left out */
export type PageItem = number | 'gap'

/** pagination::REQ-001: the total over the page size, rounded up, and at least 1 */
export function pageCount(total: number, pageSize: number) {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** pagination Failure modes and boundaries: a page past the count shows the last, one below 1 the first */
export function pageWithin(page: number, count: number) {
  return Math.min(Math.max(page, 1), count)
}

// pagination::REQ-001/AC-03: past seven pages, seven items: the first page, page 2 or a gap, three pages around the
// current one kept within pages 3 to count − 2, the page before the last or a gap, and the last page
export function pageItems(current: number, count: number): PageItem[] {
  if (count <= 7) return Array.from({ length: count }, (_, index) => index + 1)
  const start = Math.max(Math.min(current - 1, count - 4), 3)
  return [1, start > 3 ? 'gap' : 2, start, start + 1, start + 2, start + 2 < count - 2 ? 'gap' : count - 1, count]
}

// pagination::REQ-002: positions counted from 1 across the whole list; 0 and 0 for an empty list
export function pageRange(page: number, pageSize: number, total: number) {
  if (total === 0) return { from: 0, to: 0, total }
  const from = (page - 1) * pageSize + 1
  return { from, to: Math.min(page * pageSize, total), total }
}
