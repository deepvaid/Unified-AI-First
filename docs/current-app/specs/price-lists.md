# Price Lists

- **Live path:** `/commerce/2002172/price-lists?page=1`
- **Reached from:** left menu › Products › Price Lists (tab title "Maropost - Price List")
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: price-lists.jpg, price-lists--filter.jpg, price-lists--new.jpg
- **Older record:** `docs/rebuild/price-lists/AUDIT.md` (not compared line by line)
- **Generation:** new layout

## Top of page
- Eyebrow: "PRICE LISTS" (plain text, uppercase)
- Title: "Price Lists"
- Actions, right: "Filter" (outlined pill → drawer) · "New Price List" (filled blue pill → page `/commerce/2002172/price-lists/new`)

## Notices
none

## Tabs and filters
No tabs. Filter drawer only.

## Main content
Table in a card. Card title "All price lists", meta "0 RECORDS". This account has none.
Headers (all painted uppercase): "Title", "Sales Channels", "Contact Lists", "Start Date", "End Date", "Products" (right), "Status", "Actions". Cell formats not seen (no rows).

## Row actions
Not seen.

## Footer and pagination
"Rows per page:" (10) · "0-0 of 0" · prev/next disabled.

## Empty and loading
Single centred line "No records found" inside the table body.

## What opens on this page
### Filter → right drawer (price-lists--filter.jpg)
"Filters", ✕. "Status" select, "Sales Channel" select, "Contact List" select, two date fields side by side "Start Date" and "End Date" (calendar icon). "Cancel", "Apply".
### New Price List → page (price-lists--new.jpg)
Eyebrow "PRICE LISTS · NEW PRICE LIST", title "New Pricing Configuration", "Cancel" (outlined pill) and "Save" (filled) top right. One card, sections in order:
1. "General Information": "Title*", select "Sales Channel*", "Description" rich-text editor (toolbar like the product editor plus bullet list, numbered list, outdent, indent, rule, code, more).
2. "Who can use this price list?" — "Price list prices will be applied to this contact list. If left untouched, they will apply to everyone." Row of three: select "Select Attribute" (value "Contact Lists"), select "Select Operator" (value "Equal"), select "Select Value".
3. "Time Configuration" — "Schedule the price list to activate in the future." "Start Date" (calendar icon), "Select Time" (clock icon), "End Date", "Select Time".
4. "Pricing" — "Customer will see price in Australian Dollar ($AUD). This is based on Market customer shops from." then a "Decrease" select, "Overall price adjustment" label, "%" and "Percentage %" field. (Lower portion read from page text; not scrolled into a screenshot.)

## Odd things
- Page title "New Pricing Configuration" differs from the button "New Price List" and eyebrow "NEW PRICE LIST".
- "Decrease" and the percentage field are read from text only.

## Deviations
- Status, Sales Channel and Contact List options are invented samples (live's lists not captured); Apply only updates the Filter count.
- New Price List page built at `price-lists/new/page.vue`; its rich-text toolbar is the design system's `MpRichTextArea` (live's has more tools); section headings drawn uppercase by `MpFormSection`; date/time fields are native inputs.
- The Pricing row's "Overall price adjustment" label is plain text between the select and the field (live's lower portion not screenshotted).
