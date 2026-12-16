# Retail › Manual Payment Method (edit)

- **Live path:** `/commerce/2002172/retail/payments/manual-payment-method/:id?salesChannelId=2&tab=manual&page=1`
- **Reached from:** Retail › Payments › Manual Payments tab › a method's blue name link (first row opened; the list has two methods)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: retail-payment-method-edit.jpg, retail-payment-method-edit--2.jpg
- **Older record:** none
- **Generation:** new layout. Same form as "New Manual Payment Method" (see `retail-payments.md`), filled.

## Top of page
- Eyebrow: "RETAIL · PAYMENTS · #1" (DOM "Retail" "Payments" "#<id>", painted uppercase; plain text)
- Title: "Manual Payment Method" (no "Edit", no subtitle)
- Actions, right: "Cancel" (outlined pill) · "Update" (filled blue pill). Not pressed.

## Notices
none

## Tabs and filters
none

## Main content
Same sections and order as the New page, every field filled:
1. "Type and Status": "Payment Type*" select (value "Bank Deposit"), "Status" select ("Active"), side by side (about 2/3 and 1/3).
2. "Checkout Page": sentence "The input fields in this section appears to end customers when they select this payment method on checkout."; "Payment Method Display Name*" text field (half width); label "Checkout Description*" over a rich text editor holding a short sentence.
3. "Order Confirmation Page": sentence "These configurations are applied on the order confirmation page where you can review your order and enter your payment details."; "Payment & Order Instructions*" rich text editor with text.
4. "Merchant Payment Details": sentence "The customer should make the payment to the following account details."; row one "Name of Bank", "Bank Account Name", "Branch Code", "Bank Account Number", each with an (i) icon outside the field at its right; row two "Surcharge" (value `10.00`, suffix "%", no (i)), "Min Spend" (`100.00`, suffix "$", (i)), "Max Spend" (`20000.00`, suffix "$", (i)).
5. "Contact Lists": sentence "Select here all the contact lists you'd like to enable this payment method for. All contacts or those who aren't part of these enabled contact lists will not see this payment method"; multi-select "Select Contact Lists" holding a removable chip (a list name) with an x, chevron at right.
Rich text toolbar (both editors), left to right: undo, redo, "Paragraph" select, bold, italic, underline, strike, highlight (with chevron), quote, link, button, image, table (chevron), font size (chevron), font family (chevron), colour (chevron), align (chevron), bullet list, numbered list, outdent, indent, rule, code, template (chevron). Editors have a grey toolbar strip over a white writing area.
Fields show floating labels on the border; required ones end in `*`.

## Row actions
List name link opens this page. The kebab menu was not opened here.

## Footer and pagination
none

## Empty and loading
Page shows a spinner for a few seconds on first load.

## What opens on this page
Nothing opened (read only).

## Odd things
- Title has no "Edit"; the eyebrow carries the record number "#1".
- The save button is "Update" here but "Save" on New.
- Surcharge has no (i) icon, the other seven do.
- Grammar "appears to end customers" is live wording.

## Deviations

- Record number in the eyebrow is the sample row's id (#41), not live's #1.
- Bank, rich-text and contact-list values are invented sample text; Cancel and Update return to the Manual Payments tab.
- The (i) marks keep their look and open nothing, as on New.
- Rich text toolbar: `MpRichTextArea` has a fixed toolbar (bold, italic, underline, lists, link, quote, insert tag); live's undo/redo, Paragraph, strike, highlight, button, image, table, font, colour, align, indent, rule, code and template tools are not drawn (no component offers them).
