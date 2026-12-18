# Sales Summary

- **Live path:** `/commerce/2002172/reports/sales-summary` (the app adds `?page=1&date=…`)
- **Reached from:** left menu › Analytics › Sales Summary (the Analytics item is highlighted)
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: sales-summary.jpg (scrolled slightly, so the title is cut at the top; it shows the table and pager), sales-summary--date-range.jpg, sales-summary--columns.jpg, sales-summary--filters.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, card table with uppercase headers)

## Top of page
- Eyebrow: "Sales Summary" (DOM text, painted uppercase, 11px, 600)
- Title: "Sales Summary" (h2, 28px, 700)
- Toolbar row under the title, left to right: date range button with a calendar icon "15 Jun, 2026 - 15 Dec, 2026" (format `DD MMM, YYYY - DD MMM, YYYY`, chevron; default is the last six months to today) · [gap] · download icon button (no label; tooltip not read; not pressed) · "Columns: All" (the word "Columns:" dark, the value "All" blue, with chevron) · "Filter" — outlined pill with a filter-lines icon

## Notices
none

## Tabs and filters
- Date range → two-month calendar popover (below).
- Columns → menu with a search box (below).
- Filter → right drawer (below).
No tabs.

## Main content
One table in a rounded white card, no card title. Not sortable by sight (the DOM has an empty cell next to each header, probably a sort control). Money cells show nothing for a second or two after the names appear, then fill in.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Product SKU" | uppercase | text (SKU code) | not seen | left |
| 2 | "Product Brand/Name" | uppercase | text | not seen | left |
| 3 | "Total Orders" | uppercase | integer | not seen | right |
| 4 | "Total Qty Sold" | uppercase | integer | not seen | right |
| 5 | "Total Cost Ex Tax" | uppercase | money "$ 0,000.00" (no space after $) | not seen | right |
| 6 | "Total Sales Ex Tax" | uppercase | money | not seen | right |
| 7 | "Total Tax" | uppercase | money | not seen | right |
| 8 | "Avg Sales Inc Tax" | uppercase | money | not seen | right |
| 9 | "Total Sales Inc Tax" | uppercase | money | not seen | right |
Header row is light grey; rows about 47px tall with hairline dividers. Page of 10 rows (15 products in the range).

## Row actions
None seen: no kebab, no row link (cells are plain text).

## Footer and pagination
Inside the card, right-aligned: "Rows per page:" select "10" (chevron), "1-10 of 15", previous and next chevrons. No totals row.

## Empty and loading
Not seen empty. Loading shows the first four columns before the money columns.

## What opens on this page
### Date range → popover with two calendars
Left calendar: previous-month chevron, month dropdown "Jun", next-month chevron, previous-year chevron, year dropdown "2026", next-year chevron (disabled); right calendar: same with "Dec" and "2026" (next arrows disabled). Weekday row "S M T W T F S". The start and end days are shaded grey (15 Jun and 15 Dec); days after today are greyed out. No Apply button seen. Screenshot: sales-summary--date-range.jpg.
### Columns → menu
Anchored under the button. Search field (magnifier, placeholder "Search"), then checkbox rows: "All" (checked, bold, boxed), "Product SKU", "Product Brand/Name", "Total Orders", "Total Qty Sold", "Total Cost Ex Tax", "Total Sales Ex Tax", "Total Tax", "Avg Sales Inc Tax", "Total Sales Inc Tax", all checked. Screenshot: sales-summary--columns.jpg.
### Filter → right drawer "Filters"
White rounded panel at the right with a small gap from the window edges, over a dim scrim. Title "Filters" (16px bold) and ✕. Four outlined selects with the label inside, each with a chevron: "Filter By", "Order Status", "Product SKU", "Sales Channel". Buttons: "Cancel" (outlined pill) and "Apply" (filled blue pill). The options of each select were not opened. Screenshot: sales-summary--filters.jpg.
### Download icon
Not pressed (it exports data).

## Odd things
- Money format has the dollar sign tight to the number ("$1,700.00").
- The money columns fill in late, so the table appears half empty at first.
- The drawer has a different shape (floating, rounded) from the full-height drawers on the eRFM and Image Library pages.
- The "Filter By" select sits above the other three selects, so it probably switches which of the others applies; not confirmed.

## Deviations

- Date range: one range date picker, not two side-by-side calendars. Figures come from webOrderFacts (60 days of orders, 40 products; SKUs derived from names; no tax), so about 36 rows, not 15; the range only shortens the days added up.
- Filter drawer selects have no options (not captured on live) and Apply only closes it. Download does nothing. Columns menu hides/shows columns; the "All" row is a checkbox without live's boxed styling.
