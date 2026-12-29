# Fulfillments

- **Live path:** `/commerce/2002172/fulfillment` (becomes `?page=1`); detail `/commerce/2002172/fulfillment/:fulfillmentId`
- **Reached from:** left menu › Commerce › Fulfillment
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: fulfillment.jpg, fulfillment--2.jpg (scrolled right), fulfillment--filter.jpg, fulfillment--locations.jpg, fulfillment--row-menu.jpg, fulfillment--change-location.jpg, fulfillment-detail.jpg, fulfillment-detail--kebab.jpg
- **Older record:** `docs/uat-parity/commerce-flow-specs.md`
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "FULFILLMENTS" (plain, painted uppercase)
- Title: "Fulfillments"
- Right, in order: "Filter" — outlined pill, filter icon → opens Filters drawer; then a select "All Locations" (outlined rounded rectangle, chevron, ~270 wide) — options: "All Locations", then one per location (four city names in this account).
- No primary action button.

## Notices
none

## Tabs and filters
No tabs, no search. Filter drawer and Locations select only (below).

## Main content
One rounded card. Title "Fulfillment Queue", meta "8 RECORDS". Table is wider than the card (scrolls sideways). Rows 55–65px, hairline separators, hover grey.

| # | Header (verbatim DOM) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | ID | uppercase | fulfillment number, blue link "#20" | no | start |
| 2 | Order | uppercase | order number, blue link "#901" | no | start |
| 3 | Customer | uppercase | email text (not a link), wraps | no | start |
| 4 | Location | uppercase | plain text (city) | no | start |
| 5 | Fulfillment Status | uppercase | outlined chip, grey for Picked / Packed, green for Shipped | no | start |
| 6 | Payment Status | uppercase | outlined chip: green "Paid", green "Partially Refunded" | no | start |
| 7 | Product Qty | uppercase | zero-padded number "02", "01" | no | end |
| 8 | Order Status | uppercase | outlined chip: orange "Processing", green "Completed" | no | start |
| 9 | Sales Channel | uppercase | text "POS" or "N/A" | no | start |
| 10 | Total | uppercase | money "$ 0.00" | no | end |
| 11 | Created At | uppercase | date "MMM DD, YYYY at hh:mm AM"; down arrow = sorted descending | yes | start |
| 12 | Actions | uppercase | kebab icon button | no | end |

## Row actions
ID link opens the fulfillment detail page; Order link opens the order. Kebab menu items in order: "Edit" (pencil icon) → goes to the detail page `/commerce/2002172/fulfillment/:id`; "Change Location" (building icon) → dialog (below).

## Footer and pagination
"Rows per page:" select "10", "1-8 of 8", "‹" "›".

## Empty and loading
Loaded after ~10–15 s. Empty text not seen.

## What opens on this page
### Filter → drawer (right, over scrim)
Title "Filters", ✕. Fields (outlined selects, floating label): "Order Status" (completed, pending, processing, requires action, canceled), "Payment Status", "Fulfillment Status", "Sales Channel", "Created Date" (date field with calendar icon). Buttons: "Cancel" (outlined pill), "Apply" (filled blue pill). No "Save Filter" here. Screenshot: fulfillment--filter.jpg.
### All Locations → select menu
Small list under the select: "All Locations", and the locations. Screenshot: fulfillment--locations.jpg.
### Row kebab → "Change Location" → dialog
Title "Change Location", ✕. Skeleton bars while loading. Then: text "Choose which location you want to fulfil the items from." (British "fulfil"), select "Location*" (prefilled with the current city), section "Items to Fulfill" with a table: header checkbox + "Product Details" + "QTY"; each row: checkbox, thumbnail, product name (blue link), "SKU: <sku>", green "Available Qty:<n>", and a qty stepper field "1 / 1". Buttons: "Cancel" (text), "Save Changes" (filled blue pill, disabled until a change). Closed with Cancel. Screenshot: fulfillment--change-location.jpg.

### Detail page (`/fulfillment/:id`)
Eyebrow "FULFILLMENTS · #20" with a small blue cube icon and the title "Fulfillment #20" (small bold, under the eyebrow). Right: outlined pill "Pack" (the next step) and a kebab. Kebab items: "Print Picklist", "Put On Hold", "Split Fulfillment", "Change Location", "Cancel Fulfillment" (plain text rows, no icons). None pressed.
Main column: card "Products" (table headers in normal case: "Product", "Unit Price", "Product QTY", "Location", "Amount"; rows with thumbnail, blue product name, "SKU: …", "$ 0.00", "x1", city, "$ 0.00"); card with a 4-step progress (circles joined by lines): "Pick", "Pack", "Pick Carrier", "Shipped" (current = filled dark blue; others lighter), under it a pale strip "Fulfilled from: <city> | Fulfilled on: <date>"; section "Shipping Information" (truck icon) with "Shipping Address" (name, city/state/postcode, CITY/STATE/postcode, country); a collapsible card "Fulfillment Created by System" (truck icon, chevron) with label/value pairs "Fulfilled from", "Shipping Method", "Shipping", "Delivery Time", "Ship From", "Ship To" (all N/A except Ship To).
Right rail: card "Payment Status" (chip), "Fulfillment Status" (chip), "Total" (bold money); a pale card "Order ID: #901" (blue link); "Timeline" with input "Write Internal Notes" and a send icon.

## Odd things
- Customer is plain text here but a link on Sales Orders.
- The detail page title is small and sits inside the eyebrow row.
- Detail-page kebab has no icons while the list kebab does.
- Spelling mix: "Fulfilled" vs "fulfil" in the dialog.

## Deviations
- Locations: four sample cities (Austin, Denver, Portland, Seattle), not the account's.
- Filters drawer: Cancel and Apply sit in the drawer's footer (live: right under the fields). The Payment Status, Fulfillment Status and Sales Channel lists were not opened live: they take Sales Orders' lists and this queue's own statuses (picked, packed, shipped).
- Fulfillment Status chips use the design system's fulfillment colours (Picked amber, Packed blue; live grey).
- Change Location: product thumbnails are a placeholder image mark; "Available Qty" is sample data; Save Changes moves the sample row to the chosen location.
- Actions is pinned to the table's right edge (live since 29 Dec 2026, MCB-13116), and a customer's email breaks before its @ where the column is narrow, never inside a word. So all twelve columns fit beside the open side menu from a window of about 1,600px; in a narrower one the others scroll under Actions.
- The detail page has its own spec: `fulfillment-detail.md`.
