# Contact Lists

- **Live path:** `/accounts/2002172/lists`
- **Reached from:** left menu › CDP › Lists (page title "Maropost - Contact Lists")
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: contact-lists.jpg, contact-lists--row-hover.jpg, contact-lists--row-menu.jpg, contact-lists--folders-panel.jpg, contact-lists--new-list.jpg, contact-lists--new-list-2.jpg, contact-lists--archives.jpg
- **Older record:** `docs/rebuild/new-list/AUDIT.md` (New List is now a full page at `/create_list`, as below)
- **Generation:** old layout (text eyebrow, uppercase buttons) · its "View Archives" target is the new layout

## Top of page
- Eyebrow: "My Contact Lists" (plain text, small)
- Title: "Contact Lists (1)" — count part of the title
- Left of the page edge: a small grey folder icon tab pinned to the left edge of the content area, next to the title row (its DOM label is "New Folder", capitalised) → opens the folders panel
- Next to the title: outlined button "View Archives" (painted uppercase "VIEW ARCHIVES") → navigates to `/accounts/2002172/archive?filter=lists`
- Actions, right side: "New List" (painted uppercase "NEW LIST", filled near-black) → page `/accounts/2002172/create_list?folder_id=`

## Notices
none

## Tabs and filters
none; no search, no filters.

## Main content
Table in a white bordered card, no card title. Header text not uppercase.
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 0 | (checkbox) | square checkbox in header (select all) | row checkbox, plus a drag handle (six dots) that appears on row hover at far left | no | left |
| 1 | Name | as written | list name, plain text | no arrow | left |
| 2 | Email Subscribers | as written | envelope icon + count | no arrow | left |
| 3 | SMS Subscribers | as written (DOM has a trailing space) | phone-with-chat icon + count | no arrow | left |
| 4 | Total Revenue | as written | money "$0" (no decimals) | no arrow | right |
| 5 | Actions | as written | kebab icon button + circular refresh icon button | no | right |

## Row actions
Row click: not tested to navigate. Kebab menu (a white popover opening off the right edge of the window; screenshot clips it), items in order from the DOM: "Export Contacts" · "Import Contacts" · "Duplicate List" · "View Contacts" · "Edit List" · "Archive List" · "Delete List". Inline: refresh icon (re-count of subscribers) next to the kebab.

## Footer and pagination
"Rows per page:" select (10) · "1-1 of 1" · previous / next chevrons (disabled).

## Empty and loading
Account has one list so the empty state was not seen.

## What opens on this page
### Folder tab → left panel (contact-lists--folders-panel.jpg)
The main nav collapses to its icon rail and a 260px folder panel slides in: toggle switch "Always Open" (off), outlined button "+ New Folder" (DOM "New Folder"), a folder row "My Lists" (selected, grey). A ✕ square at the panel's right edge closes it.
### New List → page (contact-lists--new-list.jpg, contact-lists--new-list-2.jpg)
Path `/accounts/2002172/create_list?folder_id=`.
- Breadcrumb: "Contact Lists" (link) › "New List". Title "New List" (large, h1), subtitle "Enter details for New List".
- Single narrow column, fields stacked, outlined, labels inside the box:
  1. "List Name *" (text, counter "0 / 150" under, right aligned)
  2. "List Type" (select, default "Normal"; options "normal", "suppressed" shown as Normal / Suppressed) and, beside it, "Add to Manage Subscription Page" (select, default "No"; options Yes / No) with an (i) info icon at its right
  3. "Brand" (select, empty, chevron)
  4. "Display Name" (text) with (i) icon
  5. "Description" (text) with (i) icon
  6. "Post URL" (text) with (i) icon
  7. Card "Email Campaign Fields": "From Name", "From Email", "Reply To", "Language" (select, default "English"), "Address *" (full width)
  8. Card "Carts": text "Set up a Cart Integration to view relevant details. " + blue link "Click here" + " to set it up now."
- Footer, left: "Cancel" (outlined, painted uppercase) and "Save" (disabled grey until valid, painted uppercase).
### Archives page (contact-lists--archives.jpg)
Path `/accounts/2002172/archive?filter=lists`. This page is the newer look: dotted light-grey background, small uppercase eyebrow "SETTINGS · ARCHIVES", title "Archives", a select at top right showing "Contact List" (filter by content kind). Empty state: grey folder illustration, "You have no archived items." and "Archive outdated content or campaigns to keep your workspace up-to-date." Menu highlight on CDP is lost.
### Kebab → menu
As listed above.

## Odd things
- The folder control is an unlabelled icon tab hugging the left edge, easy to miss.
- Header and eyebrow casing: eyebrow here is title case "My Contact Lists", but the Archives page uses an uppercase eyebrow with a "·" separator.
- Row has drag handle and checkbox only on hover; the header checkbox is always shown.
- "Total Revenue" shows "$0" without cents.
- Kebab menu overflows the right edge of the window.

## Deviations
- Folders the target app's way (product owner, 16 Dec 2026): the folder menu in the table card's head (All folders, each folder with its count, Manage folders), the folder under each list's name and "Move to folder" in its row menu, in place of live's folder panel left of the title (live moves a list by dragging it). "My Contact Lists" is the eyebrow. Eight lists, not live's one, so the folders hold something.
- Row checkbox always shown (live shows it, with the drag handle, only on hover); the drag handle is left out.
- Folder tab opens as a right `MpDrawerWrapper`, not a left panel that collapses the nav (as Email Campaigns).
- Kebab items other than View Contacts and Delete List do nothing; refresh icon does nothing; Archive List does not remove the row.
- Sample list is "Newsletter", not live's name.
