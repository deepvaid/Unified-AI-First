# Product Categories

- **Live path:** `/commerce/2002172/settings/categories` (adds `?page=1`)
- **Reached from:** Settings › Store Setup › Product Categories
- **Captured:** 2026-12-16 · window 1728x887 (shipping-settings tab: 1568x754) · screenshots: settings-product-categories.jpg, --row-menu, --filters, --status-select, --new-drawer, --new-drawer-2
- **Older record:** none
- **Generation:** new layout.

## Top of page
- Breadcrumb "SETTINGS · PRODUCT CATEGORIES" (uppercase). Title "Product Categories".
- Actions, right: "Filter" (outlined pill, funnel icon) → Filters drawer; "New Product Category" (filled blue pill) → Create drawer.

## Notices
none.

## Tabs and filters
No search or tabs; filters only in the drawer.

## Main content
Card "Product Categories", meta "2 RECORDS".
| # | Header | Painted | Cell | Sortable | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | "<category name>" plus a light-blue funnel icon, and under it a small blue uppercase link-style "ROOT" (parent path) | no | left (indented, expander gutter before it) |
| 2 | "Products" | uppercase | number | no | centre |
| 3 | "Status" | uppercase | two outlined green chips: "Active", "Public" | no | centre |
| 4 | "Updated At" | uppercase | date "MMM DD, YYYY at hh:mm AM" | no | left |
| 5 | "Actions" | uppercase | kebab | no | right |

## Row actions
Kebab: "Edit" (pencil), "Delete" (trash).

## Footer and pagination
"Rows per page:" "10", "1-2 of 2", chevrons disabled.

## Empty and loading
Not seen.

## What opens on this page
### Filter → drawer "Filters"
Three selects: "Status" (options "Active", "Inactive"), "Visibility", "Parent Category". Footer "Cancel", "Apply". (The Visibility list did not open in the capture.)
### New Product Category → drawer "Create Product Category"
"Name*"; "Parent Category" (select with chip "Root"); "Description" (textarea); two selects side by side "is Active" ("Active") and "Visibility" ("Public"); bordered section "SEO Settings" (DOM "SEO Settings", bold): "Title", "Meta Description", "URL handle". Footer "Cancel", "Save" (stuck to the bottom, overlapped by the chat bubble).

## Odd things
- Select label "is Active" is lower-case "is".
- "ROOT" is uppercase blue text under the name; the funnel icon beside the name has no label.

## Deviations

- Breadcrumb "Settings · Product Categories" is the page eyebrow (plain, as the other Store Setup pages).
- Rows are two of the demo shop's categories (Electric Scooters, Accessories), counts from the demo catalogue.
- Name cell: no expander gutter or indent (neither row has children); the funnel mark is a Lucide `funnel` icon; "Root" is primary-coloured meta text, not a link.
- "Public" chip uses the general status map (neutral outline), not live's green.
- Filters drawer and Create drawer: Cancel / Apply / Save sit in the drawer footer. "SEO Settings" is an `MpFormSection` heading (no border box).
- Visibility options ("Public", "Private") were not captured.
- Edit (not captured) opens the same drawer titled "Edit Product Category" with the row's values. Save stores nothing.
