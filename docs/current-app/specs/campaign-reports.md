# Campaign Reports

- **Live path:** `/accounts/2002172/reports`
- **Reached from:** left menu › Analytics › Campaign Reports (the Analytics item is the highlighted one in the sidebar)
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: campaign-reports.jpg, campaign-reports--date-picker.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, card table with uppercase headers)

## Top of page
- Eyebrow: "My Campaign Reports" (DOM text, painted uppercase, 11px, weight 600)
- Title: "Campaign Reports" (h2, 28px, 700, no count)
- Right side, two date fields side by side: "Start Date" and "End Date" (outlined, floating 12px label, calendar icon at the right)

## Notices
none

## Tabs and filters
No tabs, no search. Two date pickers (above). Opening "Start Date" shows a popover calendar: header row with previous-month chevron, "Dec" month dropdown, next-month chevron (disabled), previous-year chevron, "2026" year dropdown, next-year chevron (disabled); weekday row "S M T W T F S"; days of December; today (15) circled in blue; days after today greyed out and not selectable. No Apply button seen; the field takes typed text too (cursor goes in the field).

## Main content
Table in a rounded white card. Card title "Campaign Reports" with meta "0 RECORDS" (painted uppercase). No checkbox column.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | text | not seen | left |
| 2 | "Contacts" | uppercase | number | not seen | right |
| 3 | "Sent" | uppercase | number | not seen | right |
| 4 | "Delivered" | uppercase | number | not seen | right |
| 5 | "Opens" | uppercase | number | not seen | right |
| 6 | "Clicks" | uppercase | number | not seen | right |
| 7 | "Bounces" | uppercase | number | not seen | right |
| 8 | "Total Revenue" | uppercase | money | not seen | right |
| 9 | "Sent At" | uppercase | date | not seen | left |
Row content not seen (no rows).

## Row actions
Not seen.

## Footer and pagination
Inside the card, right-aligned: "Rows per page:" select "10" (chevron), "0-0 of 0", previous and next chevrons (disabled).

## Empty and loading
Empty text, centred: "No campaign reports found."

## What opens on this page
### Start Date → calendar popover
Described above. Screenshot: campaign-reports--date-picker.jpg. End Date is assumed to work the same (not opened).

## Odd things
- This page lives under the Analytics menu item, while its siblings (Email Campaigns) are under Marketing.
- "Total Revenue" appears in an email campaign report.
- The calendar disables future dates.

## Deviations

- Calendar popover: one Vuetify date picker per field with the month and year dropdowns; future days disabled. Typed dates not supported (fields are read-only).
