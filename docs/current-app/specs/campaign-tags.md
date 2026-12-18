# Campaign Tags

- **Live path:** `/accounts/2002172/ctags`
- **Reached from:** left menu › Marketing › Campaign Tags
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1528×784) · screenshots: campaign-tags.jpg, campaign-tags--new-dialog.jpg, campaign-tags--import-dialog.jpg, campaign-tags--folders.jpg, campaign-tags--archives.jpg
- **Older record:** none
- **Generation:** old layout (text breadcrumb, uppercase buttons, flat table) inside the new shell

## Top of page
- Breadcrumb: "My Campaign Tags" (plain text, current folder)
- Left edge: small grey folder tab button → opens folders panel
- Title: "Campaign Tags" (no count)
- Next to the title: "VIEW ARCHIVES" (DOM "View Archives", painted uppercase; outlined, black border) → opens `/accounts/2002172/archive?filter=ctags`
- Actions, right, in order: "IMPORT TAGS" (DOM "Import Tags", uppercase, filled black) → dialog · "NEW TAG" (DOM "New Tag", uppercase, filled black) → dialog

## Notices
none

## Tabs and filters
none

## Main content
Table in a white card, no card title, no select-all. Account has no tags.
| # | Header | Painted | Cell type | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | (empty) | — | gutter | no | left |
| 2 | "Campaign Tag Name" | as typed | text | not seen | left |
| 3 | "Created At" | as typed | date | not seen | left |
| 4 | "Updated At" | as typed | date | not seen | left |
| 5 | "Action" | as typed | row action | no | right |
Header text plain, mid grey, not uppercase.

## Row actions
Not seen (no tags).

## Footer and pagination
In card, right: "Rows per page:" select "10" (down caret), "–", previous/next chevrons (disabled).

## Empty and loading
"No data available" centred.

## What opens on this page
### Folder tab → left panel
Content shifts right, global sidebar collapses to the icon rail. Panel: switch "Always Open" (off), outlined "+ New Folder" (DOM "New Folder", capitalize), folder list with "My Campaign Tags" (selected, grey). Grey square ✕ at panel top right closes it. Screenshot campaign-tags--folders.jpg.
### "NEW TAG" → dialog
Small centred dialog, title "New Tag", text field "Tag Name *", footer right: "CANCEL" and "CREATE" (text buttons, uppercase). Screenshot campaign-tags--new-dialog.jpg.
### "IMPORT TAGS" → dialog
Title "Import Tags Hierarchy". "Upload XML or JSON file", outlined "SELECT FILE" button, then download links "XML EXAMPLE" | "JSON EXAMPLE" (icon + uppercase). "Rules:" bullets: "* It is acceptable to have multiple top-level tags; but top-most level tags should be unique." and "* Campaign tags within a hierarchy do not need to be unique. It is acceptable for the same tag value to exist at different levels of the hierarchy." Footer: "CANCEL", "CONTINUE". Screenshot campaign-tags--import-dialog.jpg.
### "VIEW ARCHIVES" → page `/archive?filter=ctags`
New-layout page: eyebrow "SETTINGS · ARCHIVES", title "Archives", select top right "Campaign Tag", empty state with folder illustration, "You have no archived items.", "Archive outdated content or campaigns to keep your workspace up-to-date." Screenshot campaign-tags--archives.jpg.

## Odd things
- Folder tab hangs off the page edge, as on other old-layout lists.
- Archives page is new layout while the list is old.

## Deviations
- Folders panel is a right-hand drawer (as the other old-layout lists), not an inline left panel that shifts the content.
- Rows-per-page footer reads "0-0 of 0" where live shows "–".
