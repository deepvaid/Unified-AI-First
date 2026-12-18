# Shipping Configuration (Shipping Settings)

- **Live path:** `/commerce/2002172/settings/shipping-options/shipstation` (tabs: `/custom`, `/shipping-zones`, `/shipping-methods`)
- **Reached from:** Settings › Store Setup › Shipping Settings
- **Captured:** 2026-12-16 · window 1728x887 (shipping-settings tab: 1568x754) · screenshots: settings-shipping-settings.jpg, --info, --connect, --cancel-confirm, --custom, --custom-filters, --custom-new, --custom-new-2, --zones, --zone-new, --methods, --method-row-menu, --method-new, --method-new-2
- **Older record:** none
- **Generation:** new layout.

## Top of page
- Breadcrumb "SETTINGS · SHIPPING CONFIGURATION" (uppercase).
- Onboarding banner (light-blue, rounded, on every tab except Shipping Methods): a ring "44%", title "Onboarding: Set up shipping options", "You're completing this task as part of Launch Your Store onboarding process", "7 of 16 completed" with a progress bar, link "View all tasks →" right.
- Tabs: "Shipstation" (selected on load), "Custom Shipping", "Shipping Zones", "Shipping Methods" (DOM case, blue text and underline when selected). Each is its own route.

## Notices
- Shipstation tab: collapsed info row with ⓘ "To show accurate shipping rates, ShipStation needs product weight and package size of your shipments." + link "Learn more" + chevron. Expanded list: "Please make sure all your products have their weight attribute added." / "If a product doesn't have a weight, we will by default use the maximum weight from your default package instead." / "For package size (dimensions), by default, we will use your default package dimensions for all orders or rates."
- Custom Shipping tab: grey dismissible (✕) info row "ShipStation will be used as the primary shipping source. Your Custom Shipping Table will only be applied as a fallback. If you want to use only the Custom Shipping Table, please do not connect a ShipStation account."; second collapsible row "To apply weight-based custom shipping rates, your products need a weight attribute at checkout." + "Learn more".
- Shipping Methods tab: dismissible row "Shipping methods define what shoppers see. Delivery ETA comes from mapped rates/services, or from min/max days when live rates have no ETA. Delivery charges & Sales Channels are set by rates, not shipping methods".

## Tabs and filters
Custom Shipping, Shipping Zones and Shipping Methods have a sub-row "All" (selected, underlined) and "Add filter +".

## Main content
### Shipstation
Title "Shipstation"; action "Connect Account" (filled blue pill). Card "Shipstation", meta "0 RECORDS", empty state: ShipStation logo, bold "No Connected Accounts Yet!", "Easily link your store or marketplace to ShipStation to manage shipping in one place. Once connected, orders will import automatically, and tracking details will update back to your store."
### Custom Shipping
Title "Custom Shipping"; actions "Filter" (outlined, funnel), "Export" (outlined, blue text), "Import" (outlined, blue text), "New Custom Shipping" (filled blue). Card "Custom Shipping", "0 RECORDS"; columns (uppercase): "Location", "Shipping Zone", "Shipping Rate Name", "Shipping Method", "Sales Channel", "Weight (Min)", "Weight (Max)", "Price (Min)", "Price (Max)", "Delivery Charge", "Delivery Time", "Actions". Empty: "Import Your Shipping Table" / "To get started, first import your shipping table. Once imported, you can edit, update the shipping table. Please download the Table Example." Footer "Rows per page:" "10", "0-0 of 0". (Export and Import not pressed.)
### Shipping Zones
Title "Shipping Zones"; same four actions with "New Shipping Zone". Columns: "Shipping Zone Name", "Country", "State", "Zip Codes", "Status", "Actions". Empty: truck icon, "You have no Shipping zones created yet!" / "Please create new shipping zones or import existing ones. This helps ensure accurate rates for different regions."
### Shipping Methods
Title "Shipping Methods"; subtitle "Control Shopper-facing delivery options and view rate mappings"; action "Add Shipping Method" (filled blue). Card "Shipping Methods", "1 RECORD"; columns: "Display Name" (blue link "Standard Delivery"), "Rate Selection Strategy" ("Cheapest Rate"), "View Mapped Rates" (blue number "0"), "Status" (green outlined chip "Active"), "Actions". Footer "Rows per page:" "10", "1-1 of 1".

## Row actions
Shipping Methods kebab: "Edit", "Delete".

## Footer and pagination
As above.

## Empty and loading
Shipstation, Custom Shipping and Shipping Zones are empty on this account (see above).

