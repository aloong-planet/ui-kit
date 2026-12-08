# Table

> Related: [components](components.md)

## Problem Statement

Readers need to find a record among rows with similar names, compare values, and open the record they found.

## Solution

A table shows records under named columns. Readers can narrow the rows, order them by a column and open a record from a row or an individual cell.

## Functional Requirements

### table::REQ-001 Find records

- table::REQ-001/AC-01: Each filterable column has a named selector in its header. A selected value matches that column exactly. Returning the selector to its all-values choice clears that column alone.
- table::REQ-001/AC-02: When enabled, a search field matches a case-insensitive substring in any searchable column. The result must also match every active column filter. Clearing the search preserves the column filters.
- table::REQ-001/AC-03: An empty result shows the caller's empty message beneath the headers, with the active controls still available.
- table::REQ-001/AC-04: A funnel button at the trailing edge of a filterable header opens a single-choice list. The button's accessible description and hover title give the current choice. The list aligns its trailing edge with the button when space permits and stays within the viewport. A choice takes effect immediately. The funnel is outlined for the all-values choice and filled in the theme's primary colour when that column has an active filter. Opening the list leaves the sort order unchanged. For a change of choice, see table::REQ-002/AC-02.

### table::REQ-002 Sort records

- table::REQ-002/AC-01: Activating a sortable header orders its rows ascending, then descending, then in their supplied order. Activating another column starts ascending on that column. Equal values keep their supplied order.
- table::REQ-002/AC-02: The current sorted header announces its direction. Changing a filter preserves the sort. Numbers sort numerically and text sorts by text value. In a mixed column, ordered numbers come before text in ascending order and after text in descending order.

- table::REQ-002/AC-03: A sortable header places its title at the start and two visible, stacked carets at the trailing edge of its sort button, before the filter when present. The active direction takes the primary colour and the sorted header has an accent wash. A filter on the same column is a separate focusable control on that line.

### table::REQ-003 Open a record

- table::REQ-003/AC-01: When a row link is present, Tab reaches it once per row and Enter opens its destination. Clicking an ordinary cell or its padding opens the same destination. Browser link actions include opening in a new tab.
- table::REQ-003/AC-02: Controls in custom cell content keep their own clicks. A row without a destination has no row link.
- table::REQ-003/AC-03: A leaf column can give an individual record cell a named link or button. Clicking its noninteractive content or its padding activates the cell action. A plain value is underlined in the theme’s strong primary colour, and the cell takes the accent background on hover. Enter follows the link, which supports native browser link actions. Enter or Space invokes the button. The caller supplies the destination or opens its own detail view.
- table::REQ-003/AC-04: A cell action takes precedence over the row destination within that cell. A column can omit its action for a record. The row destination applies to the remaining cells. If every cell has its own action, there is no separate row link. Embedded Web Components receive pointer input within their host. Headers and summaries do not activate a record cell.

### table::REQ-004 Compact layout (direct acceptance)

In the default compact density, headers, body and summary cells have 8px padding on each side. Middle density uses 12px vertical and 8px horizontal padding. Spacious density uses 16px on each side. The header uses a muted ground. With default borders, a short centred vertical rule separates adjacent column labels. Column labels occupy one line and end in an ellipsis when the text exceeds the space available inside its header cell.

### table::REQ-005 Grid borders (direct acceptance)

With `bordered`, full cell rules trace the grid through headers, body and summary. The default has horizontal body rules. Density and borders can be selected independently.

### table::REQ-006 Group columns

- table::REQ-006/AC-01: A group header spans its descendant leaf columns. Groups can nest, and a leaf beside a deeper group spans the remaining header rows. Leaf order is the supplied order, including under uneven nesting.
- table::REQ-006/AC-02: Data, search, sorting and filters use leaf columns. A group has no sort or filter control. An empty group contributes no column.

### table::REQ-007 Summary (direct acceptance)

An optional summary below the records receives the visible rows in displayed order, including an empty array when no rows match. The caller supplies the label, aggregates and their formatting by column ID. Each result appears under its leaf column; unspecified cells stay blank.

### table::REQ-008 Fixed header and edge columns

`scroll.x` sets the minimum table width in pixels. `scroll.y` sets the maximum scroll area height in pixels. Each dimension is optional.

- table::REQ-008/AC-01: A vertical scroll limit keeps every header tier in view as rows scroll inside the table. Without the limit the table grows with its rows.
- table::REQ-008/AC-02: During horizontal scrolling the caller can pin the first leaf, last leaf or both. Their header, body and summary cells stay at the corresponding viewport edge. The remaining columns scroll normally. Horizontal and vertical scrolling can be used together.
- table::REQ-008/AC-03: Pinning preserves row destinations, native modified-click behaviour and independent actions inside cells.

## Failure modes and boundaries

- Fixed headers and edge columns in table::REQ-008/AC-01 and table::REQ-008/AC-02 need room for the remaining content. On either axis, if the requested fixed cells would leave less than one table line-height of space, those cells scroll with the records on that axis. Pinning resumes when the space returns.
- Empty input and no matches both follow table::REQ-001/AC-03.
- A numeric value of `NaN` follows the ordered values in both directions. Rows with `NaN` keep their supplied order.
- A column displaying a formatted value uses the caller's underlying value for sorting and filtering. An action column need not supply a value.

## Implementation Decisions

- The spacing in table::REQ-004 follows the compact [Ant Design Table](https://ant.design/components/table/). The caller supplies the filter options, their labels and the all-values label.
- Native table headers and cells preserve reading by column and row. Each sortable header contains a button. Spreadsheet cell editing and cell selection would require a different keyboard model.
- The table operates on the records the caller supplies. The caller owns data retrieval and the URLs of record destinations.
