# Purchasable Gift Cards

- **Live path:** `/commerce/2002172/gift-cards/Purchasable` redirects to `/commerce/2002172/products?filters=…&page=1` (the Products list filtered by "Is giftcard: Yes")
- **Reached from:** left menu › Retail › Promos & Coupons › Purchasable Gift Cards
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: purchasable-gift-cards.jpg (no other states: the browser session ended before the filter drawer was opened)
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "PRODUCTS" (painted uppercase)
- Title: "Products"
- Actions, right, pills: "Filter" (outlined, filter icon, blue count badge "1" on its corner), "Export" (outlined; not pressed), "Import" (outlined, chevron-down, opens a menu; not opened), an icon-only outlined pill (list icon), "New Product" (filled blue).

## Notices
none

## Tabs and filters
Tab row: "All" (selected), "Add filter +". Under the card title: "Filter by:" + blue chip "Is giftcard: Yes" with ✕ + "Clear" link.

## Main content
Card title "All products", meta "1 RECORD".
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | uppercase | product image + blue link name, grey "<n> variants" below | no | start |
| 2 | SKU | uppercase | text | no | start |
| 3 | Stock | uppercase | outlined chip "In Stock" (green) | no | start |
| 4 | Price | uppercase | money "$50.00" | no | end |
| 5 | Categories | uppercase | "N/A" when none | no | start |
| 6 | Status | uppercase | outlined chip "Published" (green) | no | start |
| 7 | Actions | uppercase | kebab | no | center |

## Row actions
Name is a blue link to the product. Kebab menu not opened.

## Footer and pagination
"Rows per page:" select "10" · "1-1 of 1" · "‹" "›" (both disabled).

## Empty and loading
Account has one gift card product.

## What opens on this page
Filter drawer (seen in the page text only, not screenshotted): title "Filters"; fields "Product Status", "Product Collection", "Product Type", "Brand", "Sales Channel", "Min Price", "Max Price", a switch "Kitted Product" with "True", a "Gift Card Product" control; buttons "Cancel", "Apply", "Save Filter".

## Odd things
- There is no Purchasable Gift Cards page: the menu item opens the Products list with a hidden gift card filter, and the eyebrow and title say "Products".
- The filter chip is the only sign you are looking at gift cards.

## Deviations
- The address is replaced with Products + `?is_giftcard=yes`; Products applies "Is giftcard: Yes" on load (chip, count 1, "Clear").
- The demo catalogue has no gift card, so Products lists one sample "Village Gift Card" ($50.00) only under that filter. The drawer's "Gift Card Product" select is wired to the same filter.
- The filter drawer was never screenshotted live; the existing Products drawer is reused.
