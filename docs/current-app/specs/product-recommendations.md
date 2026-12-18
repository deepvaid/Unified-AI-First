# Product Recommendations

- **Live path:** `/accounts/2002172/product_recommendations` (tabs: `/product_recommendations/product_feeds`, `/product_recommendations/product_feed_templates`, `/product_feed_templates/new`)
- **Reached from:** left menu › Products › Product Recommendations
- **Captured:** 2026-12-16 · window 1728×887 (screenshots scaled) · screenshots: product-recommendations.jpg, --source-select, --row-menu, --edit-drawer, --feeds-tab, --new-feed-drawer, --templates-tab, --new-template-page
- **Older record:** `docs/rebuild/product-recommendations/AUDIT.md` (August, other account). Changed: three tabs now; page uses the eyebrow.
- **Generation:** new layout (eyebrow, pill buttons, "RECORDS" meta under card title)

## Top of page
- Eyebrow: "MY PRODUCT RECOMMENDATIONS" (plain text, painted uppercase)
- Title: "Product Recommendations" (no count)
- No actions beside the title.

## Notices
- Catalog tab: yellow info strip (info icon), left of the toolbar: "Import Product Catalog to create or update existing products. Products with incomplete information will not be included in product recommendations." + link "Learn more about Product Catalog." Not dismissible.
- Feeds tab: yellow info strip: "Without importing a product catalog, product recommendations will not be generated." Not dismissible.

## Tabs and filters
- Underline tabs, DOM text uppercase (buttons): "PRODUCT CATALOG" (default), "PRODUCT FEEDS", "PRODUCT FEED TEMPLATES". No counts. Each changes the URL.
- Catalog tab, right of the notice: outlined select, value "All", caption under it "Select Source" (list shows "Loading…" then "All"); filled blue pill "IMPORT PRODUCT CATALOG" (uppercase, DOM uppercase). NOT pressed.
- Templates tab, top right: outlined select "Active Product Feed Templates" (chevron) + filled blue pill "New Product Feed Template".
- Feeds tab, top right: filled blue pill "New Product Feed".

## Main content
White rounded card, title + meta under it.
**Product Catalog** card: "PRODUCT CATALOG" / "17 RECORDS".
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Item ID | uppercase | text (sku-like) | no | start |
| 2 | (none) | — | 40px image thumbnail (placeholder icon when empty) | no | start |
| 3 | Name | uppercase | text, wraps | no | start |
| 4 | Price | uppercase | money "$0.00" (no space) | no | end |
| 5 | Created At | uppercase | date "MMM DD, YYYY at hh:mm AM" | no | start |
| 6 | Updated At | uppercase | same | no | start |
| 7 | Actions | uppercase | kebab icon | no | center |

**Product Feeds** card: "PRODUCT FEEDS" / "0 RECORDS"; columns Name, Metric, Created At, Updated At, Actions; empty row "No records found".
**Product Feed Templates** card: "PRODUCT FEED TEMPLATES" / "0 RECORDS"; columns Name, Block Layout (with info icon), Created At, Updated At, Actions; empty "No records found".

## Row actions
Kebab (Catalog rows) opens a small menu with one item: "Edit Product" (pencil icon). Row hover = light grey fill. Rows are not clickable.

## Footer and pagination
Inside card, right: "Rows per page:" select "10" · "1-10 of 17" · "‹" "›". Empty tabs: "0-0 of 0", arrows disabled.

## Empty and loading
Feeds and Templates tabs empty ("No records found"). Page switching shows a spinner/blank for a few seconds; the sidebar may collapse to a rail while loading.

## What opens on this page
### Source select → list
"Loading…" then "All". Screenshot --source-select.
### Edit Product → right drawer (~480 wide, scrim)
Title "Edit Product", ✕. Yellow info strip: "You are about to edit your product catalog. If you make any changes, then be aware that any edits you make will be overwritten at the next catalog sync." Read-only "Item ID" and "Source" label/value lines. Fields (outlined, floating label): "Name *", "Price *", "Image URL", "Store URL *", "Category" (select; hint "Choose a category from the list."), "Description" (textarea). Footer: "Cancel" (outlined pill), "Save" (filled, disabled until valid). Validation text "Name is required". A red toast "Internal Server Error" appeared bottom-right when it opened (seen once). Screenshot --edit-drawer.
### New Product Feed → right drawer
Title "New Product Feed", ✕. Link "Want to learn more about Product Feeds?". "Product Feed Name *". Three switches, on by default: "Active products only", "In Stock products only", "Approved for Webstore products only". Selects: "Source *", "Store Name *", "Brand". Section "FILTER CATEGORIES" radios: "Show all categories" (default), "Limit to specific categories", "Exclude specific categories". Section "RECOMMENDATIONS TYPE": select "Best Sellers" with a "Last 5 days" select. "SORT BY" select: Random, Price Low to High, Price High to Low. Footer "Cancel", "Create". Screenshot --new-feed-drawer.
### New Product Feed Template → page `/product_recommendations/product_feed_templates/new`
Eyebrow "MY PRODUCT RECOMMENDATIONS · NEW PRODUCT FEED TEMPLATE", title "New Product Feed Template", top right "Cancel" (outlined) and "Save" (filled black). Left: toggle "Preview Products" (info icon), device icons (desktop, mobile), preview of three product cards showing `{{products[0].name}}`, `${{products[0].price}}` and a black "BUY NOW" button; a Merchandising Cloud upsell block below ("Unlock the full power of Merchandising Cloud", four benefit paragraphs: "Boost sales with personalized recommendations", "Save time with automation", "Unlock smart filtering", "Customize to your brand"; button "Book a Demo", not pressed). Right panel: "Product Feed Template Name *"; "Choose a method of adding products:" two toggle buttons "Product Feed" / "Manual Selection"; select "Product Feed *"; "BLOCK LAYOUT" with steppers "Rows" (1) and "Columns" (3); "PRODUCT LAYOUT" checkboxes "Include Product Image", "Include Product Name", "Include Product Price", "Include Button"; "BUTTON STYLING": "Text", "Text Color", "Background Color". Screenshot --new-template-page.

## Odd things
- Tab labels and the Import button are real uppercase DOM text.
- Sidebar collapses to icons on the Feeds/Templates tabs while loading.
- Price shows "$0.00" for every product.
- The "Edit Product" drawer is mounted (hidden) in the DOM on every tab.

## Deviations
- Tabs switch in place (live changes the URL per tab).
- "Internal Server Error" toast on the Edit drawer (seen once) left out.
- New template page: the four Merchandising Cloud benefit paragraphs show their headings only (body text not in the spec); Text / Text Color / Background Color start empty; the preview toggle only toggles.
- Import Product Catalog, Book a Demo, Learn more links do nothing; Save and Cancel on the template page return to the list.
