# Draft Order details

- **Live path:** `/commerce/2002172/orders/draft/:id` (the id is the draft number, e.g. `/94`)
- **Reached from:** Commerce › Draft Orders › the blue draft number (or kebab › Edit)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: draft-order-detail.jpg, draft-order-detail--2.jpg, draft-order-detail--add-shipping.jpg, draft-order-detail--add-discount.jpg, draft-order-detail--add-gift-card.jpg
- **Older record:** `draft-orders.md` (list) and `draft-order-new.md` (same page without a draft)
- **Generation:** new layout. Browser tab title "Edit Draft Order".

## Top of page
- Eyebrow: "DRAFT ORDERS · #<draft number>" (painted uppercase)
- Title: "Draft Order details"
- Actions, right: "Delete" — filled blue pill (primary), no icon. NOT pressed.

## Notices
Same info strip as the new page: "To convert this draft order into a sales order, please ensure a customer, shipping method, sales channel, and at least one item are selected." (still shown on a draft that has a customer and items).

## Tabs and filters
none

## Main content
Same cards as `draft-order-new.md`, now filled:
1. "Contact" card: search select "Search existing contact" + "OR" + "+ Create New contact" (to change the draft's contact).
2. Draft card: "#<draft number>" bold, date "MMM DD, YYYY at hh:mm AM" under it; avatar; contact name bold; email (blue link). Grid: "Currency" <code> · "Region" <name> · "Sales Channel" <name> with a blue link "Edit Sales Channel" at the right; "Email" <email> · "Phone" <number> · "Country" <name>; "Shipping Address" with blue link "Edit Address" and the address text (one line, repeats city/state/postcode) · "Billing Address" with blue link "Add Address" and "N/A" when empty.
3. "Order Line" card: sub "Add Products to the order", product search select, "OR", "+ Add Custom Items". Inside it a nested rounded card "Items for the Order" with an outlined pill "Recompute Cart" at the right.
   Table (headers normal case, not uppercase):
   | # | Header | Cell |
   |---|---|---|
   | 1 | (checkbox) | select-all in header; one per row |
   | 2 | Products | product thumbnail, blue product name link, "SKU: <sku>" small |
   | 3 | Quantity | editable number field (outlined, right aligned) |
   | 4 | Unit Price | editable number field "2899.00" style |
   | 5 | Discount Amount | editable number field "0.00" |
   | 6 | Discount % | editable number field "0.00" with a "%" suffix |
   | 7 | Total | money "$ 0.00" |
   | 8 | (none) | trash icon button |
   Below, on a grey panel, label/amount rows (amounts right aligned, money "$ 0.00"): "Subtotal (1 Items)", "Add Shipping" (blue link) , "Shipping Tax", "Add Discount" (blue link), "Tax (Custom Computed)", "Add Gift Card" (blue link), then bold "Total".
   Odd: the Total showed $ 0.00 although items and tax rows had amounts.
Footer row: "Back" (outlined pill), "Mark as Paid" (grey disabled), "Generate Payment Link" (grey disabled, link icon).

## Row actions
Product name is a blue link; trash removes the line (not pressed); the three money/qty fields are editable in place (not touched).

## What opens on this page
### "Add Shipping" → dialog "Add Shipping"
Centre dialog, ✕. Radio list: "Shipping Rates" (selected) with, under it, bold centred text "No shipping methods are available for this order. Check the services turned on in your Shipping settings."; "Custom Price"; "Free Shipping". Footer right: "Cancel" (text), "Apply" (filled blue pill). Screenshot: draft-order-detail--add-shipping.jpg.
### "Add Discount" → dialog "Apply Discount"
Title, sub "Select Discount Code"; while loading three grey skeleton lines. List of radio rows, each two lines: name bold ("10% Off") and code small ("10OFF"). Footer: "Cancel" (text) only. Screenshot: draft-order-detail--add-discount.jpg.
### "Add Gift Card" → dialog "Gift Card"
Title "Gift Card", sub "Add Gift Card"; one outlined text field with no label or placeholder; footer "Cancel" (text), "Apply" (filled blue pill). Screenshot: draft-order-detail--add-gift-card.jpg.
### "+ Create New contact", "+ Add Custom Items", contact and product selects
Same as `draft-order-new.md`.
### "Edit Sales Channel", "Edit Address", "Add Address", "Delete"
Not opened.

## Odd things
- Escape does not close the dialogs; use Cancel.
- Delete is the single filled-blue button in the header, Back sits in the footer.
- The notice about converting stays visible on a complete draft; the two payment buttons stay disabled (the draft shows no shipping method).

## Deviations
- Sample draft from the Draft Orders list (first row, id 9476); its contact, address and a catalogue product (Boltline S2) stand in for live's, in USD, so the account totals differ from live's. Total stays $ 0.00 as live's does.
- Items table is a plain `v-table` inside a nested card (no pinned header, no `CurTable`: it holds editable fields and has no footer).
- "Edit Sales Channel", "Edit Address", "Add Address", "Delete", "Recompute Cart" do nothing. Apply Discount applies and closes on picking a code (live shows the code list only). Add Shipping's Apply and the gift card's Apply close the dialog.
- Contact search, Create New contact and Custom Items: as in `draft-order-new.md`.
