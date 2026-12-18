# Product editor

- **Live path:** `/commerce/2002172/products/:productId` (no `/edit` segment; tab title "Maropost - Product Edit")
- **Reached from:** Products list › click a product title
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: product-editor.jpg, product-editor--2.jpg, product-editor--3.jpg, product-editor--4.jpg, product-editor--organise-dialog.jpg, product-editor--custom-fields.jpg, product-editor--sales-channels.jpg, product-editor--attributes.jpg, product-editor--images.jpg
- **Older record:** none
- **Generation:** new layout. Single scrolling page, **no tabs**; two columns (main ~65%, side ~30%). The title row becomes a sticky bar with Cancel / Save on scroll.

## Top of page
- Eyebrow: "PRODUCTS · PRODUCT DETAILS" (plain text, uppercase)
- Title: the product name (large, bold)
- Actions, right: "Cancel" (text button) · "Save" (filled blue pill). Not pressed.

## Notices
none

## Tabs and filters
none.

## Main content
### Main column, in order (white rounded cards)
1. **General Information** — sub "To start selling, all you need is a name and a price." Fields: "Title*" (outlined, floating label, half width) and "SKU" (half width); "Subtitle" (full width); "Description" label then rich-text editor: toolbar undo, redo, "Paragraph" block select, Bold, Italic, Underline, Strikethrough, highlight (with chevron), quote, link, a button-insert icon, image, table (chevron), font-size, line-height, text colour, align (chevron), overflow ⋮. Editor body ~130px tall. Then switch "Discountable" (off) with text "When unchecked, promotions will not apply to this product. Staff can still apply manual discounts with no limit."
2. **Media** — outlined "Edit" button top right (pencil icon). Text "Please note the suggested file size is upto 20MB and the expected extensions are: PNG, JPG, GIF, JPEG, WEBP." Dashed drop area: first image large with star (primary) and number badge "1", remove ✕, filename caption on hover; further thumbnails numbered; a grey "+" tile to add.
3. **Variants** (section heading, grey band) — switch "Yes, this is a product with variants" with help "When unchecked, we will create a default variant for you". (Not toggled.)
4. **Inventory** — fields "EAN (Barcode)", "UPC (Barcode)" (two columns), "Barcode" (half). Switch "Manage inventory" (on) "When checked Maropost Commerce Cloud will regulate inventory when orders, returns and manual reservations are made." Switch "Allow backorders" (off) "When checked the product will be available for purchase despite the product being sold out". Sub-heading "Stock" with ⋮ menu (not opened); table columns "Location", "Quantity", one row per location.
5. **SEO Settings** — search-result preview (store name, URL "Storefront-Product-URL/<handle>", blue title); fields "Title", "Meta Description", "URL handle" (prefix "/"), "OG Title", "OG Description".
6. **Custom Fields** — "Edit to add more custom fields to this product", pencil icon at right.
### Side column, in order
1. **Product Status** — select, value "Published".
2. **Sales channels & templates** — pencil icon; row with expander chevron, channel icon, name, small chip with the channel code, eye icon at right.
3. **Attributes** (ⓘ icon) — pencil icon; label-only rows: "Height", "Width", "Length", "Weight" (right: "Missing weight may affect checkout rates."), "MID Code", "HS Code", "Country of Origin".
4. **Pricing** — fields "Cost Price" (with ⓘ icon at right), "Price AUD" (currency code in label).
5. **Organise** — pencil icon; label-only rows: "Tax Category", "Material", "Brand", "Tags", "Collections", "Categories".

## Row actions
n/a.

## Footer and pagination
none; page ends after Custom Fields.

## Empty and loading
Fields empty when no value; label-only rows in the side cards show nothing to the right when unset.

## What opens on this page
### Sales channels pencil → dialog "Edit Sales Channels" (product-editor--sales-channels.jpg)
✕. Text "Check a channel to include it. When checked, you can set a theme and storefront template for that channel." Table: header checkbox + "Sales channel", "Theme", "Template"; row: checkbox + channel name, select "Select theme", select (template, empty). Footer: "Cancel", "Save" (filled). Shows a spinner for ~3 s before rows load.
### Attributes pencil → dialog "Edit Attributes" (product-editor--attributes.jpg)
✕. Fields: "Width", "Length", "Height", "Weight" (note the order differs from the card); section heading "Customs"; "MID Code", "HS Code", select "Country of Origin". Footer "Cancel", "Save".
### Organise pencil → dialog "Edit Organisation" (product-editor--organise-dialog.jpg)
✕. Selects "Tax Category", "Brand", "Collection", "Category"; text fields "Material", "Tags". Footer "Cancel", "Save". Escape does not close it; Cancel does.
### Custom Fields pencil → dialog "Custom Fields" (product-editor--custom-fields.jpg)
Empty state: ⓘ icon (amber), "No custom fields available", "You haven't created any custom fields yet. Click below to add your first custom field and start collecting additional information.", filled "Create Custom Field", text "Cancel".
### Media "Edit" → full-screen dialog "Images" (product-editor--images.jpg)
Header "Images" with "Cancel" (outlined) and "Save" (filled) at top right. Table: "Image", "Image Title" (editable field), "Alt Text" (editable field), "Format", "Size" ("W X H, size"), "Media Type", "Published" (date "MMM DD, YYYY"), "Action" (trash icon).
### Not opened
Variants switch (would alter the form), Stock ⋮ menu, Product Status select options, "Tags"/"Brand" selects inside dialogs.

## Odd things
- The path has no `/edit`; the tab title says "Product Edit" while the eyebrow says "PRODUCT DETAILS".
- Field labels sit inside the outline (floating) on this page.
- Side card row labels are plain text with no values shown at rest; values only appear after editing in the dialogs.
- Attribute order differs between the card (Height, Width, Length, Weight) and its dialog (Width, Length, Height, Weight).
- Switch labels are bold with the helper line below; "Manage inventory" label is smaller than "Discountable".
- Escape does not dismiss the dialogs.

## Deviations
- **Media drop area left out** (no design-system match): the dashed area with the image tiles (star and number badges, remove ✕, filename caption, the grey "+" tile). `ProductMediaField` carries its own label, hint copy and "Main" chip, so it would add wording live lacks. The card keeps its heading, note and Edit button.
- Images dialog: thumbnails drawn as an image icon (the sample data has no product photos); MpDialog adds a ✕ after Cancel and Save.
- Custom Fields dialog: MpDialog adds a ✕ (live has none). Create Custom Field does nothing (its target was not captured).
- Description editor: MpRichTextArea's toolbar (Bold, Italic, Underline, bulleted and numbered lists, Link, Quote) in place of live's (undo, redo, Paragraph select, strikethrough, highlight, button, image, table, font size, line height, text colour, align, ⋮).
- The title row does not become a sticky bar on scroll (the content frame's `overflow: hidden` stops `position: sticky`).
- Field labels: floating inside the outline → the design system's static top label.
- Attributes ⓘ: after the title → before it (MpSectionHeader's leading icon).
- Variants: grey band → a card like the others, heading above it as live.
- Stock table: CurTable's own card, inside the Inventory card. Its ⋮, and the sales channel row's chevron and eye, keep their look and open nothing (not captured).
- Sales Channels dialog: lg width (live is about 760); the ~3 s loading spinner is not reproduced.
- Product Status offers Published and Draft (live's options were not captured).
- What Attributes and Organise save shows on their rows for the visit.
- Sample data: the product is `CATALOGUE[id - 7001]` (unknown id → the first); stock locations are the Inventory replica's four; tax categories, collections, themes and templates are fictional.
