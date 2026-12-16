# Products

- **Live path:** `/commerce/2002172/products?page=1`
- **Reached from:** left menu › Products (page title "Maropost - Product")
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: products.jpg, products--filter.jpg, products--import-menu.jpg, products--import-logs.jpg, products--row-menu.jpg, products--views.jpg, products--new-menu.jpg
- **Older record:** `docs/rebuild/products-list/AUDIT.md` (not compared line by line)
- **Generation:** new layout (eyebrow, pill buttons, sentence-case buttons). Table headers painted uppercase.

## Top of page
- Eyebrow: "PRODUCTS" (plain text, DOM text "Products" painted uppercase on the eyebrow)
- Title: "Products"
- Actions, right side, in order: "Filter" (outlined pill, filter icon → right drawer) · "Export" (outlined pill) · "Import" (outlined pill, chevron-down → menu) · icon-only list button (outlined pill, list icon → opens the Import Logs page) · "New Product" (filled blue pill → menu)

## Notices
none

## Tabs and filters
- Tab strip: "All" (selected, underlined blue) then "Add filter +" (opens "Custom Views" popover). No counts.
- Filter drawer (see below).

## Main content
Table inside a white rounded card. Card title "All products", meta "16 RECORDS" (uppercase). No select-all column visible; a row checkbox appears on hover at the far left.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | thumbnail 28px + title (blue link) ; second line "9 variants" muted when variants exist | no arrows seen | left |
| 2 | "SKU" | uppercase | text | no | left |
| 3 | "Stock" | uppercase | outlined chip "In Stock" (green outline) | no | left |
| 4 | "Price" | uppercase | money "$ 100.00" ("$1,199.00" with thousands) | no | right |
| 5 | "Categories" | uppercase | text, "N/A" when none, else category name | no | left |
| 6 | "Status" | uppercase | outlined chip "Published" (green) | no | left |
| 7 | "Actions" | uppercase | kebab icon | – | right |

## Row actions
Row click on the title link opens the product editor (`product-editor`). Kebab menu: "Edit", "Delete" (icons, both greyed in the capture, Delete last).

## Footer and pagination
"Rows per page:" select (10) · "1-10 of 16" · prev/next chevrons.

## Empty and loading
Spinner centred while loading. Empty text not seen (account has data).

## What opens on this page
### Filter → right drawer (products--filter.jpg)
Title "Filters", ✕ at right. Fields in order (all outlined selects, no label above, label inside): "Product Status", "Product Collection", "Product Type", "Brand", "Sales Channel"; two text fields side by side "Min Price", "Max Price"; selects "Kitted Product", "Gift Card Product". Footer buttons: "Cancel" (outlined), "Apply" (filled), "Save Filter" (filled).
### Import → menu (products--import-menu.jpg)
Items: "Import FTP", "Upload File".
### List icon button → page
Navigates to `/commerce/2002172/products/import`: eyebrow "PRODUCTS · IMPORT LOGS", title "Import Logs", button "+ New Import" (outlined, chevron). Card "Import Logs", "0 RECORDS", columns "#ID", "File Reference", "Status", "Total Jobs", "Completed Jobs", "Created At" (sorted desc arrow), "Error Report"; "Rows per page: 10", "0-0 of 0". (products--import-logs.jpg, captured while loading.)
### Add filter + → popover "Custom Views" (products--views.jpg)
Title "Custom Views", sub "Customise your view by selecting the sections you need". Checkbox list: "All" (disabled, checked) then saved views (this account has two short-named user views, "Draft only", "Kit Only", one more). Buttons: "Apply" (filled), "Cancel" (outlined), "+ New" (outlined).
### New Product → menu (products--new-menu.jpg)
Items: "New Product", "New Kit".
### Row kebab → menu (products--row-menu.jpg)
"Edit", "Delete".

## Odd things
- The icon-only list button has no label or tooltip and leads to Import Logs.
- Both "Import" and the icon lead to import functions; "Import" is a menu, the icon a link.
- Casing: buttons are Title/sentence case ("New Product", "Save Filter"); only the table headers and eyebrow are painted uppercase.
- Stored-view names are user-typed and inconsistent in case.

## Deviations

- Rows: the demo business's 40 products (live shows 16); thumbnails are a package icon tile, no pictures.
- Saved views: "Draft only" filters Draft rows, "Kit Only" shows none; "Add filter +" opens Custom Views, "+ New" opens the Filters drawer. Save Filter just applies.
- Export, Import FTP and Upload File keep their look and do nothing.
- Saved views: live's Custom Views list also holds two more short user-named views (one of them "nm"/"mm"-style junk); only "Draft only" and "Kit Only" are drawn.
