import { cn } from "cn"
import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react"
import { useEffect, useEffectEvent, useRef } from "react"
import { pageCount, pageItems, pageRange, pageWithin } from "../../lib/pagination"
import type { AccessibleNameProps } from "../../lib/props"
import { Button } from "./button"
import { Select } from "./select"

// pagination::REQ-001 to pagination::REQ-004, components::CON-003 (shadcn/ui's `pagination`, its parts folded into one
// component whose props carry every text, components::CON-001)

export type PaginationPageSizes = {
  label: string
  options: readonly number[]
  optionLabel: (size: number) => string
  onChange: (size: number) => void
}

/** The texts of the control, which the table's paging takes as well (components::CON-001) */
export type PaginationTexts = AccessibleNameProps & {
  previousLabel: string
  nextLabel: string
  pageLabel: (page: number) => string
  rangeLabel?: (range: { from: number; to: number; total: number }) => string
}

export type PaginationProps = PaginationTexts & {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  pageSizes?: PaginationPageSizes
  className?: string
}

// pagination::REQ-004: one line, the range at the leading edge, the select and the page controls at the trailing edge,
// which wrap below the range when the line is too narrow
const lineClass = "flex flex-wrap items-center gap-x-4 gap-y-2"
const rangeClass = "text-sm text-muted-foreground tabular-nums"
const trailingClass = "ms-auto flex flex-wrap items-center gap-2"
// A gap between page buttons keeps a chosen page and a neighbour under the pointer apart
const listClass = "flex items-center gap-1"
// Previous and next stay focusable when unavailable (pagination::REQ-001/AC-02), so Base UI marks them with
// `data-disabled` and not `:disabled`; they take the muted look of components::REQ-001/AC-02 from it.
const stepClass = "data-disabled:pointer-events-none data-disabled:opacity-45"
const pageClass = "min-w-7 px-1.5 tabular-nums"
// The current page is drawn as a chosen choice, under the pointer as well (selection-look::REQ-001/AC-03,
// selection-look::REQ-002/AC-03, selection-look::REQ-003/AC-01)
const currentClass =
  "border-chosen-border bg-chosen font-medium text-primary-strong shadow-chosen hover:bg-chosen hover:text-primary-strong"
const gapClass = "inline-grid size-7 place-items-center text-muted-foreground"
const gapIconClass = "size-4"
const currentPage = "page"
const ghost = "ghost"
const stepSize = "icon"

function Pagination({ page, pageSize, total, onPageChange, previousLabel, nextLabel, pageLabel, rangeLabel, pageSizes,
  className, ...name }: PaginationProps) {
  const count = pageCount(total, pageSize)
  const current = pageWithin(page, count)
  // pagination Failure modes and boundaries: a page outside the list is reported once as the nearest page. A render
  // with the same page and nearest page reports no more, nor does Strict Mode running the effect a second time.
  const report = useEffectEvent((nearest: number) => onPageChange(nearest))
  const reported = useRef<string | undefined>(undefined)
  const outside = current !== page ? `${page}:${current}` : undefined
  useEffect(() => {
    if (outside === reported.current) return
    reported.current = outside
    if (outside !== undefined) report(current)
  }, [outside, current])
  const items = pageItems(current, count)
  function go(target: number) {
    if (target !== current) onPageChange(target)
  }
  return (
    <div className={cn(lineClass, className)}>
      {rangeLabel && <p className={rangeClass}>{rangeLabel(pageRange(current, pageSize, total))}</p>}
      <div className={trailingClass}>
        {pageSizes && (
          <Select aria-label={pageSizes.label} value={String(pageSize)}
            options={pageSizes.options.map(size => ({ value: String(size), label: pageSizes.optionLabel(size) }))}
            onValueChange={size => {
              pageSizes.onChange(Number(size))
              onPageChange(1)
            }} />
        )}
        {count > 1 && (
          <nav {...name}>
            <ul className={listClass}>
              <li>
                <Button variant={ghost} size={stepSize} aria-label={previousLabel} className={stepClass}
                  disabled={current === 1} focusableWhenDisabled onClick={() => go(current - 1)}>
                  <ChevronLeft />
                </Button>
              </li>
              {items.map((item, index) => item === 'gap' ? (
                // A gap is keyed by the page before it, negated so that it never meets a page's own key
                <li key={-Number(items[index - 1])} aria-hidden className={gapClass}><Ellipsis className={gapIconClass} /></li>
              ) : (
                <li key={item}>
                  <Button variant={ghost} aria-label={pageLabel(item)}
                    aria-current={item === current ? currentPage : undefined}
                    className={cn(pageClass, item === current && currentClass)} onClick={() => go(item)}>
                    {item}
                  </Button>
                </li>
              ))}
              <li>
                <Button variant={ghost} size={stepSize} aria-label={nextLabel} className={stepClass}
                  disabled={current === count} focusableWhenDisabled onClick={() => go(current + 1)}>
                  <ChevronRight />
                </Button>
              </li>
            </ul>
          </nav>
        )}
      </div>
    </div>
  )
}

export { Pagination }
