# Table

> Related: [components](components.md)

## Problem Statement

Readers need to find a record among rows with similar names, compare values, and open the record they found.

## Solution

A table shows records under named columns. Readers can narrow the rows, order them by a column and follow a row to its destination.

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

- table::REQ-003/AC-01: When a row has a destination, its primary link is reachable with Tab and opens with Enter. Clicking any ordinary cell or its padding opens that same destination. Browser link actions include opening in a new tab.
- table::REQ-003/AC-02: An action in a cell operates independently. A row without a destination has no row link.

### table::REQ-004 Compact layout (direct acceptance)

Headers and body cells have 8px padding on each side. The header uses a muted ground, with a short centred vertical rule between adjacent column labels. Column labels occupy one line and end in an ellipsis when the text exceeds the space available inside its header cell. A horizontal rule separates body rows.

## Failure modes and boundaries

- Empty input and no matches both follow table::REQ-001/AC-03.
- A numeric value of `NaN` follows the ordered values in both directions. Rows with `NaN` keep their supplied order.
- A column displaying a formatted value uses the caller's underlying value for sorting and filtering. An action column need not supply a value.

## Implementation Decisions

- The spacing in table::REQ-004 follows the compact [Ant Design Table](https://ant.design/components/table/). The caller supplies the filter options, their labels and the all-values label.
- Native table headers and cells preserve reading by column and row. Each sortable header contains a button. Spreadsheet cell editing and cell selection would require a different keyboard model.
- The table operates on the records the caller supplies. The caller owns data retrieval and the URLs of record destinations.
