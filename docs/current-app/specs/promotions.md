# Promotions

- **Live path:** `/commerce/2002172/promotions` (becomes `?page=1`; a tab adds `&filters=…`); new: `/commerce/2002172/promotions/new`
- **Reached from:** left menu › Commerce › Promotions
- **Captured:** 2026-12-15 · window 1728×831–887 (screenshots scaled) · screenshots: promotions.jpg, promotions--row-menu.jpg, promotions--tab-active.jpg, promotions--tab-inactive.jpg, promotions--new.jpg, promotions--new-order-based.jpg, promotions--new-2.jpg, promotions--new-sales-channels-dialog.jpg
- **Older record:** `docs/uat-parity/commerce-flow-specs.md`
- **Generation:** new layout (eyebrow, pill button, underline tabs)

## Top of page
- Eyebrow: "PROMOTIONS" (plain, painted uppercase)
- Title: "Promotions" (no count)
- Actions, right: "New Promotion" — filled blue pill, no icon → navigates to the Create Promotion page.

## Notices
none

## Tabs and filters
Underline tabs under the title: "All" (default, selected = blue text + blue underline), "Active", "Inactive". No counts, no search, no Filter button. Active adds a chip row inside the card: "Filter by:" + blue chip "Is disabled: No" with ✕ + "Clear" link (2 records). Inactive: chip "Is disabled: Yes" (1 record). Chip text is raw API wording.

## Main content
One rounded card, title "All Promotions" (it keeps this title on every tab), meta "3 RECORDS" (painted uppercase; "1 RECORD" singular).

| # | Header (verbatim DOM) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | uppercase | promotion name, blue link, truncated with "…" | no | start |
| 2 | Discount Code / Automatic | uppercase (wraps to 2 lines) | code text (e.g. "10OFF"), or grey "Automatic" for automatic discounts | no | start |
| 3 | Discount Method | uppercase | text: "Product based discount" / "Order based discount" (wraps) | no | start |
| 4 | Discount Type | uppercase | text, e.g. "% off" | no | start |
| 5 | Sales Channels | uppercase | grey-blue filled rounded tag (e.g. "POS"), one per channel | no | start |
| 6 | Start Date | uppercase | date "MMM DD, YYYY at hh:mm AM/PM", wraps | no | start |
| 7 | End Date | uppercase | same format | no | start |
| 8 | Status | uppercase | outlined chip: red "Inactive", green "Active" | no | start |
| 9 | Actions | uppercase | kebab icon | no | end |

## Row actions
Name link opens the promotion for editing. Kebab menu items in order: "Edit" (pencil icon), "Delete" (trash icon, not red). Opened and closed; not pressed.

## Footer and pagination
"Rows per page:" select "10", "1-3 of 3", "‹" "›".

## Empty and loading
Full-screen grey scrim with a blue spinner for ~15 s on first load. Empty text not seen.

## What opens on this page
### New Promotion → page "Create Promotion" (`/promotions/new`)
Eyebrow in DOM "PROMOTIONS · NEW" but the screen shows no eyebrow: a white sticky header band with the title "Create Promotion" (large) and, right, "Cancel" (text button) and "Save" (filled blue pill). Two columns.
Left column, in order:
- Section "General": text field "Title*", text field "Description".
- Section "Choose Discount Method": select "Discount Method*", options "Select Discount Method" (placeholder), "Order Based Discount", "Product Based Discount".
- After choosing "Order Based Discount": helper "For Order based discounts, the discount will be deducted from the Order total only."; section "Choose Discount Type": select "Discount Type*" (options: "Amount off Order", "% off Order", "Free Shipping", "Free Gift"; default "Amount off Order"); field "Discount Amount*" with a "$" prefix; section "Create Code" with sub "The end user has to use this code to avail the promotion." and field "Promotion Code*" with a copy-icon inside at the right; section "Eligibility - Who can use this code?" with "Which Contact List is allowed to use this promotion? If left empty, this Promotion can be used by all Contacts.", a "Contact List" row of controls "Select Attribute", "Equal" (operator), "Select Operator", "Select Value"; section "Minimum Purchase Requirement" with "Minimum order value of items this promotion applies to" and a "$"-prefix field, helper "Leave this field empty if you want this promotion to be applicable for all orders."; section "Max Usage" with field "Total times it can be used?" and helper "Leave this field empty if you want this promotion to have unlimited usage."; checkbox "Once per Contact." with helper "If selected, each contact can only use this promotion once."; section "Activate Dates/Time *" with "Schedule date & time for the promotion to be active." and 4 fields: "Start Date*" (calendar icon), "Select Time*" (clock icon), "End Date*", "Select Time*". Sections are separated by hairlines.
- Yellow notice at the bottom (info icon, pale yellow fill, no dismiss): "Note: Customers can apply only one discount code per order at checkout - multiple codes cannot be combined. If you want discounts to apply together, use automatic product discounts instead or combine both codes & automatic discounts. Each product can receive a max of only one automatic discount at a time" (first word "Note:" bold, "automatic product discounts" and "combine both codes & automatic discounts" not styled as links).
Right column cards: "Discount Status" (select, options "Active" (default), "Inactive"); "Sales Channels *" with a round outlined "+" button at the top right of the card, text "Define which sales channels this promotion is applicable for. This promotion will be applicable only for those sales channels." and red text "At least one sales channel is required." (shown before any interaction); "Details" (summary list with grey bullets: "Discount Method <value>", "Discount Type <value>", filled in as chosen).
Product Based Discount branch was not opened.
### "+" on Sales Channels → dialog "Select Sales Channels"
Centre dialog, title, ✕; one multiselect "Sales Channels" with chevron; buttons "Cancel" (text), "Save" (filled blue pill). Cancelled. Screenshot: promotions--new-sales-channels-dialog.jpg.

## Odd things
- The Create page title row has a white band and no eyebrow/back link, unlike other new-layout pages.
- The page opens with "General" partly hidden under the sticky band until scrolled.
- The error "At least one sales channel is required." is shown on first load before any input.
- Table title says "All Promotions" even on Active and Inactive tabs.
- The Eligibility row shows "Equal" between two selects.

## Deviations
- New Promotion form (`/promotions/new`) and the sales channels dialog: not built this round; the button and the Name link/Edit go to live paths via `cur()`.
- Sample names, codes and dates are fictional (the first row's name differs from live).
- Sales channel tag drawn as `MpTagChip` (slate); the "Filter by:" chip is a tonal `v-chip`, as on Sales Orders.
