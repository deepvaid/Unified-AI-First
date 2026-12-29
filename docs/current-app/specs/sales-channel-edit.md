# Sales channel editor (POS)

- **Live path:** `/commerce/2002172/pos/<id>/general` (tabs: `/pos/<id>/associates`, `/pos/<id>/settings/payments`, `/pos/<id>/settings/payments/manual-payment-method/new`)
- **Reached from:** Sales Channels › row kebab › "Edit" (the row menu has only "Edit")
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled) · screenshots: sales-channel-edit--row-menu.jpg, sales-channel-edit.jpg, sales-channel-edit--switcher.jpg, sales-channel-edit--location-menu.jpg, sales-channel-edit--status-menu.jpg, sales-channel-edit--associates.jpg, sales-channel-edit--associates-2.jpg, sales-channel-edit--associates-row-menu.jpg, sales-channel-edit--payments.jpg, sales-channel-edit--payment-new.jpg, sales-channel-edit--payment-type-menu.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
Shell change: the left menu swaps to a store menu: "Store", "Dashboard", "Analytics", "CDP", "Products", "Marketing", "Commerce", "Merchandising (…", "Retail", "Service", then DaVinci AI group, "Apps". Beside it an in-content rail: dark pill select "#2 POS" (chevron; its list holds just "#2 POS"), then a dark panel of tabs with icons: "General" (house), "Associates" (people), "Payments" (card). Active tab is a lighter grey row with a blue left bar.

## Tab: General
- Eyebrow "SALES CHANNELS · POS · GENERAL", title "General", actions "Cancel" (text), "Save" (filled; greys out while a list is open).
- Form, left (wide): "Name*" (text "POS"), "Sales Channel Type*" (select "POS"), "Location" (multi-select: chip "Brisbane" with x, "+3 others", clear x and chevron; options with checkboxes: "Adelaide", "Melbourne", "Sydney", "Brisbane"; options show "Loading…" first), "Internal Note" (textarea).
- Right card "Status": select "Published"; options "Draft", "Published".

## Tab: Associates
- Eyebrow "SALES CHANNELS · POS · ASSOCIATES", title "Associates", subtitle "Control which associates are available in which sales channels", action "New Associate" (filled pill; not opened).
- Table (no card title, white card): "Name" (`name`, blue link; blank on some rows), "Role" (outlined blue pill "Sales Associate"), "Active" (chip "Active" green / "Inactive" red), "Created At" and "Updated At" (`date "MMM DD, YYYY at hh:mm AM"`), "Actions" (kebab). Headers are sentence case, not uppercase. Kebab menu: "Edit" (pencil icon) only.
- Footer: "Rows per page: 10", "1-10 of 34", prev/next arrows.

## Tab: Payments
- Eyebrow "SALES CHANNELS · POS · PAYMENTS". One card: title "Manual Payment Methods", subtitle "Payments made outside your online store. Orders paid manually must be approved before being fulfilled.", action "+ Add Manual payment" (filled pill). Inner table headers "Payment Method Display Name", "Payment Type", "Contact Lists", "Status", "Actions". Empty state with card icon: "No Manual Payments created yet!" / "There are no payment methods created yet. Once you add a payment method, it will appear here."
- **Add Manual payment → page "New Manual Payment Method"** (eyebrow "SALES CHANNELS · POS · PAYMENTS · NEW"; actions "Cancel" outlined pill, "Save" filled): section "Type and Status": "Payment Type*" select (options "Bank Deposit", "Bank Cheque", "Others"), "Status" select (default "Active"). Section "Checkout Page" ("The input fields in this section appears to end customers when they select this payment method on checkout."): "Payment Method Display Name*", "Checkout Description*" (rich text editor). Section "Order Confirmation Page" ("These configurations are applied on the order confirmation page where you can review your order and enter your payment details."): "Payment & Order Instructions*" (rich text editor); "Merchant Payment Details" ("The customer should make the payment to the following account details."): "Name of Bank", "Bank Account Name", "Branch Code", "Bank Account Number"; "%" "Surcharge", "$" "Min Spend", "$" "Max Spend"; "Contact Lists" ("Select here all the contact lists you'd like to enable this payment method for. All contacts or those who aren't part of these enabled contact lists will not see this payment method") with "Select Contact Lists".

## Notices
none

## Row actions
Associates row: name link opens the associate; kebab "Edit". New Associate page not opened.

## Footer and pagination
Associates only (above).

## Empty and loading
Payments empty state above; selects show "Loading…" first.

## What opens on this page
See the tabs above; screenshots named per control.

## Odd things
- Only the POS channel exists, so no web store editor was available to capture; the rail and tabs here are POS-specific (General, Associates, Payments).
- The tab rail is a dark panel even in the light theme.
- Associates table headers are sentence case while the Sales Channels list uses painted uppercase.
- Save greys out while a dropdown is open on General.

## Deviations
- Left menu does not swap to the store menu (shell is shared); live's dark panel is `MpSectionRail` in `shell/PosShell.vue`, as a web store's pages have it (`shell/StoreShell.vue`): it fills the page's height, marks the page you are on, has the switcher as its identity menu and "Switch to main" back to Sales Channels. A page beside it drops the trail and the back link.
- Location options are shown without live's brief "Loading…"; Save does not grey while a list is open.
- Associates: the name link and Edit open the "Edit Associate" drawer and New Associate opens the "Create Associate" drawer, over the list (`pos-associate-edit.md`, `pos-associate-new.md`). Pages 1-4 of 34 rows are sample data.
- New Manual Payment Method: the (i) marks beside bank fields and the rich-text toolbar's exact tools follow the Retail Payments build (`MpRichTextArea`).
