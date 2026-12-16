# New Kit (step 1 of 3)

- **Live path:** `/commerce/2002172/products/kits/new`
- **Reached from:** Products › "New Product" button › menu item "New Kit"
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1568×754) · screenshots: kit-new.jpg, kit-new--2.jpg, kit-new--3.jpg, kit-new--new-menu.jpg
- **Older record:** none. Only step 1 recorded; Continue not pressed.
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "PRODUCTS · NEW KIT" (plain text, painted uppercase)
- No page title. 3-step stepper: "1 Add Product" (active) · "2 Kit Setup" · "3 Settings".
- Form column about 1050px wide, on a tinted (page grey) panel, not a white card.

## Notices
none

## Tabs and filters
Search field inside Kit Components (below).

## Main content (step 1 "Add Product")
### General Information
Heading "General Information", helper "Select the products you want to kit".
Grid: "Title*" · "SKU" / "Subtitle" · "Product URL" (info icon at the right end of the input).
"Description": same rich-text editor as product-new (toolbar identical).
### Kit Components
Heading "Kit Components" with info icon. White card containing:
- Search input, placeholder "Search...", search icon at left, full width.
- Table, one product or variant per row, selectable (row checkboxes exist in the DOM; not visible at rest).
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | thumbnail + blue link; variants read "<product> - <variant> - <option> / <option>" | no | left |
| 2 | "SKU" | uppercase | text | no | left |
| 3 | "In-Stock" | uppercase | number with thousands separator | no | right |
| 4 | "Unit Price" | uppercase | money "$ 0.00" (space after the symbol) | no | right |
- Footer: "Rows per page:" (10) · "1-10 of 38" · prev/next.
### Buttons (inline, end of form)
"Cancel" (text) · "Save as Draft" (outlined pill, blue text) · "Continue" (filled blue pill).

## Row actions
Name is a link. No kebab.

## Footer and pagination
As above.

## Empty and loading
Not seen.

## What opens on this page
Nothing else opened. Steps 2 and 3 not opened.

## Odd things
- Variants are listed as separate rows, so a kit picks variants, not products.
- Unit price uses "$ 100.00" with a space, unlike "$100.00" on the Products list.
- Stepper labels differ from New Product ("Add Product / Kit Setup / Settings").

## Deviations
- Page title: live has none; `CurPage` needs one, so "New Kit" shows under the eyebrow. Form sits on the page, not a tinted panel.
- Stepper and Description editor: same as product-new (compact `MpWizardSteps`; `MpRichTextArea` has fewer tools).
- Thumbnails are a package icon; rows have no hidden checkbox (no component to select, nothing is picked).
