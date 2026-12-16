# Order detail (Sales Order details)

- **Live path:** `/commerce/2002172/orders/:orderId` (the id in the URL is an internal id and differs from the displayed order number, e.g. the displayed "#922" lives at a different number). Payment sub-page: `/commerce/2002172/orders/:orderId/payment-details`
- **Reached from:** row click on the blue order number in Sales Orders
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: order-detail.jpg, order-detail--2.jpg, order-detail--3.jpg, order-detail--payment-details.jpg, order-detail--refund-dialog.jpg
- **Older record:** `docs/uat-parity/commerce-flow-specs.md` (July, other account)
- **Generation:** new layout (eyebrow, pill buttons), but the page title is a small label, not the large display title

## Top of page
- Eyebrow: "SALES ORDERS · #922" (plain text, painted uppercase; DOM "Sales Orders" and "#<order number>")
- Title row: "Sales Order details" — small bold text directly under the eyebrow (smaller than the usual page title)
- Right: outlined pill button "return" (DOM lowercase, not painted uppercase). It acted as a back link to the order list/previous page, not a return-items flow.
Two columns below: main (≈ 2/3) and a right rail (≈ 1/3).

## Notices
none

## Tabs and filters
none. The page is one scroll with stacked cards (no tabs).

## Main content
Main column, cards in order (all white, rounded):
1. **Order header card** — "#<order number>" (bold, large) and date `"MMM DD, YYYY at hh:mm AM"` under it. Then contact block: round avatar, name (bold), email (blue link). Then a 3-column label/value grid with vertical hairlines between columns: row 1 "Currency", "Region", "Sales Channel"; row 2 "Payment" (e.g. Card), "Email", "Phone"; row 3 "Country", "Shipping" (multi-line address, shown as `<name>, <phone>, <city>, <state>, <postcode>, <CITY>, <STATE>, <postcode>, <country>`, i.e. partly duplicated), "Billing" with a blue link "Edit Address" at the right of the label and the value "N/A" when empty. Labels grey, values dark.
2. **Summary** — title "Summary". Items table, headers (not uppercase, normal case, grey): "Items", "Price", "Quantity", "Coupon", "Discount(%)", "Total". Each row: product thumbnail, product name (blue link), "SKU: <sku>", an outlined fulfillment chip (e.g. "Shipped") under the SKU; Price money "$ 0.00"; Quantity "x1"; Coupon "0"; Discount(%) "0"; Total money. Below the rows, a right-aligned totals list: "Subtotal (<n> items)", "Total Discount" shown as "( - ) $ 0.00", "Tax (Custom Computed)", "Total", and "Net Payable" (bold, larger).
3. **Payment** — title "Payment" with a status chip ("Paid") beside it; outlined pill "Payment Details" at the right → navigates to the Payment Details page. Label/value rows (label left, value right-aligned): "Payment Provider" (lowercase raw value, e.g. stripe), "Payment Method", "Payment Type", "Transaction ID", "Captured At" (date format), "Amount" (bold). Hairline. Then "Net Payable" (blue money), "Total Paid" (green money), "Total Pending" (amber money).
4. **Shipping Information** — title with a truck icon (blue). 4 columns with vertical hairlines: "Shipping Method" (N/A), "Delivery Time" (N/A), "Shipping" (money "$0.00", no space), "Shipping Address" (name, city/state/postcode, country on separate lines).
5. **Fulfillment** — title "Fulfillment" with a status chip ("Shipped"); the card body was empty for a shipped order (no tracking, no actions shown).

Right rail cards, in order:
1. Status card: "Order Status" + chip ("Completed"), "Payment Status" + chip ("Paid"), "Fulfillment Status" + chip ("Shipped"), then "Net Payable" bold with money (larger, right).
2. "Tags" — text input "Search tags…" with a paper-plane send icon inside at the right.
3. "Timeline" — text input "Write Internal Notes" with a send icon inside; below a hairline, events: green check-circle icon + green text "#<n> Order placed via Draft Order" and a grey relative time "about 9 hours ago".

