# Coupon Banks

- **Live path:** `/accounts/2002172/coupon_banks`
- **Reached from:** left menu › Marketing › Content › Coupon Banks
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: coupon-banks.jpg, coupon-banks--new-coupon.jpg
- **Older record:** `docs/uat-parity/marketing-flow-specs.md` (not compared in detail)
- **Generation:** old layout (text breadcrumb, uppercase black button, Vuetify 2 table)

## Top of page
- Breadcrumb: "My Coupon Banks" (plain text)
- Title: "Coupon Banks" (no count)
- Actions, right side: "New Coupon" — filled black, painted uppercase → dialog

## Notices
none

## Tabs and filters
none. No search, no folder tab.

## Main content
Table in a white card, no card title, no checkbox column.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | as typed | link | not seen | left |
| 2 | "Tag" | as typed | text | not seen | left |
| 3 | "Unused" | as typed | number | not seen | right |
| 4 | "Redeemed" (with an info icon) | as typed | number | not seen | right |
| 5 | "Assigned" | as typed | number | not seen | right |
| 6 | "Created At" | as typed | date | not seen | right |
| 7 | "Updated At" | as typed | date | not seen | right |
| 8 | "Actions" | as typed | row menu | no | right |

## Row actions
Not seen: no coupon banks exist.

## Footer and pagination
"Rows per page:" select "10", "–", previous and next chevrons.

## Empty and loading
Empty text: "No data available".

## What opens on this page
### New Coupon → dialog "New Coupon"
Intro: "The Coupon Banks stores coupon codes that will be automatically inserted into email campaigns at runtime when the emails for the campaign are being created and sent. To learn more, see" + link "Coupon Bank". Fields in order: "Name*" · "Description (Optional)" (textarea) · "Coupon Tag" (info icon; hint "Tag must only contain lowercase letters, numbers or underscores.") · "Alert Threshold" (info icon) · "Alert Recipients" (info icon; hint "Commas can be used to separate multiple alert recipients") · "Default Coupon Codes*" (info icon). Buttons, right: "Cancel", "Save" (painted uppercase). The dialog is taller than the window and scrolls. Closed with Cancel. Screenshot: coupon-banks--new-coupon.jpg.

## Odd things
- Required mark is "*" glued to the label ("Name*") here, with a space elsewhere ("Name *").
- Dialog is tall and scrolls inside the window.

## Deviations
- No sample rows: the older record does not describe a row menu, so live's empty state is shown.
- The info icons sit beside the fields and do nothing (no tooltip text captured). The Redeemed header's info icon likewise.
