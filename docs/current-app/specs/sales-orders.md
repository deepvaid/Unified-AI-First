# Sales Orders

- **Live path:** `/commerce/2002172/orders` (the URL becomes `?page=1`; a tab adds `&viewId=<n>&filters=…`)
- **Reached from:** left menu › Commerce › Orders (Retail also highlighted in the sidebar)
- **Captured:** 2026-12-15 · window 1728×887 (screenshots are scaled to 1528×784) · screenshots: sales-orders.jpg, sales-orders--2.jpg (scrolled right), sales-orders--3.jpg (footer), sales-orders--filter.jpg, sales-orders--add-filter.jpg, sales-orders--import-logs.jpg, sales-orders--new-draft-order-page.jpg
- **Older record:** `docs/uat-parity/commerce-flow-specs.md` §1 (July, other account). Changed: the toggle button is now a list icon that opens Import Logs; tabs filter by chips; filter drawer has Region and Select Tags.
- **Generation:** new layout (eyebrow, pill buttons, "RECORDS" meta under the card title)

## Top of page
- Eyebrow: "SALES ORDERS" (plain text, painted uppercase small caps-style grey, DOM "Sales Orders")
- Title: "Sales Orders" (large, bold, no count)
- Actions, right side, in order, all pills:
  - "Filter" — outlined, filter icon at left → opens the Filters drawer. A small blue count badge sits on its top-right corner when a tab filter is active ("1").
  - "Export" — outlined, no icon. NOT pressed (starts an export job).
  - "Import" — outlined, blue text, no icon. NOT pressed.
  - icon-only outlined pill (list icon, no tooltip, no label) → navigates to the page "Import Logs" (see below). Not a view toggle.
  - "New Draft Order" — filled blue (primary), no icon → navigates to page `/commerce/2002172/orders/draft/new`.

## Notices
none

## Tabs and filters
- Tab row under the header, underline style, selected = blue text + blue underline: "All" (default), "Processing", "Requires Action", "Completed", "On Hold", then "Add filter +" (text with plus icon, no underline, grey pill background on hover). No counts on tabs. Tooltip with the tab name shows on hover.
- Each tab applies a saved view (`viewId`) and a filter chip. Under the card title appears a row: "Filter by:" + blue chip(s) with an ✕ + "Clear" link:
  - Processing → chip "Status: processing" (4 records seen)
  - Requires Action → chip "Payment status: requires_action" (1 record)
  - Completed → chip "Status: completed" (852 records)
  - On Hold → chip "Fulfillment status: on_hold" (0 records, empty state)
  - All → 921 records, no chip.
  Chip text is raw snake_case from the API, lowercase.
- Search: none on this page.

## Main content
One white rounded card (large radius). Card header: title "Sales Orders" (bold) and below it "921 RECORDS" (small, painted uppercase, grey; "1 RECORD" singular, "0 RECORDS"). Table inside; the table is wider than the card (scrolls sideways, 1458 vs 1390 px) so the last column wraps into 3–4 lines. Header cells painted uppercase, small, grey, bold; two-word headers wrap onto two lines. Rows ~100px tall, hairline separators, row hover = light grey fill.

| # | Header (verbatim DOM) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | (empty) | — | selection checkbox, shown only while the row is hovered (square, at the far left, left of the order number); no header checkbox | no | start |
| 2 | Order | uppercase | order number, blue link (e.g. "922") | no | start |
| 3 | Contact | uppercase | email, blue link; long guest emails wrap | no | start |
| 4 | Fulfillment Status | uppercase | small outlined chip, green: Shipped / Returned / Fulfilled (…) | no | start |
| 5 | Payment Status | uppercase | outlined chip: green "Paid"; orange "Requires Action" | no | start |
| 6 | Status | uppercase | outlined chip: green "Completed"; orange "Processing" | no | start |
| 7 | Items Exchanged | uppercase | outlined chip: "No" grey, "Yes" green | no | start |
| 8 | Sales Channel | uppercase | plain text ("POS") or "N/A" | no | start |
| 9 | Tags | uppercase | plain text, "N/A" when none | no | start |
| 10 | Net Payable | uppercase | money "$ 0.00" (symbol, space, amount) | no | end |
| 11 | Date Added | uppercase | date "MMM DD, YYYY at hh:mm AM", wraps to 3–4 lines; header has a down-arrow (sorted descending by default) | yes | start |

## Row actions
Click on the order number opens the order (see `order-detail`). The contact email is also a blue link. No kebab menu, no inline icons, no actions column. Row hover = grey background.

