import { cn } from "cn"
import type { ComponentProps } from "react"
import { focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"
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

const headingClass = "px-2 pb-1 text-xs font-medium text-muted-foreground"
const listClass = "flex flex-col gap-px"
const linkClass = cn(
  "block min-w-0 truncate rounded-xl border border-transparent px-1.75 py-1.5 text-sm text-foreground outline-none",
  stateTransitionClass,
  focusVisibleClass,
)

function Sidebar({ groups, currentHref, className, ...props }: SidebarProps) {
  return (
    <nav {...props} className={cn("flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto pane-side p-2 text-foreground", className)}>
      {groups.map((group) => (
        <div key={group.id}>
          {group.label && <div className={headingClass}>{group.label}</div>}
          <ul aria-label={group.label} className={listClass}>
            {group.items.map(({ href, label }) => {
              const current = href === currentHref
              return (
                <li key={href}>
                  <a href={href} aria-current={current ? "page" : undefined} className={cn(linkClass, current
                    ? "border-sidebar-current-border bg-sidebar-current font-medium text-sidebar-current-foreground shadow-sidebar-current"
                    : "hover:bg-ghost-hover")}>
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
