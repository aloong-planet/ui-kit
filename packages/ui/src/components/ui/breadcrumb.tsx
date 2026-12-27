import { cn } from "cn"
import { ChevronRight } from "lucide-react"
import type { ComponentProps } from "react"
import { focusVisibleClass } from "../../lib/focus"
import type { AccessibleNameProps } from "../../lib/props"

export type BreadcrumbProps = Omit<ComponentProps<"nav">, "children" | "aria-label" | "aria-labelledby"> & AccessibleNameProps & {
  ancestors: readonly { label: string; href: string }[]
  current: string
}

const listClass = "flex flex-wrap items-center gap-1.5 text-xs leading-relaxed text-muted-foreground"
const currentClass = "min-w-0 max-w-full wrap-anywhere text-foreground"
const currentPage = "page"
const separatorClass = "size-3 shrink-0 text-faint-foreground"
const itemClass = "inline-flex min-w-0 max-w-full items-center gap-1.5"
const linkClass = cn("min-w-0 rounded-xs wrap-anywhere outline-none hover:text-foreground", focusVisibleClass)

function Breadcrumb({ ancestors, current, className, ...props }: BreadcrumbProps) {
  return (
    <nav {...props} className={cn("min-w-0", className)}>
      <ol className={listClass}>
        {ancestors.map(({ href, label }) => (
          <li key={href} className={itemClass}>
            <a href={href} className={linkClass}>{label}</a>
            <ChevronRight aria-hidden className={separatorClass} />
          </li>
        ))}
        <li aria-current={currentPage} className={currentClass}>{current}</li>
      </ol>
    </nav>
  )
}

export { Breadcrumb }
