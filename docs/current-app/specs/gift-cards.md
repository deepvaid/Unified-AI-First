# Gift Cards

- **Live path:** `/commerce/2002172/gift-cards` (becomes `?page=1`); create card `/commerce/2002172/gift-cards/create`; create product `/commerce/2002172/gift-cards/products/new?from=gift_cards`
- **Reached from:** left menu › Commerce › Gift Cards
- **Captured:** 2026-12-15 · window 1728×831 (screenshots scaled) · screenshots: gift-cards.jpg, gift-cards--create-gift-card.jpg, gift-cards--view-products.jpg, gift-cards--add-product.jpg
- **Older record:** `docs/uat-parity/commerce-flow-specs.md`
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "GIFT CARDS" (plain, painted uppercase)
- Title: "Gift Cards" (no count)
- Actions, right, in order, all pills: "View gift card products" — outlined, grey text → navigates to Products with the filter chip "Is giftcard: Yes" (see gift-cards--view-products.jpg: list page titled "Products", chip row, 1 record); "Add gift card product" — filled blue → navigates to the create-product page; "Create gift card" — filled blue → navigates to the create-card page.

## Notices
none

## Tabs and filters
none (no tabs, search or filter)

## Main content
One rounded card, title "Issued gift cards" (sentence case, unlike other titles), meta "13 RECORDS" (painted uppercase).

| # | Header (verbatim DOM) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Code Ending | uppercase | grey square image placeholder icon + code ending (4 characters, blue link) | no | start |
| 2 | Contact | uppercase | email as blue link, or plain "N/A" | no | start |
| 3 | Recipient | uppercase | email as plain text, or "N/A" (long values wrap mid-word) | no | start |
| 4 | Status | uppercase | outlined green chip "Published" | no | start |
| 5 | Initial Balance | uppercase | money "$ 0.00" with thousands comma | no | end |
| 6 | Current Balance | uppercase | money | no | end |
| 7 | Date Created | uppercase | date "MMM DD, YYYY at hh:mm AM"; down arrow = sorted descending | yes | start |

No actions column and no kebab.

## Row actions
Code link opens the gift card (not opened). Contact email links to the contact.

## Footer and pagination
"Rows per page:" "10", "1-10 of 13", arrows.

## Empty and loading
Not seen (13 cards). ~15 s load.

## What opens on this page
### Create gift card → page "Create Gift Card"
Eyebrow "GIFT CARDS · CREATE", title "Create Gift Card", right "Cancel" (text) and "Save" (filled blue pill). Left cards: "General Information" (field "Initial Value*" with "$" prefix, field "Gift Card Message"); "Contact" (search select "Search existing contact" + "OR" + outlined pill "+ Create new contact"); "Expiration Date" ("Countries have different laws for gift card expiry dates. Check the laws for your country before changing this date." and date field "Expires on" showing "No expiration" with calendar icon). Right cards: "Gift Card Status" (select, default "Published"); "Sales Channels *" with round "+" button, text "Define which sales channels this gift card is applicable for redeem. This gift card will be applicable only for those sales channels." and red "Select at least one sales channel"; "Image" ("Add image of your gift card.", dashed drop zone "Drag and drop image here / or" + button "Choose file", note "JPG, PNG, GIF, WebP up to 20MB each"). Screenshot: gift-cards--create-gift-card.jpg.
### Add gift card product → page "Create gift card product"
Eyebrow "GIFT CARDS · CREATE GIFT CARD PRODUCT", title "Create gift card product" (sentence case), right "Cancel" / "Save". Left: card "Gift card product" ("Add the information customers will see when purchasing this gift card.", fields "Title*", "Subtitle", rich-text "Description" with a full toolbar); a switch "Discountable" ("When unchecked discounts will not be applied to this product."); "Denominations*" ("Add the values customers can choose when purchasing this gift card.", amount field with "AUD" and button "Add Denominations"); "Media" (drop zone "Drag and Drop / or / Add Media", note about 20MB and PNG, JPG, GIF, JPEG, WEBP); "SEO Settings" ("Title", "Meta Description", "URL handle*" prefixed "/"); "Custom Fields" ("Edit to add more custom fields to this product"). Right: "Product Status" (select, default "Draft"); "Sales channels & templates" with "+" ("No sales channels selected. Click edit to assign channels and templates."); "Organise" with pencil icon and rows "Tax Category", "Material", "Brand", "Tags", "Collections", "Categories". Screenshot: gift-cards--add-product.jpg. Nothing was entered or saved.

## Odd things
- "Gift card" is lower-case in "Add gift card product" / "Create gift card" while other buttons use Title Case ("New Promotion").
- Card title "Issued gift cards" is sentence case.
- Three header buttons, two of them filled blue side by side.
- "View gift card products" leaves Gift Cards for the Products module.
- Contact and Recipient show the same email in most rows.

## Deviations
- Create Gift Card and Create gift card product are pages in live, not dialogs: not built; the buttons link to them. "View gift card products" links to `/products?filter=is_giftcard` (the exact live query is not known).
- Code-ending image placeholder drawn as a `v-avatar` with the `image` icon.
- Sample codes, contacts and balances are fictional.