## Row actions
Item names link to the product page. Contact email links to the contact. No kebab menu on this page.

## Footer and pagination
none (page ends after the Fulfillment card).

## Empty and loading
Skeleton: grey banner block and 3 grey text bars under the eyebrow while loading.

## What opens on this page
### Payment Details → page `/commerce/2002172/orders/:orderId/payment-details`
Eyebrow "SALES ORDERS · #922 · PAYMENT DETAILS" (the middle crumb shows "…" while loading). Title "Payment Details - #<n>" with a "Paid" chip beside it. Right: filled blue pill "Refresh" (refresh icon) and outlined pill "Back". Cards: (a) label left / value right rows "Payment Provider:", "Payment Method:", "Payment Type:", "Transaction ID:"; (b) two half-width stat cards "Total Amount:" (card icon, blue money) and "Total Paid:" (green check icon, blue money); (c) "Payment Progress" with "100.00% Complete", a full-width green progress bar, "Paid:$ x" left and "Total:$ x" right (no space after the colon); (d) section "Payment History" with table headers (normal case, not uppercase): "Cheque/Bank Ref Number" (blue link), "Payment Method", "Bank Account Name", "Date" (`MMM DD, YYYY`), "Internal Note", "Status" (chip), "Amount" (bold, right); (e) "Refund History" with outlined pill "Initiate Refund" and an uppercase-header table "ID, REFUND TYPE, PAYMENT METHOD, AMOUNT TYPE, STATUS, AMOUNT, REASON, NOTE, DATE", empty text "No Refunds Found", footer "Rows per page: 10 · 0-0 of 0"; (f) "Charge Back History" with uppercase headers "ID, AMOUNT TYPE, STATUS, AMOUNT, REASON, DATE", empty text "No Charge Backs Found", same footer. Screenshot: order-detail--payment-details.jpg.

### Initiate Refund → dialog "Refund" (centre, ~370 wide)
Title "Refund", ✕. Fields: "Refund Amount*" (text, prefilled with the paid amount, helper "Refundable amount: <n>"), "Select Refund type*" (select, default "Payment Gateway"), "Reason for Refund*" (select, empty), "Note" (textarea). Buttons: "Cancel" (text-style), "Process Refund" (filled blue pill). Closed with Cancel; nothing submitted. Screenshot: order-detail--refund-dialog.jpg.

## Odd things
- The "return" button is lowercase and is really a back button.
- The displayed order number and the URL id are different numbers.
- Shipping address text repeats city/state/postcode twice (once in mixed case, once upper case).
- The Fulfillment card is empty for a shipped order.
- Raw lowercase provider value "stripe" next to the title-case "Stripe".
- Money formats differ: "$ 111.20" (with space) and "$0.00" in Shipping (no space).
- "Edit Address" (Billing) was not opened.

## Deviations
- Refund dialog: live opens it from Payment Details › "Initiate Refund" (a page not rebuilt yet); here it opens over the order page when the address carries `?dialog=refund`. No control was added for it.
- Refund dialog: "Select Refund type" lists only "Payment Gateway" and "Reason for Refund" has no options (neither list was opened live); "Process Refund" only closes the dialog.
- "Payment Details" goes to its live path, which shows "Not rebuilt yet".
- Product thumbnails: a placeholder image mark (the sample products have no photos).
- Summary's items: a plain `v-data-table` inside the Summary card, not `CurTable` (a card of its own, with no place under its rows for the totals).
- Order card and Shipping Information: the vertical hairlines between the fact columns are dropped.
- "Edit Address", and the send icons in Tags and Timeline, keep their look and do nothing (not opened live).
- Loading skeleton: not built.
- No `order-detail--payment-details` shot: the Payment Details page is not rebuilt (it lands on "Not rebuilt yet").
