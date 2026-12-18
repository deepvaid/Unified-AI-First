# Product Import Logs

- **Live path:** `/commerce/2002172/products/import`
- **Reached from:** Products › icon-only list button (right of Import)
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1528×784) · screenshots: product-import-logs.jpg, product-import-logs--2.jpg, product-import-logs--new-import-menu.jpg
- **Older record:** none; `products.md` describes it briefly (captured while loading). This replaces it.
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "PRODUCTS · IMPORT LOGS" (plain text; DOM "Products" / "Import Logs", painted uppercase)
- Title: "Import Logs"
- Actions, right: "New Import" — outlined pill, plus icon at left, chevron-down at right → menu

## Notices
none

## Tabs and filters
none

## Main content
Table in a card. Card title "Import Logs", meta "88 RECORDS". No checkbox column.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "#ID" | uppercase | number | no | left |
| 2 | "File Reference" | uppercase | text (`<file name>-csv_<hash>`) | no | left |
| 3 | "Status" | uppercase | plain text (Pending / Completed / Partial), no chip | no | left |
| 4 | "Total Jobs" | uppercase | number | no | centre |
| 5 | "Completed Jobs" | uppercase | number | no | centre |
| 6 | "Created At" | uppercase | date "MMM DD, YYYY at hh:mm AM"; sorted descending (down arrow shown) | yes (default desc) | left |
| 7 | "Error Report" | uppercase | download icon button, only on rows with status Partial; empty otherwise | no | centre |

## Row actions
No row click, no kebab. The download icon is the only row control.

## Footer and pagination
"Rows per page:" select (10) · "1-10 of 88" · prev / next chevrons.

## Empty and loading
Not seen (the account has data).

## What opens on this page
### New Import → menu (product-import-logs--new-import-menu.jpg)
Two items: "Import FTP", "Upload File". Not opened further.

## Odd things
- Status is plain text, not a status chip, unlike the products table.
- Rows with status Pending and 0 jobs are present for old export files.

## Deviations
- New Import is an outlined `MpSplitButton` with a plus icon; the menu items do nothing. Error report download does nothing. Created At sorts descending as live but cannot be re-sorted by the sample rows beyond the header toggle.
