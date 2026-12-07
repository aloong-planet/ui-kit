import { cn } from "cn"
import type { ComponentProps } from "react"
import { focusVisibleClass } from "../../lib/focus"
import type { AccessibleNameProps } from "../../lib/props"

type SidebarGroup = {
  id: string
  label?: string
  items: readonly { href: string; label: string }[]
}

export type SidebarProps = Omit<ComponentProps<"nav">, "children" | "aria-label" | "aria-labelledby"> & AccessibleNameProps & {
  groups: readonly SidebarGroup[]
  currentHref?: string
}

const headingClass = "px-2 pb-1 text-xs font-semibold text-muted-foreground"
const listClass = "flex flex-col gap-px"
const linkClass = cn(
  "block min-w-0 truncate rounded-md px-2 py-1.75 text-sm outline-none",
  focusVisibleClass,
)

function Sidebar({ groups, currentHref, className, ...props }: SidebarProps) {
  return (
    <nav {...props} className={cn("flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto border-e border-border bg-card px-2 py-0.5 text-card-foreground", className)}>
      {groups.map((group) => (
        <div key={group.id}>
          {group.label && <div className={headingClass}>{group.label}</div>}
          <ul aria-label={group.label} className={listClass}>
            {group.items.map(({ href, label }) => {
              const current = href === currentHref
              return (
                <li key={href}>
                  <a href={href} aria-current={current ? "page" : undefined} className={cn(linkClass, current
                    ? "bg-accent-strong"
                    : "hover:bg-accent")}>
                    {label}
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export { Sidebar }
