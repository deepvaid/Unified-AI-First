# Custom Reports

- **Live path:** `/accounts/2002172/analytics/custom_reports` (New: `/analytics/custom_reports/new`)
- **Reached from:** left menu › Analytics › Custom Reports
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: custom-reports.jpg, custom-reports--type-select.jpg, custom-reports--new-report.jpg
- **Older record:** `docs/rebuild/custom-reports-list/AUDIT.md` (not compared in detail). The account has no custom reports today, so row content was not seen.
- **Generation:** new layout (eyebrow, pill button, card table with uppercase headers)

## Top of page
- Eyebrow: "Custom Reports" (painted uppercase, 11px, 600)
- Title: "Custom Reports" (h2, 28px, 700, no count)
- Actions, right side, in order: type select "All" (rounded filled field, chevron) · "New Report" — filled blue pill (not uppercase) → type chooser page

## Notices
none

## Tabs and filters
One select, no label, value "All". Options in order: "All", "Campaign Based", "SMS Report", "SMS Message", "Deliverability", "Growth & Attrition". No search, no tabs.

## Main content
Table in a rounded white card. Card title "Custom Reports", meta "0 RECORDS" (painted uppercase). No checkbox column.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | text, expected a link | not seen | left |
| 2 | "Type" | uppercase | text | not seen | right of centre (column starts about 1040px) |
| 3 | "Status" | uppercase | probably a chip (not seen) | not seen | left |
| 4 | "Updated At" | uppercase | date | not seen | left |
| 5 | "Actions" | uppercase | row actions | no | right |
Every header has a hidden sort control in the DOM (empty cells beside the label).

## Row actions
Not seen (no rows).

## Footer and pagination
Inside the card: "Rows per page:" select "10" (chevron), "0-0 of 0", previous and next chevrons (disabled).

## Empty and loading
Empty text, centred: "No records found". While loading: "Loading... Please wait", a thin blue bar under the header and a spinner over a dimmed page.

## What opens on this page
### New Report → page "New Custom Report Type" (`/custom_reports/new`)
Top left link with an arrow: "BACK" (painted uppercase, blue). Centred title "New Custom Report Type" and line "Select the type of report you would like to create." Five white rounded cards in a row (about 195×250 each), each with a line illustration, a bold name and a description:
1. "Email Campaign" — "Create reports for all email campaigns, journeys and transactional emails."
2. "SMS Campaign" — "Create custom reports for all sms campaigns."
3. "SMS Message" — "Create report to see individual outbound and inbound SMS messages."
4. "Deliverability" — "Create report to assess the success of your campaigns based on deliverability."
5. "Growth & Attrition" — "Create report to see how your lists have changed over a period of time."
Under the cards, centred: outlined pill "Cancel" (title case, with a double outline ring that looks like a focus ring). Behind the cards the page has a large diagonal blue wedge graphic (light blue and bright blue) across the lower half, running to the window edge. Cards were not clicked. Screenshot: custom-reports--new-report.jpg.

## Odd things
- The chooser page has a decorative diagonal blue background; no other page here does.
- "BACK" is uppercase but "Cancel" is not.
- The select's options in the menu were faded while the menu animated open.
- "sms" is lower case in the SMS Campaign description.

## Deviations

- Empty only, as live; the type select does not filter (no rows). New Report opens the built "New Custom Report Type" page: its five cards do nothing, their icons are Lucide (live: line illustrations), the diagonal blue background is left out, and Back reads "Back" with the design system's casing.
