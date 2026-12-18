# New Collection (Manual; Automated)

- **Live path:** manual `/commerce/2002172/products/collections/new?type=static`; automated `/commerce/2002172/products/collections/new?type=dynamic`
- **Reached from:** Products › Collections › "New Collection" button › "Manual Collection" or "Automated Collection"
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1568×754) · screenshots: collection-new.jpg, collection-new--2.jpg, collection-new--add-products.jpg, collection-new--status.jpg, collection-new--sales-channels.jpg, collection-new--automated.jpg, collection-new--automated-2.jpg, collection-new--new-menu.jpg
- **Older record:** `docs/rebuild/collections/AUDIT.md` (not compared line by line)
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "PRODUCTS · COLLECTIONS · NEW COLLECTION" (plain text, painted uppercase)
- Title: "New Manual Collection" (automated: "New Automated Collection"). Page scrolls; a compact sticky bar repeats the title with the buttons.
- Actions, right: "Cancel" (text) · "Save" (filled blue pill). Not pressed.

## Notices
none

## Tabs and filters
none

## Main content
Two columns: left about 830px (cards), right about 400px (cards).
### Left column
**Card "General Information"**
- Manual: "Title*" (half width), then "Primary Description" static label + rich-text editor (toolbar: undo, redo, "Paragraph", Bold, Italic, Underline, Strikethrough, Highlight, Block quote, Link, Insert Button, Insert Image, Insert table, Font Size, Font Family, Font Color, Text alignment, and a "more" (three dots) button; shorter than the product editor).
- Automated: "Title*" and a select "Parent Collection" side by side, then the same editor.
**Card "SEO Settings"**: "Title", "Meta Description", "URL handle" (with a leading "/"), "OG Title", "OG Description". Full-width inputs stacked.
**Manual only, card "Products"**: heading, search input "Search", outlined pill "Add Products". Table with select-all checkbox and headers "Name", "SKU", "Status", "Action" (sentence case, not uppercase). Empty text "No data available". Footer "Rows per page:" (10), "0-0 of 0".
**Automated only, card "Conditions"**: heading, outlined pill "+ Add Rule" at right. Line "Products must match:" with radios "All conditions" (selected) and "Any conditions". A grey rule box holding: select "Field" (default "Title"), select "Operator", text input "Text", trash icon button.
### Right column
**Card "Status"**: select, default "Active". Options in order: "Active", "Inactive".
**Card "Sales channels & templates"**: plus icon button at the right of the heading; text "No templates assigned. Click edit to assign channels and templates."
**Card "Collection Image"**: dashed drop zone with upload icon, "Drag and drop image here", "or", filled blue pill "Choose file" (upload icon), caption "JPG, PNG, GIF, WebP up to 20MB each".
**Automated only, card "Preview"** (below the image card): "Found 0 Products", a select placeholder "Select Sales Channel".

## Row actions
none (the product table is empty).

## Footer and pagination
Product table footer as above (manual only).

## Empty and loading
"No data available".

## What opens on this page
### Add Products → dialog (collection-new--add-products.jpg)
Header row with ✕ at the top right. Title "Add Products" at left; at right a pill holding a search icon and a filter (funnel) icon. Card "All products" with "16 RECORDS"; table with a hover checkbox column and headers "Name", "SKU", "Status" (uppercase): thumbnail + blue link (variant count under it), SKU, chip "Published". Footer buttons "Cancel" (text) · "Save" (filled blue pill).
### Status → select menu (collection-new--status.jpg)
"Active", "Inactive".
### Sales channels "+" → dialog (collection-new--sales-channels.jpg)
Title "Edit Sales Channels", ✕. Text "Check a channel to include it. When checked, you can set a theme and storefront template for that channel." Table: header checkbox + "Sales channel", "Theme", "Template". One row: checkbox "POS", select "Select theme", select (no label) for the template. Buttons "Cancel" (text) · "Save" (filled blue pill).
### New Collection → menu (collection-new--new-menu.jpg)
"Manual Collection" → `?type=static`; "Automated Collection" → `?type=dynamic`.

## Odd things
- Leaving with typed input raises a "Leave site?" prompt.
- The Products table headers are sentence case where other tables paint uppercase.
- Only the POS channel is offered in the sales channels dialog.

## Deviations
- Page title on a scrolled page: no compact sticky bar repeating it (sticky does not stick in the frame).
- Description editor: `MpRichTextArea` has fewer tools than live's (no Paragraph select, strikethrough, highlight, button, image, table, font, alignment, more).
- Add Products dialog: search and filter are two icon buttons that do nothing; rows show a package icon for the thumbnail; the Products card on the page selects rows without a bulk action, Action holds a remove button.
- "Leave site?" prompt not built. Sales channels dialog is the product editor's (Edit Sales Channels, with Aurora/Lumos themes). Choose file and the "+" Add Rule open nothing further than adding a rule.
