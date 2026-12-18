# Image Library

- **Live path:** `/accounts/2002172/folders`
- **Reached from:** left menu › Marketing › Content › Image Library
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: image-library.jpg, image-library--grid-view.jpg, image-library--folder-menu.jpg, image-library--manage-folders.jpg, image-library--add-new.jpg
- **Older record:** `docs/rebuild/content-reporting/image-library/AUDIT.md` (not compared in detail)
- **Generation:** new layout (eyebrow, pill buttons, card table with uppercase headers)

## Top of page
- Eyebrow: "My Images" (DOM "My Images", painted uppercase, small)
- Title: "Image Library" (h2, bold, no count)
- Actions, right side, in order: icon button (grid of nine dots, tooltip "Grid View" presumably; after click the tooltip reads "List View") → toggles list/grid · "ADD NEW" (DOM "ADD NEW", filled blue pill, bold) → "New Images" dialog

## Notices
none

## Tabs and filters
No tabs, no search. The only filter is the folder dropdown inside the card header (below).

## Main content
Table in a rounded white card. Card title "My Image Library" with meta "0 RECORDS" (painted uppercase). At the card's top right: outlined pill dropdown button with a folder icon and "My Images" and a chevron.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | (empty) | — | gutter (two empty columns in the DOM) | no | — |
| 2 | "Name" | uppercase | text, expected image name | not seen | left |
| 3 | "Created At" | uppercase | date | not seen | left |
| 4 | "Updated At" | uppercase | date | not seen | left |
| 5 | "Actions" | uppercase | row actions | no | left |
Row content not seen: the library has no images.

## Row actions
Not seen (no images).

## Footer and pagination
Inside the card: "Rows per page:" select "10" (chevron), "0-0 of 0", previous and next chevrons (disabled).

## Empty and loading
Empty text, centred in the body: "No records found". In grid view the area under the header is blank (no text).

## What opens on this page
### Grid icon → grid view
The card disappears and the area shows nothing (empty). The icon changes to a list icon, tooltip "List View". Screenshot: image-library--grid-view.jpg. Toggle again to return.
### "My Images" dropdown → menu
Two rows: "My Images" (folder-stack icon, selected, blue tint) and, after a divider, "Manage folders" (gear icon). Screenshot: image-library--folder-menu.jpg.
### "Manage folders" → right drawer
Full-height white drawer over a dim scrim. Title "Manage folders" with ✕ at the right. Body: "Organize items into folders your whole team can use." · heading "New folder" · text field "Folder name" · select "Nest under (optional)" with value "No parent (top level)" (clear ✕ and chevron) · button "Add folder" (grey with an icon, disabled) · divider · heading "Folders" · "No folders yet. Create one above to start organizing." · button "Done" (filled blue pill, right-aligned). Screenshot: image-library--manage-folders.jpg.
### ADD NEW → dialog "New Images"
Centred white dialog. Title "New Images". Text: "To add new images, upload from your computer or drag and drop them into the box below. Please note the suggested file size is upto 2MB and the expected extensions are: PNG, JPG, GIF, JPEG." Dashed drop box with "Drag and Drop", "or", outlined pill button "Upload". Footer, right: "cancel" (lowercase text button) and "save" (lowercase, disabled). Screenshot: image-library--add-new.jpg. Nothing uploaded; closed with cancel.

## Odd things
- Dialog buttons are lowercase ("cancel", "save") while the rest of the page is title case and the eyebrow uppercase.
- The doc text says "upto" as one word.
- Drawer and dialog here are the new design, while the sibling Email Content page is old layout.

## Deviations
- The kit's empty state draws an inbox icon above "No records found" (live: text only). Grid view is blank, as live; the grid toggle has no tooltip.
- "Nest under" select is empty (no folders); Add folder never saves; Upload and save do nothing.
