# Contact Tags

- **Live path:** `/accounts/2002172/tags`
- **Reached from:** left menu › CDP › Tags (page title "Maropost - Contact Tags")
- **Captured:** 2026-12-15 · window 1728×887 first, then 1568×754 frame (screenshots 1528×784 / 1568×754) · screenshots: contact-tags.jpg, contact-tags--folder-menu.jpg, contact-tags--row-menu.jpg, contact-tags--new-dialog.jpg, contact-tags--import-dialog.jpg, contact-tags--manage-folders.jpg
- **Older record:** none
- **Generation:** new layout (uppercase eyebrow, blue pill buttons, dotted canvas, rounded card). Paints after about 10-15 s with "Loading... Please wait" and a spinner first.

## Top of page
- Eyebrow: "MY CONTACT TAGS" (DOM text uppercase, small, plain)
- Title: "Contact Tags" (large bold h1, no count)
- Actions, top right, in order: "New Tag" (blue pill, sentence case) → opens New Tag dialog · "Import Tag" (blue pill) → opens Import Contact Tags dialog

## Notices
none

## Tabs and filters
No tabs, no search. A folder dropdown sits in the card header (right): outlined pill with a folder icon, label "My Contact Tags" and a chevron.

## Main content
Rounded white card with a hairline border. The card has a faint second border line above it (a double top edge). Card header: "Contact Tags" (bold) and small uppercase meta "1 RECORD" (singular; "0 RECORDS" while loading). No checkbox column header; a row checkbox appears on hover at the left of the name.
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | NAME | link-coloured text (blue) | no arrow | left |
| 2 | Contacts | CONTACTS | integer | no arrow | right |
| 3 | Updated At | UPDATED AT | date "MMM DD, YYYY at hh:mm AM" | no arrow | left |
| 4 | Created At | CREATED AT | date "MMM DD, YYYY at hh:mm AM" | no arrow | left |
| 5 | Actions | ACTIONS | kebab icon button | no | right |
(Headers are DOM sentence case, painted uppercase small bold grey.) Note the order: Updated At comes before Created At, the reverse of All Contacts.

## Row actions
Name is a blue link-styled text (target not followed). Kebab menu (icons at left, popover under the kebab): "View Contacts" (contact-card icon) · "Delete Tag" (trash) · "Move to folder" (folder icon). Sentence case.

## Footer and pagination
"Rows per page:" select (10, chevron-down) · "1-1 of 1" · prev/next chevrons (disabled).

## Empty and loading
Loading: "Loading... Please wait" row with a thin blue bar under headers and a faint spinner in the card header. Empty not seen.

## What opens on this page
### Folder dropdown → menu (contact-tags--folder-menu.jpg)
Rows: "My Contact Tags" (selected, light blue, stacked-squares icon) · hairline · "Manage folders" (gear icon).
### Manage folders → right drawer (contact-tags--manage-folders.jpg)
Title "Manage folders", ✕ at right. Helper "Organize items into folders your whole team can use." Section "New folder": text field placeholder "Folder name"; select "Nest under (optional)" showing "No parent (top level)" with clear (x in circle) and chevron; button "Add folder" (disabled grey pill with folder-plus icon). Hairline, section "Folders" with empty text "No folders yet. Create one above to start organizing." Footer: "Done" (blue pill) at right.
### New Tag → dialog (contact-tags--new-dialog.jpg)
About 500px modal. Title "New Tag", ✕ at right, hairline under header. One outlined field with placeholder-like label "Tag Name *". Footer hairline above, right: "Cancel" (text) and "Create" (blue pill).
### Import Tag → dialog (contact-tags--import-dialog.jpg)
Title "Import Contact Tags", ✕ at right. Label "Select File *"; helper "Supported file formats for upload are .csv, and .zip. The file size limit is 128 MB. The ZIP file must contain only one file which can only be of .csv type."; outlined pill button "Select File"; link-button with download icon "EXAMPLE" (painted uppercase); helper "CSV file header should be: email,add_tags,remove_tags. Both add_tags and remove_tags columns should contain comma separated tag names."; checkbox "Do not trigger Journey Campaigns" with (i) icon. Footer: "CANCEL" (text, painted uppercase) and "IMPORT" (disabled grey, painted uppercase).
### Kebab → menu (contact-tags--row-menu.jpg)
As above.

## Odd things
- Buttons in the Import dialog footer are uppercase while the other dialogs (New Tag, Manage folders) use sentence case; "EXAMPLE" is uppercase.
- Tag names can be email-like strings (the sample tag is named like an email).
- The page's table meta ("1 RECORD") sits under the card title, not in the page title.
- The card shows a double top border when loaded.

## Deviations

- Row checkbox that appears on hover left of the name: left out (no design-system match; not a select column).
- Name link goes to All Contacts (live's target was not followed); the Move to folder item and the folder-menu's "My Contact Tags" row do nothing.
- Loading state ("Loading... Please wait") and the faint double top border are not drawn.
- Import dialog's Cancel / Import / Example use the design system's sentence case, not live's painted uppercase.
