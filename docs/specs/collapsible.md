# Collapsible

> Related: [components](components.md)

## Problem Statement

A reader needs to see a summary without having to read all its details. Opening one detail should not lose their place or close another detail they are comparing it with.

## Solution

`Collapsible` puts a named button above the content it reveals. The app can let each instance hold its state or set the state itself.

> Pending: the package root does not yet export `Collapsible`.

## Functional Requirements

### collapsible::REQ-001 Disclosure

- collapsible::REQ-001/AC-01: `@aloong-planet/ui` exports `Collapsible` and `CollapsibleProps`. `label: string` (the visible button name) and `children: ReactNode` (the detail) are required. `className?: string` styles the outer container.
- collapsible::REQ-001/AC-02: With neither state prop the detail starts closed. `defaultOpen?: boolean` sets its initial state only. Activating one uncontrolled instance changes its state, not that of its neighbours.
- collapsible::REQ-001/AC-03: With `open: boolean`, only the app changes what is open. Changing the prop updates the disclosure without calling the change callback. Passing both `open` and `defaultOpen` fails the type check.
- collapsible::REQ-001/AC-04: A pointer click, Enter or Space on the enabled button requests the opposite state exactly once via `onOpenChange?: (open: boolean) => void`. The button exposes the displayed state as `aria-expanded`; when open it identifies its own panel with `aria-controls`. Keyboard activation keeps focus on the button.
- collapsible::REQ-001/AC-05: Closing removes the panel's subtree, so its controls leave the tab order and its content leaves the accessibility tree. If focus was inside when the app closes an enabled disclosure, it returns to the trigger; otherwise an external close does not move focus.
- collapsible::REQ-001/AC-06: Replacing content in the same open instance, including replacing loading text with the result, leaves it open without requesting another change.
- collapsible::REQ-001/AC-07: `disabled?: boolean` disables the trigger without changing the panel state. An attempted activation reports nothing.
- collapsible::REQ-001/AC-08: The trigger is a left-aligned `text-sm` button at least 28px high, with a decorative 14px chevron pointing right when closed and down when open. Its label wraps instead of truncating. The panel follows below in normal flow; long text, including an unbroken word, wraps in the available width.

## Failure modes and boundaries

- An app ignores a request to open: collapsible::REQ-001/AC-03. An app that needs to preserve a draft between openings keeps it outside the conditional subtree (collapsible::REQ-001/AC-05).

## Implementation Decisions

One component owns the trigger/panel relationship rather than asking callers to wire parts. Opening may prompt the app to fetch details, but the disclosure neither fetches nor caches data. The shared requirements and Mira `collapsible` counterpart are specified in [components](components.md).
