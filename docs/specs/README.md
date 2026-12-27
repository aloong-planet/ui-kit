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
| [Looks](selection-look.md) | What the page, its floating surfaces, fields, buttons and marks are made of, and how chosen items, items under the pointer and keyboard focus are drawn, in the two looks, <!-- members: Look -->glass and lifted |
| [Components](components.md) | Shared component rules, controls and sizes, overlays and Storybook |
| [Table](table.md) | Search, filter, sort and page records, follow row or cell links, and open details from a cell button |
| [Sidebar](sidebar.md) | Navigate application sections through grouped links |
| [Breadcrumb](breadcrumb.md) | Follow a page's hierarchy back to its ancestors |
| [Pagination](pagination.md) | Move through a long list one page at a time and see the range shown |
| [Charts](charts.md) | Bars split into stacked segments, with axes, a tooltip and a legend, for reading amounts over time or across categories |
| [Collapsible](collapsible.md) | A labelled button that opens and closes its own details |
| [Toggle](toggle.md) | A standalone button with a stable name and a pressed state |
| [In-page alert](inline-alert.md) | Persistent messages in the page that can be announced without interrupting reading |
| [Text field](text-field.md) | Labelled single-line and multi-line text fields that show the app's error message under them |
| [Checkbox](checkbox.md) | A labelled box to turn one option on or off, and a labelled group of boxes with an error message |
| [Radio group](radio-group.md) | A labelled list of answers to choose exactly one from, none chosen until the person answers |
| [Switch](switch.md) | A labelled on/off switch for a setting that takes effect at once |
| [Slider](slider.md) | Set a number or a range between bounds by dragging, with the value shown in the app's words |
| [Combobox](combobox.md) | Type to filter a long list and choose one item or several from it |
| [One-time code field](otp-field.md) | Type, paste or autofill a short verification code into a row of slots |
| [Native select](native-select.md) | The browser's own select in the kit's look, with a label and an error message, for touch and long lists |
| [Date picker](date-picker.md) | A button that opens a month of days, to page or jump to any year and month and choose a day |