## Footer and pagination
Inside the card, right aligned: "Rows per page:" + select showing "10" with chevron (options 5, 10, 25, 50, 100), then "1-10 of 921", then "‹" and "›" chevron buttons (previous disabled on page 1). Nothing else under the table.

## Empty and loading
Empty (On Hold tab): the filter row stays, the header row stays, one centred row "No records found", footer "Rows per page: 10 · 0-0 of 0" with both arrows disabled. While loading, the content area shows only the eyebrow "SALES ORDERS" for several seconds (blank page, no skeleton).

## What opens on this page
### Filter → drawer (right, ~420 wide, over a grey scrim)
Title "Filters" with ✕ at the right and a divider below. Fields, stacked, outlined selects with a floating label and chevron:
1. "Status" — options (lowercase in the list): completed, pending, processing, requires action, canceled
2. "Payment Status" — paid, not paid, partially paid, partially refunded, refunded, disputed, requires action
3. "Fulfillment Status" — fulfilled, shipped, partially shipped, partially fulfilled, partially returned, ready for fulfillment, returned, return requested, canceled, not ready, unapproved, on hold (the visible list is capitalised by CSS: "Partially Shipped", "Ready For Fulfillment")
4. "Region" — async list ("Loading…" then the account's region, e.g. one country)
5. "Select Sales Channel" — async list with a checkbox per channel (e.g. "POS"); multi-select
6. "Select Tags" — shows "No Records Found" in this account
7. Two date fields side by side: "Start Date" and "End Date", each with a calendar icon.
Buttons bottom-left, in order: "Cancel" (outlined pill), "Apply" (filled blue pill), "Save Filter" (filled blue pill). Escape closes the drawer. Screenshot: sales-orders--filter.jpg.

### Add filter + → popover "Custom Views"
Popover under the button, ~400 wide, white, rounded, ✕ top-right. Title "Custom Views" (large bold), sub "Customise your view by selecting the sections you need most." Checkbox list: "All" (checked, disabled), "Processing", "Requires Action", "Completed", "On Hold" (all checked). Buttons: "Apply" (filled blue), "Cancel" (outlined), "+ New" (outlined) — "+ New" opens the same Filters drawer (to save a new view). Screenshot: sales-orders--add-filter.jpg.

### List-icon button → page "Import Logs" (`/commerce/2002172/orders/import`)
Eyebrow "SALES ORDERS · IMPORT LOGS", title "Import Logs", top-right outlined pill "+ New Import" (blue text, plus icon). Card "Import Logs / 0 RECORDS". Columns (uppercase): "#ID", "FILE REFERENCE", "STATUS", "TOTAL JOBS", "COMPLETED JOBS", "CREATED AT" (sorted descending arrow), "ERROR REPORT". Empty text "No records found". Footer "Rows per page: 10 · 0-0 of 0". "+ New Import" was not pressed. Screenshot: sales-orders--import-logs.jpg.

### New Draft Order → page `/commerce/2002172/orders/draft/new`
Eyebrow "DRAFT ORDERS · NEW DRAFT ORDER", title "New Draft Order", outlined pill "Back" top-right. Cards: "Contact" (search select "Search existing contact" + "OR" + outlined "+ Create New contact"); an identity card (avatar, "N/A", then label/value grid: Currency, Region, Sales Channel, Email, Phone, Country, Shipping Address with link "Add Address", Billing Address with link "Add Address"); "Order Line" ("Add Products to the order", search select "Search existing products", "OR", outlined "+ Add Custom Items"); a note "To convert this draft order into a sales order, please ensure a customer, shipping method, sales channel, and at least one item are selected."; footer buttons "Back", "Mark as Paid", "Generate Payment Link". Screenshot: sales-orders--new-draft-order-page.jpg. Nothing was pressed.

## Odd things
- The tab chips show raw API values (`requires_action`, `on_hold`).
- The list-icon button looks like a view toggle but opens Import Logs; it has no label or tooltip.
- Status option lists are lowercase in the DOM; the Fulfillment list is shown capitalised.
- Date Added wraps to 4 lines because the table overflows its card; the checkbox column has no header checkbox and shows only on row hover.
- Page is blank (eyebrow only) for ~10 s on first load.

## Deviations

- The hover-only selection checkbox column is left out (no header checkbox live, no bulk action captured).
- Export and Import keep their look and do nothing (live starts a job; not pressed during capture).
- Filters drawer: buttons sit in the drawer's footer, right-aligned, in live's order (Cancel, Apply, Save Filter).
