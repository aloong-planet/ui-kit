import type { ReactNode } from "react"

type Value = string | number

type Filter = {
  label: string
  allLabel: string
  options: readonly { value: Value; label: string }[]
}

export type TableCellAction = { label: string } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
)

export type TableColumn<Row> = {
  id: string
  header: string
  cellAction?: (row: Row) => TableCellAction | null | undefined
} & (
  | {
    value: (row: Row) => Value
    cell?: (row: Row) => ReactNode
    sortable?: boolean
    searchable?: boolean
    filter?: Filter
  }
  | {
    cell: (row: Row) => ReactNode
    value?: never
    sortable?: never
    searchable?: never
    filter?: never
  }
)

export type TableColumnGroup<Row> = {
  id: string
  header: string
  children: readonly TableColumnDefinition<Row>[]
}
export type TableColumnDefinition<Row> = TableColumn<Row> | TableColumnGroup<Row>

type HeaderCell<Row> = { column: TableColumnDefinition<Row>; start: number; colSpan: number; rowSpan: number }

export function columnLayout<Row>(columns: readonly TableColumnDefinition<Row>[]) {
  const leaves: TableColumn<Row>[] = []
  const tiers: HeaderCell<Row>[][] = []

  function visit(column: TableColumnDefinition<Row>, depth: number) {
    const start = leaves.length
    if ('children' in column) {
      for (const child of column.children) visit(child, depth + 1)
      if (start === leaves.length) return
    } else {
      leaves.push(column)
    }
    const tier = tiers[depth] ??= []
    tier.push({ column, start, colSpan: leaves.length - start, rowSpan: 1 })
  }
  for (const column of columns) visit(column, 0)
  tiers.forEach((tier, depth) => {
    for (const cell of tier) {
      if (!('children' in cell.column)) cell.rowSpan = tiers.length - depth
    }
  })
  return { leaves, tiers }
}

export type TableSort = { id: string; direction: "ascending" | "descending" }

// The select takes strings. Keep numeric and textual options distinct, including a caller's empty string.
export function filterKey(value: Value) {
  return `${typeof value}:${value}`
}

export function visibleRows<Row>(rows: readonly Row[], columns: readonly TableColumn<Row>[], query: string,
  filters: ReadonlyMap<string, string>, sort: TableSort | null) {
  const needle = query.toLocaleLowerCase()
  const searchable = columns.filter(column => column.value && column.searchable !== false)
  const activeFilters = columns.flatMap(column => {
    const key = filters.get(column.id)
    if (!column.filter || !key || !column.filter.options.some(option => filterKey(option.value) === key)) return []
    return [{ value: column.value, key }]
  })
  const result = rows.filter(row =>
    activeFilters.every(filter => filterKey(filter.value(row)) === filter.key) &&
    (!needle || searchable.some(column => String(column.value?.(row)).toLocaleLowerCase().includes(needle))),
  )
  const value = columns.find(column => column.id === sort?.id && column.sortable)?.value
  if (value && sort) {
    result.sort((a, b) => {
      const left = value(a)
      const right = value(b)
      if (Number.isNaN(left)) return Number.isNaN(right) ? 0 : 1
      if (Number.isNaN(right)) return -1
      let order: number
      if (typeof left === "number" && typeof right === "number") order = left - right
      else if (typeof left !== typeof right) order = typeof left === "number" ? -1 : 1
      else order = String(left).localeCompare(String(right))
      return sort.direction === "ascending" ? order : -order
    })
  }
  return result
}
