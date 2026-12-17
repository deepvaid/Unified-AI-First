# Create gift card product

- **Live path:** `/commerce/2002172/gift-cards/products/new?from=gift_cards`
- **Reached from:** Gift Cards › "Add gift card product" (opened by URL; same path per gift-cards.md)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled) · screenshots: gift-card-product-new.jpg, gift-card-product-new--2.jpg, gift-card-product-new--3.jpg, gift-card-product-new--channels-dialog.jpg, gift-card-product-new--organise-dialog.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "GIFT CARDS · CREATE GIFT CARD PRODUCT" (painted uppercase)
- Title: "Create gift card product" (sentence case, unlike "Create Gift Card")
- Actions, right: "Cancel" (text) · "Save" (filled pill). Both stay pinned in a sticky title bar when scrolled.

## Notices
none

## Tabs and filters
none

## Main content
Two columns.

Left cards:
1. **Gift card product** — "Add the information customers will see when purchasing this gift card."; fields "Title*", "Subtitle"; label "Description" over a rich text editor (toolbar: undo, redo, "Paragraph" block select, bold, italic, underline, strikethrough, highlight with chevron, quote, link, interactive-element, image, table with chevron, font size, line height, text colour, alignment, overflow "⋮"); toggle "Discountable" (off) with text "When unchecked discounts will not be applied to this product." Then divider.
2. **Denominations*** (same card) — "Add the values customers can choose when purchasing this gift card."; field "Amount" with currency "AUD" and a round minus remove button; outlined pill "Add Denominations".
3. **Media** — "Please note the suggested file size is upto 20MB and the expected extensions are: PNG, JPG, GIF, JPEG, WEBP."; dashed drop zone "Drag and Drop / or" with outlined pill "Add Media".
4. **SEO Settings** — fields "Title", "Meta Description", "URL handle*" (prefix "/").
5. **Custom Fields** — "Edit to add more custom fields to this product", pencil icon.

Right cards:
1. **Product Status** — select "Draft" (default).
2. **Sales channels & templates** — "+" icon at right; text "No sales channels selected. Click edit to assign channels and templates."
3. **Organise** — pencil icon; rows (labels only): "Tax Category", "Material", "Brand", "Tags", "Collections", "Categories".

## Row actions
Minus button removes a denomination row.

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### "+" Sales channels & templates → dialog "Edit Sales Channels"
Text "Check a channel to include it. When checked, you can set a theme and storefront template for that channel." Table: header checkbox + "Sales channel", "Theme", "Template"; row checkbox "POS" with selects "Select theme" and a blank template select. Footer "Cancel", "Save". Screenshot: gift-card-product-new--channels-dialog.jpg.
### Pencil Organise → dialog "Organise"
Fields: "Tax Category" (select), "Material" (text), "Brand" (select), "Tags" (text), "Collection" (select), "Category" (select). Footer "Cancel", "Save". Screenshot: gift-card-product-new--organise-dialog.jpg.

## Odd things
- Page asks to confirm leaving ("Leave site?") even with nothing typed.
- Dialog labels say "Collection"/"Category" while the card rows say "Collections"/"Categories".
- Currency "AUD" is plain text next to the amount.

## Deviations
- Description editor uses the design system's rich-text toolbar (bold, italic, underline, lists, link, quote), not live's longer one (block select, strikethrough, highlight, table, font size, colour, alignment).
- Title bar is not sticky (the content frame clips sticky).
- Custom Fields pencil and the "Leave site?" prompt do nothing / are not built.
- Edit Sales Channels is the product editor's dialog, shared read-only.
