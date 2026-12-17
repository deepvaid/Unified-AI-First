# Sales By Order

- **Live path:** `/commerce/2002172/reports/sales-by-order` (the app adds `?page=1&date=…`)
- **Reached from:** left menu › Analytics (flyout) › Sales By Order
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: sales-by-order.jpg, sales-by-order--date-range.jpg, sales-by-order--columns.jpg, sales-by-order--filters.jpg, sales-by-order--filter-by-options.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, card table with uppercase headers)

## Top of page
- Eyebrow: "Sales By Order" (painted uppercase)
- Title: "Sales By Order" (h2)
- Toolbar row: date range button, calendar icon, "16 Jun, 2026 - 16 Dec, 2026" (format `DD MMM, YYYY - DD MMM, YYYY`, chevron; default last six months to today) · download icon button (not pressed) · "Columns: All" · "Filter" (outlined pill)

## Notices
none

## Tabs and filters
No tabs. Date range → two-month day calendar. Columns → menu. Filter → right drawer.

## Main content
One table in a rounded white card, no card title, no select-all. The table is wider than the card, so it scrolls sideways (Amount Received and Amount Owed are off to the right).
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Dated" | uppercase | date "MMM DD, YYYY" | yes: down arrow = sorted descending | left |
| 2 | "Buyer" | uppercase | email (plain text) or empty | not seen | left |
| 3 | "Order ID" | uppercase (wraps to two lines) | integer | not seen | left |
| 4 | "Sales Channel" | uppercase | text (POS …) | not seen | left |
| 5 | "State" | uppercase | text code or empty | not seen | left |
| 6 | "Country" | uppercase | text code or empty | not seen | left |
| 7 | "Pay Method" | uppercase | raw lowercase code (stripe, cash, exchange_credit, gift_card) | not seen | left |
| 8 | "Last Order" | uppercase | date "MMM DD, YYYY" or empty | not seen | left |
| 9 | "Total Orders" | uppercase (two lines) | integer | not seen | right |
| 10 | "Total Product" | uppercase (two lines) | money "$0.00" | not seen | right |
| 11 | "Total Shipping" | uppercase (two lines) | money | not seen | right |
| 12 | "Total Surcharge" | uppercase (two lines) | money | not seen | right |
| 13 | "Grand Total Tax Inclusive" | uppercase | money | not seen | right |
| 14 | "Amount Received" | uppercase | money | not seen | right |
| 15 | "Amount Owed" | uppercase | money | not seen | right |
Rows about 46px, hairline dividers. Each header cell has an empty sibling cell (sort control).

## Row actions
None seen: no kebab, no row link.

## Footer and pagination
Inside the card, right-aligned: "Rows per page:" select "10" (chevron), "1-10 of 921", previous and next chevrons.

## Empty and loading
Not seen empty.

## What opens on this page
### Date range → popover with two day calendars
Left: previous/next month chevrons, month dropdown "Jun", previous/next year chevrons, year dropdown "2026"; right: "Dec" "2026" (next arrows disabled). Weekday row "S M T W T F S". Start and end days shaded; days after today greyed. No Apply. Screenshot: sales-by-order--date-range.jpg.
### Columns → menu
Search ("Search"), checkbox rows (scrolls): "All", "Dated", "Buyer", "Order ID", "Sales Channel", "State", "Country", "Pay Method", "Last Order", "Total Orders", "Total Product", "Total Shipping", then the rest (Total Surcharge, Grand Total Tax Inclusive, Amount Received, Amount Owed). Screenshot: sales-by-order--columns.jpg.
### Filter → right drawer "Filters"
Title "Filters", ✕. Four outlined selects, label inside: "Filter By" (options "Date Placed", "Date Paid"; screenshot sales-by-order--filter-by-options.jpg), "Paid Status", "Sales Channel", "Order Status" (the last three not opened). Buttons "Cancel" (outlined) and "Apply" (filled blue). Screenshot: sales-by-order--filters.jpg.
### Download icon
Not pressed.

## Odd things
- Pay Method shows raw codes (exchange_credit, gift_card).
- Money here is "$111.20" (no space), unlike Monthly Totals.
- Header "Order ID" and the money headers wrap to two lines.
- Many empty cells (buyer, state, country) for POS orders.

## Deviations

- Rows are a local seed of 921 POS orders (the demo business has no buyer, pay method or surcharge).
- Paid Status, Sales Channel and Order Status options were not captured: plausible lists added.
- Date popover is the design system date picker (month/year dropdowns differ from live).
- Sideways scroll is CurTable's own.
