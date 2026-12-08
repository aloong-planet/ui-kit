import { cn } from "cn"
import { Funnel, Triangle } from "lucide-react"
import { useLayoutEffect, useRef, useState, type Key, type ReactNode } from "react"
import { focusVisibleClass } from "../../lib/focus"
import type { AccessibleNameProps } from "../../lib/props"
import { columnLayout, filterKey, visibleRows, type TableColumn, type TableColumnDefinition, type TableSort } from "../../lib/table-rows"
import { SearchBox } from "./search-box"
import { SelectControl } from "./select"

export type { TableCellAction, TableColumn, TableColumnGroup, TableColumnDefinition } from "../../lib/table-rows"

export type TableProps<Row> = AccessibleNameProps & {
  rows: readonly Row[]
  columns: readonly TableColumnDefinition<Row>[]
  density?: 'compact' | 'middle' | 'spacious'
  bordered?: boolean
  scroll?: { x?: number; y?: number }
  fixedColumns?: 'first' | 'last' | 'both'
  summary?: (rows: readonly Row[]) => Readonly<Record<string, ReactNode>>
  rowKey: (row: Row) => Key
  rowLink?: (row: Row) => { href: string; label: string } | null | undefined
  search?: { label: string; placeholder: string }
  emptyMessage: string
  className?: string
}

const searchClass = "max-w-xs"
const surfaceClass = "w-full overflow-x-auto rounded-lg border border-border bg-card text-card-foreground"
const tableClass = "w-full border-collapse text-start text-sm"
const headClass = "border-b border-border bg-muted text-foreground"
const padding = { compact: 'p-2', middle: 'px-2 py-3', spacious: 'p-4' }
const headerClass = "text-start align-middle font-semibold bg-muted"
const shortDivider = "after:pointer-events-none after:absolute after:inset-e-0 after:top-1/2 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border-strong"
const headerContentClass = "flex min-h-5.5 items-center gap-1"
const headerTextClass = "min-w-0 flex-1 truncate"
const groupLabelClass = "block truncate"
const sortClass = cn("flex min-h-5.5 min-w-0 flex-1 cursor-pointer items-center justify-between gap-1 rounded-sm text-start hover:text-primary-strong", focusVisibleClass)
const sortLabelClass = "truncate"
const caretsClass = "flex shrink-0 flex-col text-muted-foreground"
const caretClass = "size-2 fill-current"
const filterIconClass = "size-3.5"
const filterClass = cn("inline-grid size-5.5 shrink-0 cursor-pointer place-items-center rounded-sm hover:bg-accent data-popup-open:bg-accent", focusVisibleClass)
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
          <span aria-hidden className={caretsClass}>
            <Triangle className={cn(caretClass, direction === "ascending" && "text-primary")} />
            <Triangle className={cn(caretClass, "rotate-180", direction === "descending" && "text-primary")} />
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
  bordered, scroll, fixedColumns, summary, className, ...name }: TableProps<Row>) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<ReadonlyMap<string, string>>(() => new Map())
  const [sort, setSort] = useState<TableSort | null>(null)
  const { leaves, tiers } = columnLayout(columns)
  const visible = visibleRows(rows, leaves, search ? query : "", filters, sort)
  const totals = summary?.(visible)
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
  const gridRule = 'border-e border-border'
  function pinned(index: number) {
    if (index === 0 && (fixedColumns === 'first' || fixedColumns === 'both')) return edgesFit ? 'sticky start-0 z-20' : 'relative'
    if (index === leaves.length - 1 && (fixedColumns === 'last' || fixedColumns === 'both')) {
      return cn(edgesFit ? 'sticky end-0 z-20' : 'relative', edgesFit && bordered && index > 0 &&
        'before:pointer-events-none before:absolute before:inset-y-0 before:-start-px before:w-px before:bg-border')
    }
  }

  const hasCellActions = leaves.some(column => column.cellAction)
  const bodyCellClasses = leaves.map((_, index) => {
    const edge = pinned(index)
    return cn(cellPadding, 'align-middle', separate && 'group-not-last:border-b border-border',
      bordered && index < leaves.length - 1 && gridRule,
      edge || ((fixedColumns || hasCellActions) && 'relative'), edge && 'bg-inherit')
  })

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
                    (separate || group) && 'border-b border-border', group && 'text-center',
                    !group && column.sortable && 'max-w-0 min-w-18', !group && column.sortable && column.filter && 'min-w-24',
                    direction && 'bg-accent')}>
                  {group ? <span className={groupLabelClass}>{column.header}</span> : <ColumnHeader column={column}
                    direction={direction} changeSort={() => changeSort(column.id)} filterValue={filters.get(column.id)}
                    changeFilter={key => setFilters(current => new Map(current).set(column.id, key))} />}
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
                <tr key={rowKey(row)} className={cn('group bg-card', !separate && 'border-b border-border last:border-0', link && rowLinkIndex >= 0 && 'relative isolate hover:bg-accent')}>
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
            {leaves.map((column, index) => <td key={column.id} className={cn(cellPadding, 'border-t border-border bg-muted align-middle font-medium',
              pinned(index), bordered && index < leaves.length - 1 && gridRule)}>
              {Object.hasOwn(totals, column.id) ? totals[column.id] : null}
            </td>)}
          </tr></tfoot>}
        </table>
      </div>
    </div>
  )
}
