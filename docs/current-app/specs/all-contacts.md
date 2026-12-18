# All Contacts

- **Live path:** `/accounts/2002172/contacts`
- **Reached from:** left menu › CDP › All Contacts (page title "Maropost - All Contacts")
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: all-contacts.jpg, all-contacts--import-dialog.jpg, all-contacts--import-ftp.jpg, all-contacts--import-automated.jpg, all-contacts--row-menu.jpg, all-contacts--rows-per-page.jpg
- **Older record:** `docs/rebuild/import-contacts/AUDIT.md` (Import dialog now has three methods and a Delimiter row; see below)
- **Generation:** old layout (plain text eyebrow, uppercase buttons, flat table with no card title)

## Top of page
- Breadcrumb / eyebrow: "My Contacts" (plain text, not a link, small, above the title)
- Title: "Contacts (750)" — the count is part of the title (h1). While loading it reads "Contacts (0)" with a progress bar under the header row and "Loading... Please wait".
- Next to the title: none
- Actions, right side, in order: "Import" (DOM text; painted uppercase "IMPORT") — outlined, dark border, icon "file-input / arrow into box" at left → opens Import Contacts dialog · "NEW CONTACT" (DOM text as shown, painted uppercase) — filled near-black → opens New contact (see `new-contact`)

## Notices
none

## Tabs and filters
none. No search field, no filter button, no tabs, no checkbox column.

## Main content
Table in a bordered white card, no card title or meta, no select-all column. Header row text is sentence/title case, not uppercase (text-transform none), muted.

| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | as written | text, or "--" when empty (e.g. "Guest Customer" for guest checkouts) | no arrow seen | left |
| 2 | Email | as written | email, plain text (not a link) | no arrow seen | left |
| 3 | Phone Number | as written | "+<country><digits>" or "--" | no arrow seen | left |
| 4 | Created At | as written | date "MMM DD, YYYY at hh:mm AM" | no arrow seen | left |
| 5 | Updated At | as written | date "MMM DD, YYYY at hh:mm AM" | no arrow seen | left |
| 6 | Actions | as written | kebab icon button (vertical dots) | no | center/right |

Rows are about 42px tall, hairline dividers, row hover grey.

## Row actions
Kebab menu items in order: "Edit Contact" (pencil icon) · "Delete Contact" (trash icon). A small white popover with shadow under the kebab, right-aligned. Row click navigation is recorded in `contact-detail`.

## Footer and pagination
Inside the card, right aligned: "Rows per page:" select showing "10" with a caret (options 5, 10, 25, 50, 100) · range "1-10 of 750" · previous chevron (disabled on page 1) · next chevron.

## Empty and loading
Account has data. Loading state: "Loading... Please wait" centred row, thin blue indeterminate bar under the header, big spinner below the card.

## What opens on this page
### Import → dialog (all-contacts--import-dialog.jpg)
Title "Import Contacts" (about 640px wide card, scrim). Subtitle: "Select the import method and upload your list. Download the example file to view the format."
- "Import Method" label, radio row: "File Import" (default), "FTP Import", "Automated Import".
- File Import: "Select File*" label; helper "Select .csv, .txt, .zip only. The zip file must contain only one .txt or .csv file."; button "Select File" (filled black, painted uppercase "SELECT FILE"); link-button "Example" with download icon (painted uppercase "EXAMPLE") at right; helper "The file size limit is 128 MB."
- "Delimiter" label, radios: "Comma" (default), "Tab", "Colon", "Semi-Colon".
- "Select the list to import contacts." then an outlined select "Select List*" (floating label; opens a dropdown of lists, one list named "hb test" present).
- Footer: "Cancel" (text button, painted uppercase) and "Continue" (outlined, disabled until valid, painted uppercase).
### FTP Import radio (all-contacts--import-ftp.jpg)
"Select File*" becomes a select showing an SFTP file name (a long file name, truncated); helper "Select CSV or TXT File from FTP server (SFTP Access)"; "Example" still at right; Delimiter and Select List as above.
### Automated Import radio (all-contacts--import-automated.jpg)
A small table with columns "NAME", "MODIFIED AT", "CREATED AT", "ACTION" (painted uppercase, small), empty text "No data available". Then "Select File" label (no asterisk), helper "Select CSV File for header row mappings. (Optional)", "Select File" button, "Example", Delimiter radios, Select List* select. The dialog grows taller and scrolls within the viewport.
### Kebab → menu (all-contacts--row-menu.jpg)
As listed under Row actions.
### Rows per page → menu (all-contacts--rows-per-page.jpg)
Options 5, 10, 25, 50, 100; current 10 highlighted. Opens upward/overlapping the chat bubble at the bottom right.

## Odd things
- Header and button casing are mixed: the Import button's DOM text is "Import" but painted uppercase, like "NEW CONTACT"; table headers are not uppercase.
- No search, filters or bulk selection on a 750-row table.
- A floating blue chat bubble (with a small close ✕) sits bottom right on every page and covers the pagination arrow area.
- The Import dialog radio switch changes dialog height.

## Deviations

- Delete Contact: live's confirmation (if any) was not captured; the replica removes the sample row.
- Import dialog: Select File and Continue are the design system's filled primary button and footer order (Cancel, Continue).
