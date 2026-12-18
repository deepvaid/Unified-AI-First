# Brand Management (Brands)

- **Live path:** `/accounts/2002172/brands`
- **Reached from:** Settings › DNS Setup › "Brand Management" (contacts role)
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-brand-management.jpg, settings-brand-management--new-dialog.jpg, settings-brand-management--new-dialog-2.jpg
- **Older record:** none
- **Generation:** mixed: new eyebrow trail and card, but an UPPERCASE action button.

## Top of page
- Eyebrow trail: "SETTINGS · BRANDS" (painted uppercase). The page title in the Settings card is "Brand Management" but the page's own title is "Brands".
- Title: "Brands" (bold, large).
- Actions, right: "NEW BRAND" — filled blue pill, DOM "NEW BRAND", painted uppercase → opens a dialog.
- No description line.

## Notices
none on the page.

## Tabs and filters
none.

## Main content
Table in a rounded card; title "Brands", meta "0 RECORDS". No checkbox column.
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | uppercase | `<brand name>` | no | left |
| 2 | Number of Lists | uppercase | integer | no | right-ish |
| 3 | Created At | uppercase | date (format not seen, no rows) | no | left |
| 4 | Updated At | uppercase | date | no | left |
| 5 | Action | uppercase | row action (not seen) | no | right |

## Row actions
Not seen: no brands in the account.

## Footer and pagination
"Rows per page:" (10), "0-0 of 0", prev/next arrows.

## Empty and loading
"No brands found" centred in the table body.

## What opens on this page
### NEW BRAND → dialog "New Brand"
Centred modal about 780 wide; header "New Brand" with a close ✕ at the right; scrolling body; footer with "cancel" (plain text button, lowercase, no border) and "Create" (filled blue pill) right-aligned.
Body, in order:
- Grey info box with icon: "You can create a brand in the user interface when reusing the existing DKIM domain, link tracking domain, and IP addresses. To create a brand with a new DKIM domain, link tracking domain, or IP addresses, please reach out to our Deliverability Team at" + mail link `<email>` + ".".
- Text field "Brand Name *" (label inside).
- Select with floating outline label "Dkim Domain", preselected with the account's `<sending domain>`.
- Select "Link Tracking Domain" (empty, label inside).
- Heading "Mail Spreader" and a bordered table: header row with a select-all checkbox "All" and column "IP Address"; one row per `<IP address>` with a checkbox, striped light grey on alternate rows (three rows here). The body scrolls; this table is at the bottom.
Not pressed: Create. Closed with cancel. Screenshots: settings-brand-management--new-dialog.jpg (top), settings-brand-management--new-dialog-2.jpg (scrolled).

## Odd things
- Only the button on this page is painted uppercase ("NEW BRAND"); the dialog's "cancel" is lowercase and "Create" is title case.
- "Dkim Domain" has a floating outline label while "Brand Name *" and "Link Tracking Domain" have inside labels.
- The page title is "Brands" though the card says "Brand Management".

## Deviations

- Button reads "New Brand" (live paints it uppercase). Dialog "cancel" is drawn as "Cancel". "Dkim Domain" uses the same static top label as other fields. Row action column not seen (no brands).
