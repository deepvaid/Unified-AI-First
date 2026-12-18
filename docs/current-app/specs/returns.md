# Returns

- **Live path:** `/commerce/2002172/orders/returns` (becomes `?page=1`)
- **Reached from:** left menu › Commerce › Orders › Returns
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: returns.jpg, --filter, --add-filter, --status-select
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "SALES ORDERS · RETURNS" (painted uppercase)
- Title: "Returns"
- Right: outlined pill "Filter" (filter icon, opens drawer).

## Notices
none

## Tabs and filters
Underline tab row: "All" (selected, blue) then "Add filter +" (opens "Custom Views" popover). No counts, no search.

## Main content
White rounded card, no card title in the capture (table begins directly under the tabs).
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | ID | uppercase | number | no | start |
| 2 | Order | uppercase | blue link, order number | no | start |
| 3 | Contact | uppercase | blue link, email | no | start |
| 4 | Return Status | uppercase | small outlined chip: Completed (green), Canceled (grey) | no | start |
| 5 | Refund Amount | uppercase | money "$0.00" | no | end |
| 6 | Last Updated | uppercase | date "MMM DD, YYYY at hh:mm AM" | no | start |
| 7 | Next Action | uppercase | text, "-" when none | no | start |
| 8 | Actions | uppercase | kebab icon, greyed (disabled) on the completed and canceled rows seen | no | center |

## Row actions
Order and contact are links. The kebab was greyed and did not open on rows seen (all completed/canceled); its menu was not seen. Row hover = grey fill.

## Footer and pagination
"Rows per page:" select "10" · "1-10 of 125" · "‹" "›".

## Empty and loading
Account has data.

## What opens on this page
### Filter → drawer
Title "Filters", ✕. Outlined selects: "Return Status" (Requested, Label Generated, Requires Action, Completed, Canceled), "Location", "Return reason", "Sales channel", "Next action", "Date type" (default "Updated Date"), then two date fields "Updated from" and "Updated to" (calendar icons). Buttons, left: "Cancel" (outlined), "Apply" (filled black), "Save Filter" (filled black). Screenshots --filter, --status-select.
### Add filter + → popover "Custom Views"
Title "Custom Views", ✕, sub "Customise your view by selecting the sections you need". One checkbox "All" (checked, disabled). Buttons: "Apply" (filled blue), "Cancel" (outlined), "+ New" (outlined). Screenshot --add-filter.

## Odd things
- Filter drawer buttons are black here, blue elsewhere (Sales Orders).
- Filter label casing is mixed: "Return Status" / "Return reason" / "Sales channel" / "Next action".
- Card has no title or record count.

## Deviations
- Row kebab is a disabled icon button (MpRowActionsMenu has no disabled state); its menu was never seen live.
- Only Return Status filters the rows; the drawer's other selects are empty lists (no sample values). Apply/Save Filter just close it.
- Custom Views popover: copy "Customise your view by selecting the sections you need" kept as captured; "+ New" opens the Filters drawer.
