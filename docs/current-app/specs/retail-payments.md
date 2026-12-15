# Retail › Payments

- **Live path:** `/commerce/2002172/retail/payments?salesChannelId=2` (Manual tab adds `&tab=manual`; the URL gains `&page=1`)
- **Reached from:** left menu › Retail › Payments
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled to 1568×754) · screenshots: retail-payments.jpg, retail-payments--row-menu.jpg, retail-payments--stripe.jpg, retail-payments--stripe-2.jpg, retail-payments--manual.jpg, retail-payments--manual-new.jpg, retail-payments--manual-new-type.jpg, retail-payments--manual-new-2.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, pill buttons, "RECORDS" meta under card titles)

## Top of page
- Eyebrow: "RETAIL · PAYMENTS" (plain text, DOM "Retail" "Payments", painted uppercase)
- Title: "Payments" (no count, no subtitle, no actions on the right)

## Notices
none

## Tabs and filters
Underline tabs: "Integrated Payments" (default), "Manual Payments". No counts. No search or filters.

## Main content
### Integrated Payments tab
- Heading "Connect Payment Provider", muted sentence "Support integrated in-store payments via payment terminals using one of the providers below". While loading a grey bar placeholder shows under it for several seconds.
- One provider card (rounded, outlined): provider logo (Stripe wordmark) at left; at right "Type:" + chip "Sandbox" (orange outline), "Status:" + chip "Connected" (green outline), outlined pill "Edit" with pencil icon → opens the Stripe page (below). Divider, then "Locations" (bold) with "4 records" under it.
- Inner card "Locations" with meta "4 RECORDS" (painted uppercase). Table:

| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Location | uppercase | bold location name, under it address "street, city, state, postcode, country code" muted | no | start |
| 2 | Stripe Location | uppercase | plain text of the mapped Stripe location (bold when mapped) or muted "Not mapped" | no | start |
| 3 | Action | uppercase | kebab icon button | no | end |

- Footer: "Rows per page:" select "10", "1-4 of 4", prev/next chevrons.

### Manual Payments tab
- Card with heading "Manual Payment Methods" and, right, filled blue pill "+ Add Manual payment" (DOM "Add Manual payment", mixed casing) → opens a page. Muted line "Payments made outside your online store. Orders paid manually must be approved before being fulfilled."
- Inner card, table (headers NOT painted uppercase here, normal case, small grey):

| # | Header | Cell | Align |
|---|---|---|---|
| 1 | Payment Method Display Name | blue link | start |
| 2 | Payment Type | plain text ("Bank Deposit", "Others") | start |
| 3 | Contact Lists | grey chip with list name, or "N/A" | start |
| 4 | Status | outlined green chip "Active" | start |
| 5 | Actions | kebab icon button (menu not opened) | end |

No pagination footer.

## Row actions
Integrated table kebab → one item "Edit" (pencil icon). Manual table kebab was not opened.

## Footer and pagination
Integrated: "Rows per page:" + "10", "1-4 of 4", chevrons. Manual: none.

## Empty and loading
Account has data. Loading: grey placeholder bar under the section sentence.

## What opens on this page
### Edit (button or row menu) → page `/commerce/2002172/retail/payments/stripe?salesChannelId=2&page=1`
Eyebrow "RETAIL · PAYMENTS · STRIPE"; title "Stripe payments for POS"; sub "Connect and manage the Stripe account used for in-store terminal payments."; top-right text button "‹ Back". Row: Stripe logo, outlined green chip "Connected", outlined pill "Back", filled blue pill "Go to Stripe". Sentence "This POS sales channel is configured to accept in-store card payments with Stripe Terminal." Cards:
1. "Stripe configuration": switch "Stripe test mode" (on).
2. "Disconnect Stripe" (red warning icon): grey strip "Disconnecting removes Stripe from this POS sales channel and prevents its terminals from processing future payments. Past transactions are not affected."; red outlined pill "Disconnect" with warning icon (NOT pressed).
3. "Terminal offline payments" (crossed-cloud icon): sentence "Configure Stripe's Terminal Configuration for each Location. Supported readers store encrypted payments on disk and forward them automatically after reconnecting."; blue info notice "Supported: Stripe Reader M2, WisePad 3, S700 and S710. Tap to Pay always requires an internet connection. Configuration changes can take several minutes and readers must reconnect before the change takes effect."; select "Location" (value is a location name); switch "Enable offline card collection" (off); field "Maximum offline transaction value" with prefix "AUD" and value 1000, hint "A single offline card payment above this amount is blocked before card collection."; filled blue pill "Save offline settings" at right (NOT pressed).
Screenshots: retail-payments--stripe.jpg, --stripe-2.jpg.

