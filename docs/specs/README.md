# Specs

Each file here describes one feature of the kit as it is now: its behaviour, what it deliberately does not
do, the terms it uses and the decisions behind it, each decision with its reason and the alternative it
rejected (this repository keeps no glossary and no ADRs). A spec is rewritten in place when its feature
changes, and is deleted together with its row below when the feature is removed; its history is in git.

A spec cites no tickets, branches or working notes. A fact not yet true of the implementation is marked with
a `> Pending:` note whose condition can be checked against the implementation; once the condition no longer
holds, the note is removed or rewritten as ordinary text. Requirements and acceptance criteria are
identified as `<spec>::<ID>`, for example `theming::REQ-002/AC-01`, and a reference to another spec links to
that spec's file.

| Spec | In one line |
|---|---|
| [Package](package.md) | How apps consume the kit: the npm package, its entry points, React 19, and Tailwind CSS v4 in the consumer |
| [Theming](theming.md) | The three themes in light and dark, their tokens, how the theme, mode and look reach the document root, the type and radius scale, the scrollbars, and the contrast the kit's text keeps |
| [Selection look](selection-look.md) | How chosen items, items under the pointer, keyboard focus and the primary and danger buttons are drawn in the two looks, <!-- members: Look -->lifted and glass |
| [Components](components.md) | Shared component rules, controls and sizes, overlays and Storybook |
| [Table](table.md) | Search, filter, sort and page records, follow row or cell links, and open details from a cell button |
| [Sidebar](sidebar.md) | Navigate application sections through grouped links |
| [Breadcrumb](breadcrumb.md) | Follow a page's hierarchy back to its ancestors |
| [Pagination](pagination.md) | Move through a long list one page at a time and see the range shown |
| [Charts](charts.md) | Bars split into stacked segments, with axes, a tooltip and a legend, for reading amounts over time or across categories |
| [Collapsible](collapsible.md) | A labelled button that opens and closes its own details |
| [Toggle](toggle.md) | A standalone button with a stable name and a pressed state |
| [In-page alert](inline-alert.md) | Persistent messages in the page that can be announced without interrupting reading |
| [Text field](text-field.md) | A labelled single-line field that shows the app's error message under it |
| [Date picker](date-picker.md) | A button that opens a month of days, to page or jump to any year and month and choose a day |
