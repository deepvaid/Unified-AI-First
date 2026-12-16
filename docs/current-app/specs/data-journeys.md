# Data Journeys

- **Live path:** `/accounts/2002172/data_journeys`
- **Reached from:** left menu › Marketing › Data Journeys
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1528×784) · screenshots: data-journeys.jpg, data-journeys--status-select.jpg, data-journeys--new-dialog.jpg
- **Older record:** `docs/rebuild/data-journeys/AUDIT.md` (not re-read). Today the account has no journeys.
- **Generation:** old layout (text breadcrumb, uppercase black button, folder tab)

## Top of page
- Breadcrumb: "My Data Journeys" (plain text, current folder)
- Left edge: grey folder tab button → folders panel
- Title: "Data Journeys" (no count)
- In the title row: yellow notice (see Notices)
- Actions, right, in order: select "All" (white, shadowed, ~190px) · "NEW DATA JOURNEY" (DOM "New Data Journey", uppercase, filled black) → dialog

## Notices
Yellow warning block with outlined info icon: "Journeys containing Send Email action will be disabled until DNS setup is verified." then bold link "VERIFY DNS". Inside the title row, wraps to two lines. Not dismissible.

## Tabs and filters
No tabs, no search. One select, no label, value "All"; options in order: "All", "Recently Modified", "Draft", "Enabled", "Disabled".

## Main content
Table in white card, no card title.
| # | Header | Painted | Cell type | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | (empty) | — | select-all checkbox | no | left |
| 2 | "Name" | as typed | text | not seen | left |
| 3 | "Journey Status" | as typed (wraps to two lines) | status | not seen | left |
| 4 | "Instances" | as typed | number | not seen | left |
| 5 | "Updated At" | as typed | date | not seen | left |
| 6 | "Created At" | as typed | date | not seen | left |
| 7 | "Actions" | as typed | row actions | no | right |

## Row actions
Not seen (no rows).

## Footer and pagination
"Rows per page:" select "10", "–", previous/next chevrons (disabled).

## Empty and loading
"No data available" centred.

## What opens on this page
### Status select → menu: All, Recently Modified, Draft, Enabled, Disabled (plain list, first highlighted). Screenshot data-journeys--status-select.jpg.
### "NEW DATA JOURNEY" → dialog
Centred, title "New Data Journey". Text field "Data Journey Name *"; two fields side by side: "End Date" (calendar icon at right) and "End Time" (clock icon, filled); two checkboxes in a row: "Enabled Data Journey", "Allow multiple instances" (both unchecked). Footer right: "CANCEL", "CREATE" (text buttons, uppercase). Screenshot data-journeys--new-dialog.jpg.
### Folder tab → left panel: not opened here; same as Campaign Tags (switch "Always Open", "New Folder", list with "My Data Journeys").

## Odd things
- DNS notice sits in the title row between title and controls.
- Journey Status header wraps because the column is narrow.

## Deviations
- Live is empty; six fictional sample rows added per the older record (status switch, Instances, row menu Edit / Duplicate / Delete Data Journey). Edit opens the New dialog titled "Edit Data Journey" with the name filled (older record says a modal; its fields were not captured).
- End Date / End Time are plain text fields with icons; no pickers open. Folders panel follows Campaign Tags (not captured here). Name cells are plain text (builder not rebuilt).
- DNS notice: title row → own row under the title, left of the select and button.
