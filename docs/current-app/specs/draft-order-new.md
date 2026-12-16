# New Draft Order

- **Live path:** `/commerce/2002172/orders/draft/new`
- **Reached from:** Commerce › Sales Orders › "New Draft Order" (also Draft Orders › "New Draft Order")
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: draft-order-new.jpg, draft-order-new--2.jpg, draft-order-new--contact-search.jpg, draft-order-new--new-contact-dialog.jpg, draft-order-new--product-search.jpg, draft-order-new--custom-item-dialog.jpg
- **Older record:** `sales-orders.md` recorded the top only; this is the full page.
- **Generation:** new layout (eyebrow, pill buttons). Browser tab title "Create Draft Order".

## Top of page
- Eyebrow: "DRAFT ORDERS · NEW DRAFT ORDER" (plain text, painted uppercase)
- Title: "New Draft Order"
- Actions, right: "Back" — outlined pill, no icon.

## Notices
One info strip above the footer buttons: info icon (circle "i") + "To convert this draft order into a sales order, please ensure a customer, shipping method, sales channel, and at least one item are selected." Pale grey fill, rounded, not dismissible.

## Tabs and filters
none

## Main content
Three white rounded cards, stacked, then the notice and the footer buttons. All on the page background with faint dots.
1. Card "Contact" (bold title): a search select, placeholder "Search existing contact" (search icon left, chevron right, ~600 wide), the word "OR", outlined pill "+ Create New contact" (plus icon).
2. Identity card (no title): round avatar (generic person), name "N/A" (bold). Below, a 3-column label/value grid with vertical hairlines between columns: "Currency" AUD · "Region" Australia · "Sales Channel" POS; "Email" n/a · "Phone" N/A · "Country" Australia; "Shipping Address" (blue link "Add Address" at the right of the label) N/A · "Billing Address" (blue link "Add Address") N/A. Defaults come from the account, not from a contact.
3. Card "Order Line": sub "Add Products to the order"; search select "Search existing products"; "OR"; outlined pill "+ Add Custom Items".
Footer row, left aligned: "Back" (outlined pill), "Mark as Paid" (grey, disabled), "Generate Payment Link" (grey, disabled, link icon at left). NOT pressed.

## Row actions
none

## Footer and pagination
none (footer is the button row above)

## Empty and loading
Page shows the empty form straight away after the app shell loads (~10 s).

## What opens on this page
### Contact search select → menu
Opens with the label "Search existing contact" floated, a text cursor and the text "loading…" (results are async; none typed). Screenshot: draft-order-new--contact-search.jpg.
### "+ Create New contact" → dialog "Add New Contact"
Centre dialog ~540 wide, title bold, ✕ right, hairline under the header and above the footer. Fields (outlined, label inside): "Email*" (full width); "First Name*" and "Last Name" (two columns); phone with a country flag and dial-code select (Australia flag, "+61", chevron) then "Phone"; "Company". Footer right: "Cancel" (text) and "Save" (filled blue pill). Cancelled. Screenshot: draft-order-new--new-contact-dialog.jpg.
### Product search select → menu
Menu with a header row "Products" left and "In Stock" right, then "Loading…". Screenshot: draft-order-new--product-search.jpg.
### "+ Add Custom Items" → dialog "Add Custom Items"
Centre dialog ~360 wide, ✕. Three stacked outlined fields: "Title*", "Price*", "QTY*". Footer: "Cancel" (text), "Save" (filled blue pill). Cancelled. Screenshot: draft-order-new--custom-item-dialog.jpg.
### Add Address links
Not opened (they open an address form on a draft with a contact).

## Odd things
- "Mark as Paid" and "Generate Payment Link" are disabled grey pills until the conditions in the notice are met.
- The identity card shows "N/A" and account defaults before any contact is picked.
- Escape does not close the dialogs on this page; use Cancel.

## Deviations
- Contact and product searches: placeholder and menu text as live ("loading…", "Loading…" under a "Products / In Stock" header); they never return results, so nothing can be picked.
- Add New Contact: the country flag has no component; the dial code is a plain select labelled "Code" (live has no label). Fields carry the design system's top labels, not labels inside the box.
- Custom Items dialog is the design system's small size (440), not 360. Escape closes the dialogs (live's does not).
- The two "Add Address" links do nothing. The notice is an `MpAlert` info block.
