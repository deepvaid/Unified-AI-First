# New Product (step 1 of 3)

- **Live path:** `/commerce/2002172/products/new`
- **Reached from:** Products › "New Product" button › menu item "New Product"
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1528×784) · screenshots: product-new.jpg, product-new--2.jpg, product-new--variants-on.jpg, product-new--option-title.jpg, product-new--new-menu.jpg
- **Older record:** `docs/rebuild/products-list/AUDIT.md` does not cover the form. Only step 1 recorded: Next ("Continue") was not pressed.
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "PRODUCTS · NEW PRODUCT" (plain text, painted uppercase)
- No page title. Directly below: a 3-step stepper, circles joined by a line: "1 Details" (active, filled) · "2 Organise" · "3 Variants". Step labels sentence case, spaced to left, centre and right of a ~1000px column.
- The form sits in one white card, content column about 1020px wide.

## Notices
none

## Tabs and filters
none

## Main content (step 1 "Details")
### General Information
Heading "General Information", helper "To start selling, all you need is a name and a price."
Two-column grid of outlined inputs (floating label on the border once filled, placeholder-style label inside when empty):
- "Product Title*" · "SKU"
- "Subtitle" · "Product URL"
- "Description": static label above a rich-text editor. Toolbar: undo, redo, block select "Paragraph", Bold, Italic, Underline, Strikethrough, Highlight (+chevron), Block quote, Link, Insert Button, Insert Image, Insert table (+chevron), Font Size (+chevron), Font Family (+chevron), Font Color (+chevron), Text alignment (+chevron), Bulleted List, Numbered List, Increase indent, Decrease indent, Horizontal line, Code, Insert code block (+chevron). Editing area about 130px tall.
### Media
Heading "Media". Helper "Please note the suggested file size is upto 20MB and the expected extensions are: PNG, JPG, GIF, JPEG, WEBP." (typo "upto" as live).
Dashed drop zone, centred: "Drag and Drop" / "or" / outlined pill "Add Media".
### Variants
Heading "Variants". Grey full-width bar with a switch (off) and two lines: bold "Yes, this is a product with variants", muted "When unchecked, we will create a default variant for you".
When the switch is on (product-new--variants-on.jpg):
- Subheading "Product options" with an info icon.
- A row: select "Option title" (label on the border; options are the account's option names, loaded asynchronously, shows "Loading..." first) · text input "Variations (comma separated)" · trash icon button.
- Outlined pill "Add Option".
- "Save as Draft" and "Continue" become disabled (greyed) until options are filled.
### Footer buttons (inline at the end of the form, not sticky)
"Cancel" (text button, black) · "Save as Draft" (outlined pill, blue text) · "Continue" (filled blue pill). Painted sentence case.

## Row actions
none

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### Option title select → menu (product-new--option-title.jpg)
Single-select list of existing option names; "Loading..." while fetching.
### Add Media → file picker
Not opened.
### Steps 2 and 3
Not opened (would need Continue).

## Odd things
- No page title; the stepper acts as the header.
- The new-product menu on the list has "New Product" and "New Kit" (product-new--new-menu.jpg).
- Toggling the variants switch disables Save as Draft and Continue.

## Deviations
- Page title: live has none (the stepper is the header); `CurPage` needs one, so "New Product" shows under the eyebrow.
- Stepper: `MpWizardSteps` (compact chips) in place of live's full-width circles on a line.
- Description editor: `MpRichTextArea`'s toolbar (bold, italic, underline, lists, link, quote) has no Paragraph select, strikethrough, highlight, button, image, table, font, alignment, indent, rule or code tools.
- Option title offers fictional option names at once (no "Loading..." state). Add Media opens nothing.
