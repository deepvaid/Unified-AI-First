# Edit Promotion

- **Live path:** `/commerce/2002172/promotions/:id` (the id is internal, e.g. `/3`)
- **Reached from:** Commerce › Promotions › the blue promotion name (or kebab › Edit)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: promotion-edit.jpg, promotion-edit--2.jpg, promotion-edit--3.jpg, promotion-edit--sales-channels-dialog.jpg
- **Older record:** `promotions.md`, `promotion-new.md` (same form)
- **Generation:** new layout. Browser tab title "Promotion Edit". The first row captured is an inactive product based, % off, code promotion.

## Top of page
- Eyebrow: "PROMOTIONS · PROMOTION DETAILS"
- Title: "Edit Promotion (<promotion code>)" — the code in brackets (for an automatic promotion the name is presumably used; not seen).
- Actions, right: "Cancel" (text), "Save" (filled blue pill). NOT pressed.

## Notices
Yellow note at the bottom, same text as `promotion-new.md`. No "At least one sales channel" error (a channel is set).

## Main content
Same two-column form as `promotion-new.md`, filled in. Differences:
- Every field shows its floating label above the value: "Title*", "Description", "Discount Method*" ("Product Based Discount"), "Discount Type*" ("% off Products"), "Discount Percentage*" with a "%" prefix and "15.00".
- Toggle "Automatic Discount | Create Code" shows "Create Code" selected; the "Promotion Code*" field follows.
- "What products will the promotion be applied to? *": panel with attribute "Products", operator "Equal", search + filled blue "Browse" button, and under it the chosen items as rows (thumbnail, name, ✕ at right). "Add Condition" and "Clear" below.
- "Max Usage": "Total times it can be used?" then an extra field "Redemption Count" (value "1") between the helper and the "Once per Contact." checkbox.
- Dates are filled: "Start Date*" "12/09/2026" format MM/DD/YYYY with calendar icon, "Select Time*" "08:45 PM" with clock icon; same for the end.
Right column: "Discount Status" select shows "Inactive"; "Sales Channels *" card has a pencil icon (instead of "+") and lists the chosen channels with a green dot ("POS"); "Details" lists "Discount Method", "Discount Type", "Promotion application", "Active from", "Active to" (format "9 December 2026 08:45 PM").

## What opens on this page
### Pencil on Sales Channels → dialog "Select Sales Channels"
Same dialog as on create; the multiselect holds a chip with the channel name and a ✕. "Cancel" (text), "Save" (filled blue pill). Cancelled. Screenshot: promotion-edit--sales-channels-dialog.jpg.
Other controls not opened (nothing edited).

## Odd things
- The title shows the discount code, not the promotion name.
- Redemption Count appears only on edit.
- The page loads in two steps; the form is blank for a few seconds.

## Deviations
- Same form as promotion-new (`promotions/new/PromotionForm.vue`); same sticky, Browse and picker deviations as `promotion-new.md`.
- Description, percentage (15.00), the chosen product and the redemption count (1) are generated; the sales channel dialog is the shared one.
- The two-step load (blank form first) is not drawn.
