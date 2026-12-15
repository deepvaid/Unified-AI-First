# Dispatched Orders

- **Live path:** `/commerce/2002172/reports/dispatched-orders` (the app adds `?page=1&date=…`)
- **Reached from:** left menu › Analytics (flyout) › Dispatched Orders (browser tab title reads "Dispatch Orders")
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: dispatched-orders.jpg, dispatched-orders--date-range.jpg, dispatched-orders--columns.jpg, dispatched-orders--filters.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, card table with uppercase headers)

## Top of page
- Eyebrow: "Dispatched Orders" (painted uppercase)
- Title: "Dispatched Orders" (h2)
- Toolbar row: month-range button "Jun 2026 - Dec 2026" (calendar icon, chevron) · download icon (not pressed) · "Columns: All" · "Filter" (outlined pill)

## Notices
none

## Tabs and filters
No tabs. Month range → two month grids (same as Monthly Totals). Columns → menu. Filter → drawer.

## Main content
One table in a rounded white card. Header is not coloured differently from rows; hairline rows ~46px.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Year/Month" | uppercase | text "YYYY-Month" (2026-August) | not seen | left |
| 2 | "Revenue" | uppercase | money "$0.00" | not seen | right |
| 3 | "Tax" | uppercase | money | not seen | right |
| 4 | "Shipping" | uppercase | money | not seen | right |
| 5 | "Revenue, excluding Shipping and Taxes (AUD)" | uppercase | money (very wide column) | not seen | right |
| 6 | "Orders" | uppercase | integer | not seen | right |
Last row "Total" (plain text, same weight as other rows) sums every column. Five month rows plus the Total.

## Row actions
None.

## Footer and pagination
none (no pager).

## Empty and loading
Not seen empty.

## What opens on this page
### Month range → popover with two month grids
Year dropdown "2026" with chevrons; 12 months two per row; start "Jun" and end "Dec" shaded; earlier months greyed on the right. No Apply. Screenshot: dispatched-orders--date-range.jpg.
### Columns → menu
Search, then checkboxes: "All", "Year/Month", "Revenue", "Tax", "Shipping", "Revenue, excluding Shipping and Taxes (AUD)", "Orders". Screenshot: dispatched-orders--columns.jpg.
### Filter → right drawer "Filters"
One outlined select "Sales Channel"; buttons "Cancel", "Apply". Screenshot: dispatched-orders--filters.jpg.
### Download icon
Not pressed.

## Odd things
- The "(AUD)" currency appears only in one header while money cells show "$".
- Months are written "2026-August", unlike Monthly Totals ("Aug 2026").
- The Total row is not styled as a total.

## Deviations

- Figures are a local seed. Sales Channel options were not captured: plausible channels added.
- Month grids use the design system's month picker with a year select each; no previous/next-year chevrons.
