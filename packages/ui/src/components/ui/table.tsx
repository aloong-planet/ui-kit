import { cn } from "cn"
import { Funnel, Triangle } from "lucide-react"
import { useLayoutEffect, useRef, useState, type Key, type ReactNode } from "react"
import { focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"
import { pageCount, pageWithin } from "../../lib/pagination"
import type { AccessibleNameProps } from "../../lib/props"
import { columnLayout, filterKey, visibleRows, type TableColumn, type TableColumnDefinition, type TableSort } from "../../lib/table-rows"
import { Pagination, type PaginationPageSizes, type PaginationTexts } from "./pagination"
import { SearchBox } from "./search-box"
import { SelectControl } from "./select"

export type { TableCellAction, TableColumn, TableColumnGroup, TableColumnDefinition } from "../../lib/table-rows"

// table::REQ-009, table::REQ-010: the pagination control's texts and page-size options; the table supplies its page,
// page size, total and change callbacks
export type TablePaging = PaginationTexts & { pageSizes?: Omit<PaginationPageSizes, 'onChange'> }

// table::REQ-010: the state the caller holds and the table reports, whole, on each change
export type TableQuery = {
  search: string
  filters: Readonly<Record<string, string | number>>
  sort: { column: string; direction: TableSort['direction'] } | null
  page: number
  pageSize: number
}
export type TableRemote = { state: TableQuery; total: number; onChange: (state: TableQuery) => void }
// The same state as the table holds it, whose page size is the caller's starting one until one is chosen
type HeldQuery = Omit<TableQuery, 'pageSize'> & { pageSize?: number }

type BaseProps<Row> = AccessibleNameProps & {
  rows: readonly Row[]
  columns: readonly TableColumnDefinition<Row>[]
  density?: 'compact' | 'middle' | 'spacious'
  bordered?: boolean
  scroll?: { x?: number; y?: number }
  fixedColumns?: 'first' | 'last' | 'both'
  // table::REQ-007; under table::REQ-009 the second argument is every matching record
  summary?: (rows: readonly Row[], matching?: readonly Row[]) => Readonly<Record<string, ReactNode>>
  rowKey: (row: Row) => Key
  rowLink?: (row: Row) => { href: string; label: string } | null | undefined
  search?: { label: string; placeholder: string }
  emptyMessage: string
  className?: string
}

// Paging over the supplied records starts at the caller's page size (table::REQ-009); records the caller loads one page
// at a time come with the paging texts and `remote` (table::REQ-010)
export type TableProps<Row> = BaseProps<Row> & (
  | { pagination?: TablePaging & { pageSize: number }; remote?: never }
  | { pagination: TablePaging; remote: TableRemote }
)

const searchClass = "max-w-xs"
const surfaceClass = "w-full overflow-x-auto rounded-2xl bg-card text-card-foreground shadow-card on-card"
const tableClass = "w-full border-collapse text-start text-sm tabular-nums"
const headClass = "border-b border-line bg-table-head text-muted-foreground"
const padding = { compact: 'p-2', middle: 'px-2 py-3', spacious: 'p-4' }
const headerClass = "text-start align-middle font-medium bg-table-head"
const shortDivider = "after:pointer-events-none after:absolute after:inset-e-0 after:top-1/2 after:h-[1.2em] after:w-px after:-translate-y-1/2 after:bg-table-divider"
const headerContentClass = "relative flex min-h-5.5 items-center gap-1"
const headerTextClass = "min-w-0 truncate"
const groupLabelClass = "block truncate"
// The button takes the pointer over the whole content of its header cell, but for the filter beside it
const sortClass = cn("group/sort flex min-h-5.5 min-w-0 cursor-pointer items-center gap-1 rounded-xs text-start after:absolute after:inset-0 hover:text-primary-strong", focusVisibleClass)
const sortLabelClass = "truncate"
const caretsClass = "flex shrink-0 flex-col text-faint-foreground opacity-55 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100 data-sorted:opacity-100"
const caretClass = "size-1.75 fill-current stroke-none"
const filterIconClass = "size-3.5"
const filterClass = cn("relative inline-grid size-5.5 shrink-0 cursor-pointer place-items-center rounded-xs hover:bg-ghost-hover data-popup-open:bg-ghost-hover", focusVisibleClass)
const emptyClass = "text-center align-middle text-muted-foreground"
const groupScope = 'colgroup'
const headerScope = "col"
const buttonType = "button"

// Use native pointer targets for padding too. Custom controls remain above the target.
// A row link needs separate surfaces when a column is sticky or has its own action.
const linkClass = cn("absolute inset-0 z-0", focusVisibleClass)
const actionTargetClass = cn(linkClass, 'cursor-pointer')
const actionTextClass = 'pointer-events-none text-primary-strong underline underline-offset-2'
const customCellClass = "relative z-10 pointer-events-none [&_:is(a[href],button,input,label,select,textarea,summary,details,audio[controls],video[controls],iframe,[tabindex],[contenteditable]:not([contenteditable=false]),[role=button],[role=link],[data-table-widget])]:pointer-events-auto"

// CSS selectors cannot reach a web component's shadow controls (including closed roots).
// Let the host own its hit area, also when a custom cell mounts the widget later.
function trackCellWidgets(body: HTMLTableSectionElement | null) {
  if (!body) return
  function mark(element: Element) {
    if (element instanceof HTMLElement && (element.localName.includes('-') || element.hasAttribute('is') ||
      customElements.getName?.(element.constructor as CustomElementConstructor))) {
      element.setAttribute('data-table-widget', '')
    }
  }
  function scan(node: Node) {
    if (!(node instanceof Element)) return
    mark(node)
    node.querySelectorAll('*').forEach(mark)
  }
  scan(body)
  const observer = new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(scan)
  })
  observer.observe(body, { childList: true, subtree: true })
  return () => observer.disconnect()
}

