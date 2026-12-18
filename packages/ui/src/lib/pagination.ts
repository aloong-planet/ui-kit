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

// pagination::REQ-001/AC-03: the first, the last, the current page and its neighbours; a single page left out is shown
export function pageItems(current: number, count: number): PageItem[] {
  const shown = [...new Set([1, current - 1, current, current + 1, count])]
    .filter(page => page >= 1 && page <= count)
    .sort((a, b) => a - b)
  const items: PageItem[] = []
  for (const page of shown) {
    const previous = items.at(-1)
    if (typeof previous === 'number' && page - previous === 2) items.push(previous + 1)
    else if (typeof previous === 'number' && page - previous > 2) items.push('gap')
    items.push(page)
  }
  return items
}

// pagination::REQ-002: positions counted from 1 across the whole list; 0 and 0 for an empty list
export function pageRange(page: number, pageSize: number, total: number) {
  if (total === 0) return { from: 0, to: 0, total }
  const from = (page - 1) * pageSize + 1
  return { from, to: Math.min(page * pageSize, total), total }
}
