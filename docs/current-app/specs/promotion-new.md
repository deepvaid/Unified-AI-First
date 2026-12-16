# Create Promotion (full)

- **Live path:** `/commerce/2002172/promotions/new`
- **Reached from:** Commerce › Promotions › "New Promotion"
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: promotion-new.jpg, promotion-new--method-select.jpg, promotion-new--product-based.jpg, promotion-new--product-based-2.jpg, promotion-new--product-based-bottom.jpg, promotion-new--discount-type.jpg, promotion-new--create-code.jpg, promotion-new--multibuy.jpg, promotion-new--multibuy-tiers.jpg, promotion-new--attribute-select.jpg, promotion-new--sales-channels-dialog.jpg, promotion-new--sales-channels-select.jpg. Older shots `promotions--new*.jpg` cover the order based branch.
- **Older record:** `promotions.md` ("New Promotion → page") records the order based branch; this adds the product based branch and the rest.
- **Generation:** new layout. The eyebrow "PROMOTIONS · NEW" shows at the top; once scrolled, the header becomes a white sticky band with the title and the two buttons (no eyebrow).

## Top of page
- Eyebrow: "PROMOTIONS · NEW"
- Title: "Create Promotion"
- Actions, right: "Cancel" (text button) and "Save" (filled blue pill). NOT pressed.

## Notices
Yellow note at the bottom of the form (see end). Under the sales channels card, red text "At least one sales channel is required." shows from load.

## Main content
Two columns. Left: form sections separated by hairlines. Right: three cards.
Left, always: "General" — text "Title*", text "Description"; "Choose Discount Method" — select "Discount Method*" with options "Select Discount Method" (placeholder), "Order Based Discount", "Product Based Discount".

### Branch: Order Based Discount
As in `promotions.md` (helper "For Order based discounts, the discount will be deducted from the Order total only."; "Discount Type*" options "Amount off Order", "% off Order", "Free Shipping", "Free Gift"; "Discount Amount*" with "$"; "Create Code" section with "Promotion Code*" and copy icon; Eligibility; Minimum Purchase Requirement; Max Usage; Activate Dates/Time; note).

### Branch: Product Based Discount
Helper under the method select: "For Product based discounts, the discount will be applied to specific products only." Then, in order:
- "Choose Discount Type": select "Discount Type*", options "Amount Off Products" (default), "% Off Products", "Multibuy Discount". For "Amount Off Products": field "Discount Amount*" with "$" prefix. ("% Off Products" on an existing promotion shows "Discount Percentage*" with a "%" prefix.)
- "Automatic Discount or Create Code?": a two-segment toggle, "Automatic Discount" (default, blue text on pale blue) and "Create Code". Text under Automatic: "This discount will be automatically applied for the end user on checkout page when the contents of the cart matches criteria of this promotion." Choosing "Create Code" shows section "Create Code" ("The end user has to use this code to avail the promotion.") with field "Promotion Code*" (copy icon at right; inline error "Code is required." once touched). The right card "Details" row "Promotion application" changes between "Automatic" and "Code".
- "Eligibility - Who can use this code?": "Which Contact List is allowed to use this promotion? If left empty, this Promotion can be used by all Contacts." In a rounded panel: select "Select Attribute" (shows "Contact List"), select "Select Operator" ("Equal"), then full-width select "Select Value".
- "What products will the promotion be applied to? *": "The promotion will be applied to items that match the following conditions." A rounded panel: select "Select Attribute" (options "Products", "Collections", "Tags"), select "Select Operator" ("Equal"), a trash icon at the right, a search field with search icon "Search" and a "Browse" button (grey until an attribute is chosen, filled blue after). Under it "Add Condition" (outlined, disabled until set) and "Clear" (text). Red text "At least one product, collection, or tag is required." Chosen items list below with a thumbnail, name and ✕.
- Multibuy only: section "Choose Quantity Tier(s) for Discount *" with "Define the minimum quantity for which you would like to specify the discount. If you require more quantity tiers, add and define the discount for each tier." A rounded panel with fields "Buy" (helper "Buy at least this many items"), "Get" (helper "Discount the customer receives") and select "Discount Type" ("$ off"); below, a disabled "+ Add more quantity tiers". In this type the "Discount Amount" field is replaced by the tiers.
- "Minimum Purchase Requirement": "Minimum order value of items this promotion applies to" with "$" prefix; helper "Leave this field empty if you want this promotion to be applicable for all orders."
- "Max Usage": field "Total times it can be used?"; helper "Leave this field empty if you want this promotion to have unlimited usage."; checkbox "Once per Contact." with helper "If selected, each contact can only use this promotion once." (On an existing promotion a "Redemption Count" field with a value shows between the two.)
- "Activate Dates/Time *": "Schedule date & time for the promotion to be active." Four fields in two rows: "Start Date*" (calendar icon), "Select Time*" (clock icon), "End Date*", "Select Time*".
- Yellow note at the very bottom, info icon, no dismiss: "Note: Customers can apply only one discount code per order at checkout - multiple codes cannot be combined. If you want discounts to apply together, use automatic product discounts instead or combine both codes & automatic discounts. Each product can receive a max of only one automatic discount at a time" ("Note:" bold).

Right column cards, top to bottom: "Discount Status" (select "Active" default / "Inactive"); "Sales Channels *" with a round outlined "+" button at the top right, description "Define which sales channels this promotion is applicable for. This promotion will be applicable only for those sales channels.", red required text; "Details" (list of grey-bulleted rows: "Discount Method", "Discount Type", "Promotion application", later "Active from" and "Active to" once dates are set, e.g. "9 December 2026 08:45 PM"). The Details card follows the page when scrolling (sticky at the top right).

## What opens on this page
### "+" on Sales Channels → dialog "Select Sales Channels"
Centre dialog ~620 wide, ✕. One multiselect "Sales Channels" with chevron; its menu shows "Loading…", then a checkbox row "Select All" and one checkbox row per channel (e.g. "POS"). Footer: "Cancel" (text) and "Save" (filled blue pill). Cancelled. Screenshots: promotion-new--sales-channels-dialog.jpg, --sales-channels-select.jpg.
### Selects
Discount Method, Discount Type, attribute selects open ordinary lists (shots --method-select, --discount-type, --attribute-select). Date and time pickers, Browse and the contact list value select were not opened.

## Odd things
- Scrolling swaps the eyebrow header for a white sticky band (title + buttons only).
- The Create Code toggle is a custom two-pill control, not tabs.
- "Cancel" with any change made raised the browser "Leave site?" prompt.
- Discount Type options use different casing than the order based branch ("Amount Off Products" in the list, "Amount off Products" once chosen).

## Deviations
- Sticky white header band on scroll and the sticky Details card: not drawn (`.mp-content-frame` clips sticky); the eyebrow header and cards scroll.
- Browse, the date and time pickers and the contact list values were not captured live: Browse does nothing, dates and times are text fields with the calendar and clock icons, the value select is empty.
- Free Shipping and Free Gift hide the Discount Amount field (live behaviour not captured). Add Condition stays disabled.
- Create Code toggle is `MpSegmentedControl`; sales channels dialog menu has a "Select All" row and the channels POS and Online Store (live showed POS only). Save and Cancel go back to Promotions; the "Leave site?" prompt is not drawn. The chosen product thumbnail is an icon.
