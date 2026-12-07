import { cn } from "cn"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import { useState, type Key } from "react"
import { focusVisibleClass } from "../../lib/focus"
import type { AccessibleNameProps } from "../../lib/props"
import { filterKey, visibleRows, type TableColumn, type TableSort } from "../../lib/table-rows"
import { SearchBox } from "./search-box"
import { Select } from "./select"

export type { TableColumn } from "../../lib/table-rows"

export type TableProps<Row> = AccessibleNameProps & {
  rows: readonly Row[]
  columns: readonly TableColumn<Row>[]
  rowKey: (row: Row) => Key
  rowLink?: (row: Row) => { href: string; label: string } | null | undefined
  search?: { label: string; placeholder: string }
  emptyMessage: string
  className?: string
}

const searchClass = "max-w-xs"
const surfaceClass = "w-full overflow-x-auto rounded-lg border border-border bg-card text-card-foreground"
const tableClass = "w-full border-collapse text-start text-sm"
const headClass = "border-b border-border bg-background text-muted-foreground"
const headerClass = "px-3.5 py-1.25 text-start align-top text-xs font-semibold"
const headerTextClass = "inline-block leading-5.5"
const sortClass = cn("inline-flex max-w-full min-h-5.5 cursor-pointer items-center gap-1 rounded-sm hover:text-foreground", focusVisibleClass)
const sortLabelClass = "truncate"
const sortIconClass = "size-3 shrink-0"
const filterClass = "mt-1"
const cellClass = "px-3.5 py-1.75 align-middle"
const emptyClass = "p-4 text-center text-muted-foreground"
const headerScope = "col"
const buttonType = "button"

// A single native link covers the row. A custom cell's controls sit above the link and keep their own pointer events.
const linkClass = cn("absolute inset-0 z-0", focusVisibleClass)
const customCellClass = "relative z-10 pointer-events-none [&_:is(a[href],button,input,label,select,textarea,summary,details,audio[controls],video[controls],iframe,[tabindex],[contenteditable]:not([contenteditable=false]),[role=button],[role=link])]:pointer-events-auto"

function ColumnHeader<Row>({ column, direction, changeSort, filterValue, changeFilter }: {
  column: TableColumn<Row>
  direction?: TableSort['direction']
  changeSort: () => void
  filterValue?: string
  changeFilter: (value: string) => void
}) {
  const Icon = direction === "ascending" ? ArrowUp : direction === "descending" ? ArrowDown : ArrowUpDown
  const filter = column.filter
  const options = filter?.options.map(option => ({ value: filterKey(option.value), label: option.label })) ?? []
  return (
    <th scope={headerScope} aria-sort={direction} className={cn(headerClass, column.sortable && "max-w-0")}>
      {column.sortable ? (
        <button type={buttonType} onClick={changeSort} className={sortClass}>
          <span className={sortLabelClass}>{column.header}</span><Icon aria-hidden className={sortIconClass} />
        </button>
      ) : <span className={headerTextClass}>{column.header}</span>}
      {filter && (
        <div className={filterClass}>
          <Select
            aria-label={filter.label}
            options={[{ value: "", label: filter.allLabel }, ...options]}
            value={filterValue && options.some(option => option.value === filterValue) ? filterValue : ""}
            onValueChange={changeFilter}
          />
        </div>
      )}
    </th>
  )
}

export function Table<Row>({ rows, columns, rowKey, rowLink, search, emptyMessage, className, ...name }: TableProps<Row>) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<ReadonlyMap<string, string>>(() => new Map())
  const [sort, setSort] = useState<TableSort | null>(null)
  const visible = visibleRows(rows, columns, search ? query : "", filters, sort)

  function changeSort(id: string) {
    setSort(current => {
      if (current?.id !== id) return { id, direction: "ascending" }
      return current.direction === "ascending" ? { id, direction: "descending" } : null
    })
  }

  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      {search && (
        <SearchBox className={searchClass} aria-label={search.label} placeholder={search.placeholder}
          value={query} onChange={event => setQuery(event.target.value)} />
      )}
      <div className={surfaceClass}>
        <table {...name} className={tableClass}>
          <thead className={headClass}>
            <tr>
              {columns.map(column => (
                <ColumnHeader
                  key={column.id}
                  column={column}
                  direction={column.sortable && sort?.id === column.id ? sort.direction : undefined}
                  changeSort={() => changeSort(column.id)}
                  filterValue={filters.get(column.id)}
                  changeFilter={key => setFilters(current => new Map(current).set(column.id, key))}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map(row => {
              const link = rowLink?.(row)
              return (
                <tr key={rowKey(row)} className={cn("border-b border-border last:border-0", link && "relative isolate hover:bg-accent")}>
                  {columns.map((column, index) => (
                    <td key={column.id} className={cellClass}>
                      {link && index === 0 && <a href={link.href} aria-label={link.label} className={linkClass} />}
                      {column.cell ? <div className={link ? customCellClass : undefined}>{column.cell(row)}</div> : column.value?.(row)}
                    </td>
                  ))}
                </tr>
              )
            })}
            {visible.length === 0 && <tr><td colSpan={columns.length} className={emptyClass}>{emptyMessage}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