## What opens on this page
### Connect Account → full page "Connect New Account" (step 1 of 3 only)
Breadcrumb "SETTINGS · SHIPSTATION · NEW", ShipStation logo top right. Stepper: "Connection Details" (active), "Configure Services", "Map Shipping Methods". Text "Easily link your store or marketplace to ShipStation to manage shipping in one place. Once connected, orders will import automatically, and tracking details will update back to your store." Grey box "Getting Started: You'll need your ShipStation V2 API key to connect your account. If you don't have one yet, you can generate it in your ShipStation account settings or follow our step-by-step integration guide." Fields: "Integration Name *", "Shipstation V2 API key *" (credential field, left empty), "Sales Channel" (select; hint "Each sales channel can only be assigned to one ShipStation integration. Sales channels already connected to other ShipStation accounts will be disabled."). Buttons "Cancel" (outlined), "Next" (filled). Cancel opens a confirm dialog "Cancel Shipstation Connection": "Are you sure you want to cancel connecting this account?" / "Warning: This action cannot be undone." with "Cancel" and red "Yes" (--cancel-confirm). Next not pressed.
### Filter (Custom Shipping) → drawer "Filters"
Selects "Sales Channel", "Location", "Shipping Zone", "Validation Status"; buttons "Cancel", "Apply", "Save". Shipping Zones and Methods filters list: Country, State, Validation Status, Status / Rate Selection Strategy, Status.
### New Custom Shipping → dialog "Add Shipping Condition"
Subtitle "Fill in the details for the new shipping option." Fields: "Shipping Rate Name*", "Delivery Charge", "Location*", "Shipping Zone*", "Sales Channel*", "Shipping Method*"; heading "Conditions": "Weight Min", "Weight Max", "Price Min", "Price Max"; heading "Details" with "Delivery Time" label: "Min days", "Max days", then "Notes" (textarea). Scrolling body; footer "Cancel" (text), "Save" (filled). ✕ top right.
### New Shipping Zone → full page "Create New Shipping Zone"
Breadcrumb "SETTINGS · SHIPPING ZONES · NEW". Top right "Cancel", "Save". Left card: "Fill in the details for the new shipping zone.", "Shipping Zone Name*", heading "Configure regions" with outlined "+ Add Region" button; a grey region block with "Country*", "State" (hint "All states will be applied if no state is selected"), and a wide "+ Zip Codes" button (hint "All Zip Codes will be applied to all states if no zip codes are specified"). Right card "Status" with select "Active".
### Add Shipping Method → full page "Add Shipping Method"
Breadcrumb "SETTINGS · SHIPPING METHODS · NEW"; subtitle "Configure how this shipping method appears to shoppers at checkout."; top right "Cancel", "Add Shipping Method". Fields: "Display Name*", "Status*" ("Active"), "Min days*", "Max days", "Rate Selection Strategy*" ("Cheapest Rate"; options "Cheapest Rate", "Fastest Delivery"; hint "If multiple eligible rates map to this cart, only one rate is selected using this strategy"), "Notes" (hint "Internal note for merchants only. Not shown to shoppers."). Below, a card "CHECKOUT PREVIEW" (uppercase small grey) with a radio row "Shipping method name" "$12.00" and a chip "Cheapest", and the line "Delivery charges and primary ETA are supplied by the selected rate or service."

## Odd things
- One settings card holds four sub-pages as tabs, each with its own route and different action buttons.
- Shipstation tab's wide heading rows stretch the full width, other Store Setup pages sit in a narrower column.
- "Save" appears beside "Apply" in filter drawers (saves a filter view).
- The Shipping Methods tab drops the onboarding banner.

## Deviations

- Breadcrumb "Settings · Shipping Configuration" is drawn in the eyebrow's style above the onboarding card, keeping live's order; the onboarding banner is `MpProgressCard` ("View all tasks" goes to Get Started).
- The New/Add pages' addresses were not captured; they sit under the tab's own path: `shipping-options/shipstation/new`, `shipping-zones/new`, `shipping-methods/new`. "Standard Delivery" and its Edit go to `shipping-methods/1`, which shows "Not rebuilt yet".
- ShipStation logos (empty card, Connect page) left out: the design system has no brand logos. The empty card uses `MpEmptyState` with a `plug` icon.
- Custom Shipping and Shipping Zones empty tables show the title only ("Import Your Shipping Table", "You have no Shipping zones created yet!"): `CurTable`'s empty state takes one sentence, so the line under each title is left out.
- Info rows are info `MpAlert`s (live: grey); the collapsible ones end in a chevron button. Custom Shipping's weight row was not expanded in the capture, so its chevron opens nothing.
- "Add filter +" (not captured) opens the tab's Filters drawer. Live lists filters for Shipping Methods, which has no Filter button.
- Export, Import, "+ Add Region", "+ Zip Codes", "View Mapped Rates" (0) and the Learn more links keep their look and do nothing. Next on the Connect page does nothing; Cancel's dialog Yes returns to the Shipstation tab.
- Connect page: the three fields sit side by side in a `v-row` because `MpFormGrid` has at most two columns.
- Add Shipping Condition: "Delivery Time" is the Details section's description line.
- Add Shipping Method's checkout preview row is an `MpListRow` (boxed) with a radio mark and a tonal "Cheapest" chip. It does not follow the form.
- Filter lists not captured (sales channels, locations, validation status) are fictional; the store has no shipping zones, so that list is empty.
