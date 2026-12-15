# Monthly Totals

- **Live path:** `/commerce/2002172/reports/monthly-totals` (the app adds `?page=1&date=…&itemsPerPage=10&sortBy…`)
- **Reached from:** left menu › Analytics (flyout) › Monthly Totals
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: monthly-totals.jpg, monthly-totals--date-range.jpg, monthly-totals--columns.jpg, monthly-totals--filters.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, card table with uppercase headers)

## Top of page
- Eyebrow: "Monthly Totals" (DOM text, painted uppercase, small)
- Title: "Monthly Totals" (h2, bold, ~28px)
- Toolbar row: month-range button with calendar icon "Jun 2026 - Dec 2026" (format `MMM YYYY - MMM YYYY`, chevron; default last seven months) · [gap] · download icon button (no label; not pressed) · "Columns: All" (value "All" blue, chevron) · "Filter" (outlined pill, filter-lines icon)

## Notices
none

## Tabs and filters
No tabs. Month range → month-grid popover. Columns → menu with search. Filter → right drawer.

## Main content
One table in a rounded white card, no card title, no select-all column. First column header is empty.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "" (month) | – | text "Mmm YYYY" | no | left |
| 2 | "Total No. Orders" | uppercase | integer, with a second line: change vs previous row `(↑ 39.55%)` green / `(↓ -4.57%)` red / `(0.0%)` grey | not seen | right |
| 3 | "Total Product" | uppercase | money "$ 0,000.00" (space after $) + change line | not seen | right |
| 4 | "Total Shipping" | uppercase | money + change line | yes: arrow-up icon before the header = currently sorted ascending | right |
| 5 | "Total Tax" | uppercase | money + change line | not seen | right |
| 6 | "Grand Total" | uppercase | money + change line | not seen | right |
Rows are about 70px tall (two lines). Rows are sorted by the Total Shipping key, so the months are out of calendar order (Aug, Oct, Nov, Dec, Sep). Five rows.

## Row actions
None: plain cells, no kebab, no row link.

## Footer and pagination
none shown (five rows; no "Rows per page").

## Empty and loading
Not seen empty. Full load shows a spinner in the page area with the eyebrow only.

## What opens on this page
### Month range → popover with two month grids
Left grid: previous-year chevron, year dropdown "2026", next-year chevron (disabled); 12 months in two columns (Jan Feb / Mar Apr / May Jun / Jul Aug / Sep Oct / Nov Dec); selected start month "Jun" shaded. Right grid: same, with months before the start greyed out and "Dec" shaded. No Apply button. Screenshot: monthly-totals--date-range.jpg.
### Columns → menu
Search field (magnifier, placeholder "Search"), then checkbox rows: "All" (bold, boxed), "Total No. Orders", "Total Product", "Total Shipping", "Total Tax", "Grand Total", all checked. Screenshot: monthly-totals--columns.jpg.
### Filter → right drawer "Filters"
Floating white rounded panel over a dim scrim; title "Filters" and ✕. One outlined select "Sales Channel" with chevron (its list showed "Loading…" and no options when opened). Buttons: "Cancel" (outlined pill) and "Apply" (filled blue pill). Screenshot: monthly-totals--filters.jpg.
### Download icon
Not pressed.

## Odd things
- Money has a space after the dollar sign here ("$ 7,997.48"), unlike Sales By Order and Dispatched Orders ("$111.20").
- Each figure carries a coloured percent-change line; red/green is by direction of the arrow, not good/bad (Total Tax down shown red).
- Rows are not in date order; the Total Shipping sort arrow is on.
- Date range shows month and year only.

## Deviations

- Figures are a local seed (the demo business covers 60 days, the report five months); changes are against the calendar month before.
- Sales Channel filter options were not captured (live showed "Loading…"): plausible channels added.
- Month grids use the design system's month picker with a year select each; no previous/next-year chevrons.
