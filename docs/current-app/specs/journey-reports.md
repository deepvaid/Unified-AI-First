# Journey Reports

- **Live path:** `/accounts/2002172/reports/journeys`
- **Reached from:** left menu › Analytics (flyout) › Journey Reports
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: journey-reports.jpg, journey-reports--expanded-empty.jpg, journey-reports--expanded.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, card with title and record count)

## Top of page
- Eyebrow: "My Journey Reports" (painted uppercase)
- Title: "Journey Reports" (h2)
- No actions, toolbar, tabs or date fields.

## Notices
none

## Tabs and filters
none

## Main content
One rounded white card: card title "Journey Reports", meta "4 RECORDS". Table, rows ~58px with hairline dividers:
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 0 | "" | – | expander chevron button (right = closed, down = open) | – | left |
| 1 | "Name" | uppercase | journey name, plain text (not a link) | not seen | left |
| 2 | "Sent" | uppercase | integer | not seen | right |
| 3 | "Delivered" | uppercase | integer | not seen | right |
| 4 | "Opens" | uppercase | integer | not seen | right |
| 5 | "Clicks" | uppercase | integer | not seen | right |
| 6 | "Bounces" | uppercase | integer | not seen | right |
| 7 | "Total Revenue" | uppercase | money "$0" (no decimals) | not seen | right |
| 8 | "Updated At" | uppercase | date "MMM DD, YYYY at hh:mm AM" | not seen | left |
Rows were ordered newest Updated At first.

## Row actions
Click the chevron (the row itself is also shaded when open) to expand. The opened row turns light grey and the child rows sit directly under it, on white.
- Child row: "↳ <send email name>" (journey name + " - Email 1") with Sent, Delivered, Opens, Clicks, Bounces, Total Revenue and Updated At in the same columns. In the child row Delivered, Opens, Clicks and Bounces are blue links when the journey has sends (not clicked, so where they lead is unknown); Sent and Total Revenue are plain.
- A journey with no send email opens one centred line: "Sorry, No send email present in journey."
- Parent figures equal the sum of its child rows.

## Footer and pagination
"Rows per page:" select "10", "1-4 of 4", previous and next chevrons (disabled), inside the card, right-aligned.

## Empty and loading
Not seen empty (4 records).

## What opens on this page
Only the row expander (above). Screenshots: journey-reports--expanded-empty.jpg (no send email), journey-reports--expanded.jpg (child row).

## Odd things
- Journey names include generated text "Abandoned cart campaign created for the shop: <store name>".
- Only the child row's counts are links; parent counts are plain.
- Date column is left aligned while the numbers are right aligned.

## Deviations
- Sample journeys and figures are fictional; child-row count links point back to this page (live targets unknown).
- Opened-row grey shading not drawn (no component for it); the "↳" mark is plain text.
