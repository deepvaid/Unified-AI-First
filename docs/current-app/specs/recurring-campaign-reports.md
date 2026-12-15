# Recurring Campaign Reports

- **Live path:** `/accounts/2002172/reports/recurring_campaign_report`
- **Reached from:** left menu › Analytics (flyout) › Recurring Campaign Reports
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: recurring-campaign-reports.jpg
- **Older record:** `docs/rebuild/content-reporting/recurring-campaign-report/AUDIT.md` (August, other account, 19 records with expandable occurrence rows). Today this account has 0 records, so the expander, parent rows and occurrence rows were NOT seen; the August record is the only source for them.
- **Generation:** new layout (eyebrow, card with title and record count)

## Top of page
- Eyebrow: "My Recurring Campaign Reports" (painted uppercase, plain text)
- Title: "Recurring Campaign Reports" (h2)
- No actions, no toolbar, no tabs.

## Notices
none

## Tabs and filters
none

## Main content
One rounded white card with its own heading:
- Card title "Recurring Campaign Reports" (bold ~16px) with meta line "0 RECORDS" (small, uppercase, grey) under it.
- Table, header row on white, hairline under it:
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 0 | "" (expander column, DOM has an empty th) | – | expander control (August: spinner while children load) | – | left |
| 1 | "Name" | uppercase | link to the campaign report (August) | not seen | left |
| 2 | "Sent" | uppercase | integer | not seen | right |
| 3 | "Delivered" | uppercase | integer | not seen | right |
| 4 | "Opens" | uppercase | integer | not seen | right |
| 5 | "Clicks" | uppercase | integer | not seen | right |
| 6 | "Bounces" | uppercase | integer | not seen | right |
| 7 | "Total Revenue" | uppercase | money | not seen | right |

## Row actions
Not seen (no rows). August: expand a parent row to its occurrences; name click opens the campaign report.

## Footer and pagination
Inside the card, right-aligned: "Rows per page:" select "10" (chevron), "0-0 of 0", disabled previous and next chevrons.

## Empty and loading
Empty text, centred in a grey band the width of the table: "No recurring campaign reports found." (text only: no icon, no button).

## What opens on this page
Nothing. No control opens anything.

## Odd things
- The empty message sits in a grey band inside the table, between the header and the pager.
- The eyebrow reads "My Recurring Campaign Reports" while the title drops "My".

## Deviations
- No sample rows or expander: the live account is empty and CurTable has no expandable rows, so the empty state is shown.
- Empty state is CurTable's own (an inbox icon, white band); live is text only on a grey band.
- Leading empty-header column is drawn but has no expander control.
