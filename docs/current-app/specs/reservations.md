# Reservations

- **Live path:** `/commerce/2002172/inventory/reservations` (becomes `?page=1`)
- **Reached from:** left menu › Products › Reservations
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: reservations.jpg, --location-select, --row-menu, --new-dialog
- **Older record:** `docs/rebuild/inventory-reservations/AUDIT.md` (August, other account)
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "MULTI-LOCATION · RESERVATIONS" (painted uppercase)
- Title: "Reservations"
- Right: outlined select "All Locations" (chevron) and filled blue pill "New Reservation" (opens a dialog).

## Notices
none

## Tabs and filters
No tabs, no search. The location select lists: All Locations (default), then the account's locations (this account: five Australian city names).

## Main content
White rounded card, title "All reservations", meta "119 RECORDS".
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Title | uppercase | product name text | no | start |
| 2 | SKU | uppercase | text | no | start |
| 3 | Order Number | uppercase | blue link "#<number>" or "N/A" | no | start |
| 4 | Location | uppercase | text | no | start |
| 5 | Description | uppercase | text ("POS cart reservation", "Items reserved for order #<n>") | no | start |
| 6 | Qty | uppercase | number | no | end |
| 7 | Actions | uppercase | kebab icon | no | center |

## Row actions
Kebab menu: "Edit" (pencil icon), "Delete" (trash icon). Not pressed. Order number link opens the order.

## Footer and pagination
"Rows per page:" select "10" · "1-10 of 119" · "‹" "›".

## Empty and loading
Account has data. Blank ~10 s on first load.

## What opens on this page
### New Reservation → centred dialog (~560 wide)
Title "New Reservation", ✕. Fields: "Item to Reserve*" select (info icon at its right), "Location*" select, "Description" textarea. Footer right: "Cancel" (text button), "Save" (filled blue pill). Screenshot --new-dialog.
### Location select → list. Screenshot --location-select.
### Row kebab → menu. Screenshot --row-menu.

## Odd things
- Required marks are a trailing "*" without a space ("Location*"), unlike "Name *" elsewhere.
- Info icon sits outside the first select only.

## Deviations
- Locations are the Inventory sample's four, not the live account's Australian cities.
- Edit opens the New Reservation dialog (live's edit was not opened).
- The info icon beside "Item to Reserve*" has no tooltip (live's was not captured).
