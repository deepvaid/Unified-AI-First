# Transactional Campaign Reports

- **Live path:** `/accounts/2002172/transactional_campaigns/reports`
- **Reached from:** left menu › Analytics (flyout) › Transactional Email Reports (the page's own title is "Transactional Campaign Reports")
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: transactional-email-reports.jpg, transactional-email-reports--2.jpg (scrolled, shows the pager), transactional-email-reports--end-date.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, card with title and record count)

## Top of page
- Eyebrow: "My Transactional Campaign Reports" (painted uppercase)
- Title: "Transactional Campaign Reports" (h2)
- Right of the title row: outlined date fields "Start Date" and "End Date" with calendar icons (empty by default)

## Notices
none

## Tabs and filters
Only the two date fields. No search, no tabs.

## Main content
One rounded white card: card title "Transactional Campaign Reports", meta "31 RECORDS". Table, rows ~58px (long names wrap to two lines):
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | link (plain dark text, not blue), "Email Campaign for <event> - <store name> (SC-<n>)"; hovering shows a grey tooltip with the full name | not seen | left |
| 2 | "Contacts" | uppercase | integer, plain | not seen | right |
| 3 | "Sent" | uppercase | integer, plain | not seen | right |
| 4 | "Delivered" | uppercase | integer, blue link | not seen | right |
| 5 | "Opens" | uppercase | integer, blue link | not seen | right |
| 6 | "Clicks" | uppercase | integer, blue link | not seen | right |
| 7 | "Bounces" | uppercase | integer, blue link | not seen | right |
| 8 | "Total Revenue" | uppercase | money "$0" | not seen | right |
| 9 | "Sent At" | uppercase | date "MMM DD, YYYY at hh:mm AM" | not seen | left |
The hovered row turns light grey. Most rows were sent on the same day and time (a seeded batch).

## Row actions
The name and the four counts are links (targets not followed). No kebab.

## Footer and pagination
Inside the card, right-aligned: "Rows per page:" select "10", "1-10 of 31", previous (disabled) and next chevrons.

## Empty and loading
Not seen empty.

## What opens on this page
### Start Date / End Date → calendar popover
Anchored under the field, whose outline turns blue and label floats ("End Date"). Header: previous-month chevron, month dropdown "Dec", next-month chevron (disabled), previous-year chevron, year dropdown "2026", next-year chevron (disabled); weekday row "S M T W T F S"; days after today greyed, today ringed. Screenshot: transactional-email-reports--end-date.jpg.

## Odd things
- Name column is a link painted dark, while the count links are blue.
- Name text includes a store name and an "(SC-n)" sales channel code.
- Menu says "Transactional Email Reports"; page says "Transactional Campaign Reports".

## Deviations
- Name and count links point back to this page (live targets not followed); the name is painted dark with the full name as a title tooltip, not a grey tooltip.
- Hovered-row grey comes from the table's own hover.
