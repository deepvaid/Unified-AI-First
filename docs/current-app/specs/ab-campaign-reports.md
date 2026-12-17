# A/B Campaign Reports

- **Live path:** `/accounts/2002172/ab_reports`
- **Reached from:** left menu › Analytics (flyout) › A/B Campaign Reports
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: ab-campaign-reports.jpg, ab-campaign-reports--start-date.jpg
- **Older record:** `docs/rebuild/content-reporting/ab-reports/AUDIT.md` (August, other account). Today this account has 0 records, so no data rows were seen.
- **Generation:** new layout (eyebrow, card with title and record count)

## Top of page
- Eyebrow: "My A/B Campaign Reports" (painted uppercase, plain text)
- Title: "A/B Campaign Reports" (h2)
- Right of the title row: two outlined date fields side by side, "Start Date" and "End Date" (placeholder text inside, calendar icon at the right of each; empty by default)

## Notices
none

## Tabs and filters
The two date fields above are the only filter. No search, no tabs.

## Main content
One rounded white card: card title "A/B Campaign Reports", meta "0 RECORDS" (uppercase, small, grey). Table:
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 0 | "" (empty th, expander/leading cell) | – | not seen | – | left |
| 1 | "Name" | uppercase | not seen (link in August) | not seen | left |
| 2 | "Contacts" | uppercase | integer | not seen | right |
| 3 | "Sent" | uppercase | integer | not seen | right |
| 4 | "Delivered" | uppercase | integer | not seen | right |
| 5 | "Opens" | uppercase | integer | not seen | right |
| 6 | "Clicks" | uppercase | integer | not seen | right |
| 7 | "Bounces" | uppercase | integer | not seen | right |
| 8 | "Total Revenue" | uppercase | money | not seen | right |
| 9 | "Sent At" | uppercase | date, format not seen | not seen | right |
| 10 | "Updated At" | uppercase | date, format not seen | not seen | right |

## Row actions
Not seen (no rows).

## Footer and pagination
"Rows per page:" select "10", "0-0 of 0", disabled previous and next chevrons, right-aligned inside the card.

## Empty and loading
Grey band across the table: "No A/B campaign reports found." (text only).

## What opens on this page
### Start Date → single-month calendar popover
Anchored under the field, which gets a blue outline and floating label "Start Date". Header: previous-month chevron, month dropdown "Dec" , next-month chevron (disabled), previous-year chevron, year dropdown "2026", next-year chevron (disabled). Weekday row "S M T W T F S". Days after today greyed out; today ringed. Pressing a day was not tried. Screenshot: ab-campaign-reports--start-date.jpg. End Date presumably the same; not opened.

## Odd things
- Page header carries the date filter, not a toolbar inside the card.
- Same empty-band style as Recurring Campaign Reports.

## Deviations
- Empty state is CurTable's own (an inbox icon, white band); live is text only on a grey band.
- Date fields use a Vuetify date picker (one month, days after today disabled); month/year dropdowns and year chevrons are not reproduced. End Date not captured live.
