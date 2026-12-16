# Order Import Logs and New Import

- **Live path:** `/commerce/2002172/orders/import` (becomes `?page=1`); new import: `/commerce/2002172/orders/import/new/csv`
- **Reached from:** Sales Orders › the list-icon button next to "Import"; Import Logs › "+ New Import"
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: order-import-logs.jpg, order-import-logs--new-import.jpg
- **Older record:** `sales-orders.md` ("List-icon button → page Import Logs"); this adds casing and the New Import page.
- **Generation:** new layout (eyebrow, pill buttons). Browser tab titles "Order Import" and "Order Import New".

## Top of page
- Eyebrow: "SALES ORDERS · IMPORT LOGS" (painted uppercase)
- Title: "Import Logs"
- Actions, right: "+ New Import" — outlined pill, blue text, plus icon → navigates to the New Import page.

## Notices
none

## Tabs and filters
none

## Main content
One rounded card, title "Import Logs", meta "0 RECORDS" (painted uppercase).
| # | Header (DOM) | Painted | Cell type | Sortable? |
|---|---|---|---|---|
| 1 | #ID | uppercase | id | no |
| 2 | File Reference | uppercase | file name | no |
| 3 | Status | uppercase | status | no |
| 4 | Total Jobs | uppercase | number | no |
| 5 | Completed Jobs | uppercase | number | no |
| 6 | Created At | uppercase | date; down arrow = sorted descending | yes |
| 7 | Error Report | uppercase, wraps to two lines, right aligned | link/download (no rows seen) | no |

## Row actions
none seen (0 records)

## Footer and pagination
"Rows per page:" select "10", "0-0 of 0", disabled "‹" "›".

## Empty and loading
Empty: one centred row "No records found" (the account has no imports). First load shows the app shell and a blank panel for ~15 s.

## What opens on this page
### "+ New Import" → page "Import Orders (CSV)" (`/orders/import/new/csv`)
Eyebrow "SALES ORDERS · NEW IMPORT", title "Import Orders (CSV)", no top-right action. One large white card with a four-step indicator centred at the top: circles with labels "Upload File" (current, dark blue), "Mapping", "Update Option", "Import" (lighter blue), joined by hairlines. Step 1 body: heading "Upload File"; text "To add new files, upload from your computer or drag and drop them into the box below. Please note the maximum file size is 150MB and the expected extension is CSV."; a dashed drop zone with bold "Drag and Drop", "or", and an outlined button "ADD FILE" (DOM "ADD FILE", uppercase); line "Make your import easy, download our order import template" followed by a blue link "Order Sample Template.CSV" with a download icon; grey small text "Use one CSV row per line item. Repeat order_number (and header fields) on each row so lines group under the same order. The sample includes ORD-1001 with two line items to show this pattern."; buttons "Cancel" (outlined pill) and "Next" (disabled, light). No file added, Next not pressed. Steps 2–4 not recorded.

## Odd things
- "+ New Import" navigates to a page, not a dialog.
- "ADD FILE" is uppercase while every other button is sentence case.
- Template link and sample are not clicked (they download).

## Deviations
- "ADD FILE" is written "Add File" (casing). Add File sets a sample file name so Next turns on; nothing uploads, and Next does nothing. The template link does not download.
- Step indicator is `MpWizardSteps`; steps 2-4 are not rebuilt (live not recorded).
