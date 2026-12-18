# Payment Details (order)

- **Live path:** `/commerce/2002172/orders/:orderId/payment-details` (becomes `?page=1`)
- **Reached from:** Sales Orders › order › Payment card › "Payment Details"
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: payment-details.jpg, payment-details--2.jpg, payment-details--refund-dialog.jpg, payment-details--refund-type.jpg, payment-details--refund-reason.jpg
- **Older record:** the page is already described in `order-detail.md` ("Payment Details" and "Initiate Refund"); this spec adds casing, the sticky header and the select options.
- **Generation:** new layout. Browser tab title "Order Payment Details".

## Top of page
- Eyebrow: "SALES ORDERS · #<order number> · PAYMENT DETAILS" (painted uppercase)
- Title: "Payment Details - #<order number>" with a small green outlined chip "Paid" beside it.
- Actions, right: "Refresh" — filled blue pill, refresh icon at left; "Back" — outlined pill.

## Notices
none

## Tabs and filters
none

## Main content
1. Card with four label/value rows, labels left ("Payment Provider:", "Payment Method:", "Payment Type:", "Transaction ID:"), values right-aligned (provider and method text, transaction id as text).
2. Two half-width stat cards: "Total Amount:" with a card icon (blue) and money "$ 0.00" blue bold; "Total Paid:" with a green check-circle icon and money blue bold.
3. Card "Payment Progress": "100.00% Complete" at the right of the title, full-width green bar, then "Paid:$ 0.00" left and "Total:$ 0.00" right (no space after the colon).
4. Section heading "Payment History" (outside a card title, bold) over a card with table headers in normal case, not uppercase: "Cheque/Bank Ref Number", "Payment Method", "Bank Account Name", "Date", "Internal Note", "Status", "Amount". Cells: reference text, provider name, "N/A", date "MMM DD, YYYY", "N/A", status text/chip "Paid", money.
5. Section "Refund History", right: "Initiate Refund" — filled blue pill with a hand-money icon. Table headers painted uppercase (DOM "ID", "Refund Type", …): "ID", "REFUND TYPE", "PAYMENT METHOD", "AMOUNT TYPE", "STATUS", "AMOUNT", "REASON", "NOTE", "DATE". Empty state: round blue card icon and bold "No Refunds Found". Footer "Rows per page: 10 · 0-0 of 0".
6. Section "Charge Back History": headers "ID", "AMOUNT TYPE", "STATUS", "AMOUNT", "REASON", "DATE" (down arrow = sorted). Empty: card icon and "No Charge Backs Found". Same footer.

## Row actions
none (no rows in refund and charge back tables on the sample order)

## Footer and pagination
Each of the two lower tables has "Rows per page:" select "10", "0-0 of 0", disabled "‹" "›".

## What opens on this page
### "Initiate Refund" → dialog "Refund"
When scrolled, the "Refund History" title and "Initiate Refund" button stay pinned at the top in a white sticky band. Dialog ~540 wide, title "Refund" (large bold), ✕. Fields (outlined, floating label): "Refund Amount*" prefilled with the refundable total, helper under it "Refundable amount: <amount>" (small grey); select "Select Refund type*" default "Payment Gateway" (options in order: "Manual", "Payment Gateway"); select "Reason for Refund*" empty (options: "Other", "Promotion/Discount Adjustment", "Order Cancelled Before Shipment", "Product Returned Successfully"); multi-line field "Note". Footer right: "Cancel" (text), "Process Refund" (filled blue pill). NOT pressed; closed with Cancel. Screenshots: payment-details--refund-dialog.jpg, --refund-type.jpg, --refund-reason.jpg.

## Odd things
- Order-detail's own spec calls this "not rebuilt" earlier; this live page is a full screen.
- Mixed header casing: the Payment History headers are normal case, the refund and charge back headers are uppercase.
- "Paid:$ x" and "Total:$ x" have no space after the colon.
- The refund amount is prefilled with the full refundable amount.

## Deviations
- Sticky "Refund History" band on scroll: not drawn (`.mp-content-frame` clips sticky); the section header scrolls.
- Transaction id, provider and method are generated placeholders; nothing is refunded (Process Refund closes the dialog).