function ColumnHeader<Row>({ column, direction, changeSort, filterValue, changeFilter }: {
  column: TableColumn<Row>
  direction?: TableSort['direction']
  changeSort: () => void
  filterValue?: string
  changeFilter: (value: string) => void
}) {
  const filter = column.filter
  const options = filter?.options.map(option => ({ value: filterKey(option.value), label: option.label })) ?? []
  const selected = options.find(option => option.value === filterValue)
  return (
    <div className={headerContentClass}>
      {column.sortable ? (
        <button type={buttonType} onClick={changeSort} className={sortClass}>
          <span className={sortLabelClass}>{column.header}</span>
          <span aria-hidden data-sorted={direction ? "" : undefined} className={caretsClass}>
            <Triangle className={cn(caretClass, direction === "ascending" && "text-primary-strong")} />
            <Triangle className={cn(caretClass, "rotate-180", direction === "descending" && "text-primary-strong")} />
          </span>
        </button>
      ) : <span className={headerTextClass}>{column.header}</span>}
      {filter && (
        <SelectControl
          aria-label={filter.label}
          options={[{ value: "", label: filter.allLabel }, ...options]}
          value={selected?.value ?? ""}
          onValueChange={changeFilter}
          trigger={{
            icon: <Funnel aria-hidden className={cn(filterIconClass, selected && "fill-current")} />,
            className: cn(filterClass, selected ? "text-primary" : "text-muted-foreground"),
            description: selected?.label ?? filter.allLabel,
          }}
        />
      )}
    </div>
  )
}