### + Add Manual payment → page `/commerce/2002172/retail/payments/manual-payment-method/new?salesChannelId=2&page=1&tab=manual`
Eyebrow "RETAIL · PAYMENTS · NEW"; title "New Manual Payment Method"; top-right outlined "Cancel", filled "Save". Sections (small bold headings): "Type and Status": select "Payment Type*" (options "Bank Deposit", "Bank Cheque", "Others"), select "Status" (default "Active"). "Checkout Page": sentence "The input fields in this section appears to end customers when they select this payment method on checkout."; field "Payment Method Display Name*"; rich text editor "Checkout Description*" (toolbar: undo/redo, Paragraph select, bold, italic, underline, strike, highlight, quote, link, button, image, table, font size, font family, colour, align, bullet/numbered list, indent/outdent, rule, code, template). "Order Confirmation Page": sentence "These configurations are applied on the order confirmation page where you can review your order and enter your payment details."; editor "Payment & Order Instructions*". "Merchant Payment Details": sentence "The customer should make the payment to the following account details."; four fields in a row "Name of Bank", "Bank Account Name", "Branch Code", "Bank Account Number" each with an (i) icon; second row "Surcharge" (0.00, suffix %), "Min Spend" (0.00, suffix $, (i) icon), "Max Spend" ((i) icon, suffix $). "Contact Lists": sentence "Select here all the contact lists you'd like to enable this payment method for. All contacts or those who aren't part of these enabled contact lists will not see this payment method"; select "Select Contact Lists". Not saved. Screenshots: --manual-new, --manual-new-type, --manual-new-2.

## Odd things
- "Add Manual payment" has a lowercase "payment".
- Manual table headers are normal case; Integrated table headers are painted uppercase.
- "appears to end customers" (grammar) is live wording.
- Page loads a grey placeholder bar for several seconds.

## Deviations
- Stripe wordmark (Payments card and Stripe page): the name "Stripe" in text; the design system has no provider logo.
- "Sandbox" chip: `MpStatusChip` has no orange tone for it, so it is neutral.
- Loading placeholder bar: not shown; the sample rows have nothing to load.
- Manual table kebab: live's menu was not opened, so the button keeps its look and opens nothing.
- Manual table name links: go to `…/manual-payment-method/<id>` (assumed from the New page's address); it lands on "Not rebuilt yet".
- Contact Lists cell chip: `MpTagChip` (slate), a list name rather than a status.
- Stripe page: "Go to Stripe" is outlined, not filled (one filled button per screen; "Save offline settings" keeps it), and opens nothing (live opens Stripe's own site). "Disconnect" and "Save offline settings" were not pressed live: they keep their look and do nothing.
- Stripe page: the grey "Disconnecting removes…" strip is a warning `MpAlert` without an icon.
- New Manual Payment Method: the rich text editors are `MpRichTextArea` (bold, italic, underline, lists, link, quote); live's larger toolbar (undo/redo, Paragraph, strike, highlight, button, image, table, font size/family, colour, align, indent, rule, code, template) has no design-system match.
- New Manual Payment Method: "Payment Type" and "Status" share the row in equal halves (live about two thirds / one third). The (i) marks beside the bank fields were not opened: they keep their look as the fields' outer icons.
- Shot names: the Stripe page's second shot is `retail-payments--stripe--2`, and the New page's are `retail-payments--manual-new--type` / `--2` (each page has its own slug, so its states take a second `--`).
