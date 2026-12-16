# Inventory

- **Live path:** `/commerce/2002172/inventory?page=1`
- **Reached from:** left menu › Products › Inventory (tab title "Maropost - Inventory")
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: inventory.jpg, inventory--import-menu.jpg, inventory--location-select.jpg, inventory--row-menu.jpg
- **Older record:** none
- **Generation:** new layout

## Top of page
- Eyebrow: "MULTI-LOCATION · INVENTORY" (plain text, uppercase)
- Title: "Inventory"
- Actions, right, in order: "Export" (outlined pill) · "Import" (outlined pill, chevron → menu) · location select showing "All Locations" (outlined, wide, chevron)

## Notices
none

## Tabs and filters
No tabs. One select: "All Locations" with options in order: "All Locations" (selected), then the account's location names (four, one per warehouse).

## Main content
Table in a card. Card title "Inventory Items", meta "38 RECORDS".
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Title" | uppercase | thumbnail + blue link; variant title "<Product> <Option set> - Value / Value" | no | left |
| 2 | "SKU" | uppercase | text, wraps on long values | no | left |
| 3 | "Location" | uppercase | all location names joined "A, B, C & D", or "N/A", or blank | no | left |
| 4 | "Reserved" | uppercase | integer | no | right |
| 5 | "Available" | uppercase | integer with thousands | no | right |
| 6 | "In Stock" | uppercase | integer with thousands | no | right |
| 7 | "Faulty" | uppercase | integer | no | right |
| 8 | "Actions" | uppercase | kebab | – | right |

## Row actions
Title link opens the product. Kebab: "Edit", "Delete".

## Footer and pagination
"Rows per page:" (10) · "1-10 of 38" · prev/next.

## Empty and loading
Not seen.

## What opens on this page
### Import → menu (inventory--import-menu.jpg)
"Import FTP", "Upload File".
### All Locations → dropdown (inventory--location-select.jpg)
Option list, selected row tinted light blue.
### Row kebab → menu (inventory--row-menu.jpg)
"Edit", "Delete".

## Odd things
- Row checkbox appears only on hover.
- The Location cell is blank for some rows and "N/A" for others (initial render showed blank, then "N/A" after load).
- Inventory is filed under the eyebrow "MULTI-LOCATION", not "PRODUCTS".

## Deviations
- Thumbnail drawn as an image-icon tile (no product pictures in the sample data).
- Rows are the demo catalogue's products, not live's variant titles; the location select filters rows by location (live's behaviour not captured).
