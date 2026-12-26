# Pagination

> Related: [components](components.md), [table](table.md)

## Problem Statement

A list too long to show at once makes readers scroll past everything before what they want, and makes the app
render or load every item. Readers need to move through such a list one page at a time and see where they are in it.

## Solution

A pagination control moves between the pages of a list whose total the app knows. It shows which page is current,
steps to the previous or next page, jumps to a numbered page, and optionally states the range shown and lets the
reader choose how many items a page holds.

## Functional Requirements

### pagination::REQ-001 Move between pages

The page count is the total divided by the page size, rounded up, and at least 1. Pages are numbered from 1.

- pagination::REQ-001/AC-01: The previous button reports the page before the current one, the next button the page
  after it, and a page button its own page. Pressing the current page's button reports nothing.
- pagination::REQ-001/AC-02: On the first page the previous button is unavailable, and on the last page the next
  button is; each keeps its place and stays reachable with Tab, otherwise following components::REQ-001/AC-02
  ([components](components.md)).
- pagination::REQ-001/AC-03: With seven pages or fewer every page has its button. With more, seven items show on
  every page, in order: the first page; page 2 or an ellipsis; three consecutive pages; the page before the last or an
  ellipsis; the last page. The three consecutive pages are the current page and the pages immediately before and after
  it, moved inward as little as needed to start no earlier than page 3 and end no later than two pages before the last.
  The second item is page 2 when the three start at page 3, and the sixth is the page before the last when the three
  end two pages before the last; otherwise each is an ellipsis standing for the pages left out.
- pagination::REQ-001/AC-04: With a single page the previous button, the page buttons and the next button are not
  shown. The range text (pagination::REQ-002) and the page-size select (pagination::REQ-003) still show when given.
- pagination::REQ-001/AC-05: The previous button, the page buttons and the next button sit in a navigation landmark
  named by the caller. The current page's button is marked as the current page (`aria-current="page"`). Each page
  button's accessible name is the caller's text for its number. The ellipsis is hidden from assistive technology.

### pagination::REQ-002 Range shown (direct acceptance)

When the caller supplies the range wording, the control shows the caller's text for three numbers: the position of
the first and of the last item on the current page, counted from 1 across the whole list, and the total. With a
total of 0 the first and the last position are both 0.

### pagination::REQ-003 Page size

- pagination::REQ-003/AC-01: When the caller supplies page-size options, a select named by the caller shows the
  current page size among them, each option labelled with the caller's text for its size (components::REQ-004).
- pagination::REQ-003/AC-02: Choosing a page size reports that size and page 1.
- pagination::REQ-003/AC-03: Without page-size options there is no select.

### pagination::REQ-004 Layout (direct acceptance)

The control is one line: the range text at its leading edge; the page-size select and then the previous button, the
page buttons and the next button at its trailing edge. When the line is too narrow the trailing group wraps below
the range text. The previous and next buttons are `ghost` buttons of the `icon` size (components::REQ-002) with a
chevron pointing back and forward. Page buttons are `ghost` buttons 28px tall and at least 28px wide in `text-sm`.
The current page's button is drawn like a chosen choice ([selection-look::REQ-001/AC-03, selection-look::REQ-002/AC-03
and selection-look::REQ-003/AC-01](selection-look.md)), its number in medium weight. The ellipsis and
the range text are in `--muted-foreground`.

## Failure modes and boundaries

- A current page past the page count — the total shrank, or the caller passed such a page — reports the last page
  once, and the control shows the last page as current. A current page below 1 reports page 1 in the same way.
- A total of 0 has one page and follows pagination::REQ-001/AC-04 and pagination::REQ-002.
- A current page size none of the page-size options holds leaves no option selected (components::REQ-016,
  [components](components.md)); the page count still uses it.

## Implementation Decisions

- Starts from shadcn/ui's `pagination` on the Base UI base (components::CON-003); Base UI has no pagination
  component of its own.
- The page controls are buttons that report a page to the caller, not links; the caller owns where the page is kept.
- Every text is the caller's (components::CON-001). The contract:

| Prop | Type | Meaning |
|---|---|---|
| `page` | number | The current page, from 1 |
| `pageSize` | number | Items per page |
| `total` | number | Items in the whole list |
| `onPageChange` | `(page: number) => void` | Receives the page to show |
| `aria-label` or `aria-labelledby` | string | The navigation landmark's name |
| `previousLabel`, `nextLabel` | string | Accessible names of the previous and next buttons |
| `pageLabel` | `(page: number) => string` | Accessible name of a page button |
| `rangeLabel` (optional) | `(range: { from: number; to: number; total: number }) => string` | The range text of pagination::REQ-002 |
| `pageSizes` (optional) | `{ label: string; options: readonly number[]; optionLabel: (size: number) => string; onChange: (size: number) => void }` | The page-size select of pagination::REQ-003; choosing a size calls `onChange` with it and `onPageChange` with 1 |

## Out of Scope

- **A list whose total is unknown** (cursor paging, "load more", infinite scroll): the control needs the total to
  number its pages, and loading more as the reader nears the bottom is hard to use from the keyboard.
- **Pages as links with their own URLs**: a caller that keeps the page in its URL updates the URL from
  `onPageChange`; links would need a URL for every page even where the page lives only in a table's state.
- **First-page and last-page buttons, and a field to type a page number**: the first and last page are always among
  the page buttons.
