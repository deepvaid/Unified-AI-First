# Taxes

- **Live path:** `/commerce/2002172/settings/taxes/custom-tax` (also `/taxes/stripe-tax`; adds `?page=1`)
- **Reached from:** Settings › Store Setup › Taxes
- **Captured:** 2026-12-16 · window 1728x887 (shipping-settings tab: 1568x754) · screenshots: settings-taxes.jpg, --row-menu, --config-select, --new-drawer, --attribute-select, --stripe-tab, --stripe-connect, --stripe-connect-2
- **Older record:** none
- **Generation:** new layout; page is wider than the other Store Setup pages (no side inset).

## Top of page
- Breadcrumb "SETTINGS · TAXES" (uppercase).
- Tabs directly under it: "Custom Taxes" (selected, blue text, blue underline), "Stripe Tax".
- Title "Tax Rates" (Custom Taxes tab). Action: "New Tax Rate" — filled blue pill → "Add State Tax" drawer.

## Notices
none.

## Tabs and filters
The two tabs change the route. No filters.

## Main content
### Custom Taxes tab
A card containing a second card (double border). Card "Tax Rates", meta "1 RECORD".
| # | Header | Painted | Cell | Align |
|---|---|---|---|---|
| 1 | "Country" | uppercase | "<country>" | left |
| 2 | "State" | uppercase | "All States" or "<state>" | left |
| 3 | "Code" | uppercase | "GST" (code, plain) | left |
| 4 | "Tax Rate" | uppercase | percent "10.0%" | right |
| 5 | "Attribute" | uppercase | "-" when none | left |
| 6 | "Overrides" | uppercase | empty | left |
| 7 | "Actions" | uppercase | kebab | right |
Row kebab: "Edit", "Delete". Footer "Rows per page:" "10", "1-1 of 1".
Second card "Tax Calculation Settings" (header with hairline): "Tax Provider" (read-only text "System Tax Provider"), "Tax Configuration" (select, "Tax Inclusive"; options "Tax Inclusive", "Tax Exclusive", "No Tax"; has a clear ✕), checkbox "Apply tax to gift cards?" (unchecked), "Save" (filled blue, bottom right).
### Stripe Tax tab
Stripe wordmark logo + title "Stripe Tax Integration", paragraph "Connect your Stripe accounts to automatically calculate and collect taxes across your storefronts.", grey box "Maropost will be able to:" / "Connect your Stripe account to start automatically calculating and collecting taxes on your orders.", button "Connect Stripe Account" (filled blue). Hairline, then card "Stripe Tax Integration" meta "0 RECORDS"; columns "Account Name", "Sales Channel", "Account ID", "Mode", "Status", "Actions" (uppercase); empty state: Stripe logo and "No Stripe Account connected". Footer "Rows per page:" "10", "0-0 of 0".

## Row actions
Kebab "Edit", "Delete".

## Empty and loading
Stripe table empty state above.

## What opens on this page
### New Tax Rate → drawer "Add State Tax"
Large title "Add State Tax", subtitle "Create a new tax rate for a specific state." Fields: "Country*" (chip "Australia" with ✕), "State" (select, hint "State selection is optional. If left blank, tax will be applicable to all states."), "Default Tax Rate*", "Default Tax Code*", heading "Tax Configuration", "Attribute" select (options "Collection Level Overrides", "Product Level Overrides", "Tags Level Overrides"). Footer "Cancel", "Add".
### Connect Stripe Account → drawer "Connect Stripe account"
Stripe logo, title "Connect Stripe account", text "For a step-by-step guide on how to create an integration between Maropost and Stripe, refer to Integration with Maropost Commerce Cloud. Learn More". Fields: "Internal Account Name*", "Select Sales Channel*" (shows error "Sales channels is required." already on open), "Default Tax Category*", "Mode" (select, "Sandbox"), heading "Head Office Address": "Country*" (chip "Australia"), "Street Name*" (search icon, hint "Search will be limited to the selected country"), "State/Province/Region*", "City*", "Zip/Postal Code*". Footer "Cancel", "Connect". No API key is asked here.

## Odd things
- Stripe drawer opens with a validation error already showing.
- Double card border around Tax Rates.
- Tab "Custom Taxes" route is `/taxes/custom-tax`.

## Deviations

- `/settings/taxes` (the Settings card's link) opens `/settings/taxes/custom-tax`; each tab is its own page.
- Breadcrumb "Settings · Taxes" is drawn in the eyebrow's style above the tabs, keeping live's order (breadcrumb, tabs, title).
- Stripe wordmark logos (tab header, empty table, drawer header) left out: the design system has no provider logos. The empty table shows the kit's empty state with "No Stripe Account connected".
- Stripe accounts table has no rows, so its cells and row menu are not drawn.
- "Maropost will be able to:" box is an info `MpAlert` with that line as its title.
- Edit (not captured) opens the Add State Tax drawer titled "Edit State Tax" with the row's values; Add / Save / Connect store nothing.
- Lists not captured are fictional: states, sales channels, default tax categories, Mode ("Sandbox", "Live").
- Same page width as the other Store Setup pages (live's is wider).