export function Table<Row>({ rows, columns, rowKey, rowLink, search, emptyMessage, density = 'compact',
  bordered, scroll, fixedColumns, summary, className, pagination, remote, ...name }: TableProps<Row>) {
  // The state the table holds when the caller holds none; its page size stays unset until one is chosen, so that the
  // caller's starting size applies whenever paging is on (table::REQ-009/AC-01)
  const [own, setOwn] = useState<HeldQuery>({ search: "", filters: {}, sort: null, page: 1 })
  // A page size chosen in the control arrives just before its page 1, and both go out in one change
  // (table::REQ-009/AC-02, table::REQ-010/AC-02)
  const chosenSize = useRef<number | undefined>(undefined)
  const { leaves, tiers } = columnLayout(columns)
  // Under table::REQ-010 the controls show the caller's state and report each change to it; otherwise the table holds
  // the state itself. Either way a change of search, filter, sort or page size shows page 1 (table::REQ-009/AC-02,
  // table::REQ-010/AC-04).
  const held: HeldQuery = remote ? remote.state : own
  const change = (next: Partial<TableQuery>) => remote
    ? remote.onChange({ ...remote.state, page: 1, ...next })
    : setOwn(current => ({ ...current, page: 1, ...next }))
  const filters: ReadonlyMap<string, string> =
    new Map(Object.entries(held.filters).map(([id, value]) => [id, filterKey(value)]))
  const sort: TableSort | null = held.sort && { id: held.sort.column, direction: held.sort.direction }
  function changeFilter(column: TableColumn<Row>, key: string) {
    const option = column.filter?.options.find(candidate => filterKey(candidate.value) === key)
    const others = Object.entries(held.filters).filter(([id]) => id !== column.id)
    change({ filters: Object.fromEntries(option ? [...others, [column.id, option.value]] : others) })
  }
  function changeSort(id: string) {
    const next = sort?.id !== id ? "ascending" : sort.direction === "ascending" ? "descending" : null
    change({ sort: next && { column: id, direction: next } })
  }
  // table::REQ-009/AC-01: a page of the matching records; table::REQ-010/AC-01: the supplied records as they are
  const matching = remote ? rows : visibleRows(rows, leaves, search ? held.search : "", filters, sort)
  const pageSize = held.pageSize ?? (pagination && 'pageSize' in pagination ? pagination.pageSize : Infinity)
  const total = remote ? remote.total : matching.length
  // A page past the last is shown as the last and reported as such by the control, which keeps the held page in step
  // (table::REQ-009/AC-03, and the table's boundary under table::REQ-010)
  const page = pageWithin(held.page, pageCount(total, pageSize))
  const paged = pagination && !remote
  const visible = paged ? matching.slice((page - 1) * pageSize, page * pageSize) : matching
  // table::REQ-009/AC-04, table::REQ-010/AC-05
  const totals = summary?.(visible, paged ? matching : undefined)
  const tableRef = useRef<HTMLTableElement>(null)
  const [edgesFit, setEdgesFit] = useState(true)
  const [headFits, setHeadFits] = useState(true)
  const heightLimit = scroll?.y
  useLayoutEffect(() => {
    const table = tableRef.current
    const area = table?.parentElement
    const head = table?.tHead
    if (!table || !area || !head || (!fixedColumns && heightLimit === undefined)) return
    const edges = [...head.querySelectorAll<HTMLElement>('[data-pinned]')]
    // Sticky offsets apply only while the scrollport can also show a line of ordinary content.
    const measure = () => {
      const line = parseFloat(getComputedStyle(table).lineHeight)
      const edgeWidth = edges.reduce((width, cell) => width + cell.getBoundingClientRect().width, 0)
      setEdgesFit(edgeWidth + line <= area.clientWidth)
      setHeadFits(head.getBoundingClientRect().height + line <= area.clientHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const element of [area, head, ...edges]) observer.observe(element)
    return () => observer.disconnect()
  }, [columns, fixedColumns, heightLimit])
  const cellPadding = padding[density]
  // With moving cells each border must paint with its own cell, including the header tiers.
  const separate = bordered || !!fixedColumns || scroll?.y !== undefined
  const gridRule = 'border-e border-line'
  // The outer columns stand 16px from the table's edges, whatever the density (table::REQ-004)
  function edgePadding(start: number, span: number) {
    return cn(start === 0 && 'ps-4', start + span === leaves.length && 'pe-4')
  }
  function pinned(index: number) {
    if (index === 0 && (fixedColumns === 'first' || fixedColumns === 'both')) return edgesFit ? 'sticky start-0 z-20' : 'relative'
    if (index === leaves.length - 1 && (fixedColumns === 'last' || fixedColumns === 'both')) {
      // Its edge is opaque, since it lies over the end line of the cell beside it: two clear lines would add up
      return cn(edgesFit ? 'sticky end-0 z-20' : 'relative', edgesFit && bordered && index > 0 &&
        'before:pointer-events-none before:absolute before:inset-y-0 before:-start-px before:w-px before:bg-border')
    }
  }

  const hasCellActions = leaves.some(column => column.cellAction)
  const bodyCellClasses = leaves.map((_, index) => {
    const edge = pinned(index)
    return cn(cellPadding, edgePadding(index, 1), 'align-middle', separate && 'group-not-last:border-b border-line',
      bordered && index < leaves.length - 1 && gridRule,
      edge || ((fixedColumns || hasCellActions) && 'relative'), edge && 'bg-inherit')
  })

  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      {search && (
        <SearchBox className={searchClass} aria-label={search.label} placeholder={search.placeholder}
          value={held.search} onChange={event => change({ search: event.target.value })} />
      )}
      <div className={cn(surfaceClass, 'isolate')} style={{ maxHeight: scroll?.y }}>
        <table ref={tableRef} {...name} className={cn(tableClass, separate && 'border-separate border-spacing-0')} style={{ minWidth: scroll?.x }}>
          <thead className={cn(headClass, heightLimit !== undefined && headFits && 'sticky top-0 z-30')}>
            {tiers.map((tier, depth) => <tr key={depth}>
              {tier.map(({ column, start, colSpan, rowSpan }) => {
                const group = 'children' in column
                const direction = !group && column.sortable && sort?.id === column.id ? sort.direction : undefined
                const hasNext = start + colSpan < leaves.length
                const edge = !group && pinned(start)
                return <th key={column.id} data-pinned={edge ? true : undefined} scope={group ? groupScope : headerScope} aria-sort={direction}
                  colSpan={colSpan} rowSpan={rowSpan} className={cn(headerClass, cellPadding,
                    edge || 'relative', hasNext && (bordered ? gridRule : shortDivider),
                    (separate || group) && 'border-b border-line', group && 'text-center',
                    !group && column.sortable && 'max-w-0 min-w-18', !group && column.sortable && column.filter && 'min-w-24',
                    edgePadding(start, colSpan), direction && 'bg-sorted text-foreground')}>
                  {group ? <span className={groupLabelClass}>{column.header}</span> : <ColumnHeader column={column}
                    direction={direction} changeSort={() => changeSort(column.id)} filterValue={filters.get(column.id)}
                    changeFilter={key => changeFilter(column, key)} />}
                </th>
              })}
            </tr>)}
          </thead>
          <tbody ref={leaves.some(column => column.cell && (rowLink || column.cellAction)) ? trackCellWidgets : undefined}>
            {visible.map(row => {
              const link = rowLink?.(row)
              const actions = hasCellActions ? leaves.map(column => column.cellAction?.(row)) : undefined
              const rowLinkIndex = link && actions ? actions.findIndex(action => !action) : 0
              return (
                <tr key={rowKey(row)} className={cn('group hover:bg-row-hover', stateTransitionClass, separate && 'bg-card', !separate && 'border-b border-line last:border-0', link && rowLinkIndex >= 0 && 'relative isolate')}>
                  {leaves.map((column, index) => {
                    const action = actions?.[index]
                    const secondary = index !== rowLinkIndex
                    return <td key={column.id} className={action ? cn(bodyCellClasses[index], 'hover:bg-accent') : bodyCellClasses[index]}>
                      {action ? (action.href !== undefined
                        ? <a href={action.href} aria-label={action.label} className={actionTargetClass} />
                        : <button type={buttonType} onClick={action.onClick} aria-label={action.label} className={actionTargetClass} />
                      ) : link && (!secondary || fixedColumns || hasCellActions) && (
                        <a href={link.href} aria-label={link.label} aria-hidden={secondary || undefined}
                          tabIndex={secondary ? -1 : undefined} className={linkClass} />
                      )}
                      {column.cell ? <div className={link || action ? customCellClass : undefined}>{column.cell(row)}</div>
                        : action ? <span className={actionTextClass}>{column.value?.(row)}</span> : column.value?.(row)}
                    </td>
                  })}
                </tr>
              )
            })}
            {visible.length === 0 && <tr><td colSpan={leaves.length} className={cn(emptyClass, cellPadding)}>{emptyMessage}</td></tr>}
          </tbody>
          {totals && <tfoot><tr>
            {leaves.map((column, index) => <td key={column.id} className={cn(cellPadding, edgePadding(index, 1), 'border-t border-line bg-table-head align-middle font-medium',
              pinned(index), bordered && index < leaves.length - 1 && gridRule)}>
              {Object.hasOwn(totals, column.id) ? totals[column.id] : null}
            </td>)}
          </tr></tfoot>}
        </table>
      </div>
      {pagination && (
        <Pagination {...pagination} page={held.page} pageSize={pageSize} total={total}
          pageSizes={pagination.pageSizes && { ...pagination.pageSizes, onChange: size => { chosenSize.current = size } }}
          onPageChange={next => {
            const size = chosenSize.current
            chosenSize.current = undefined
            change(size === undefined ? { page: next } : { page: next, pageSize: size })
          }} />
      )}
    </div>
  )
}
