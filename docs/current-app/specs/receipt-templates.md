# Retail › Receipt Templates

- **Live path:** `/commerce/2002172/retail/receipt-templates` (the editor opens in place; URL does not change)
- **Reached from:** left menu › Retail › Receipt Templates
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled to 1568×754) · screenshots: receipt-templates.jpg, receipt-templates--my-templates.jpg, receipt-templates--editor.jpg, receipt-templates--editor-store.jpg
- **Older record:** none
- **Generation:** new layout, with a doubled eyebrow

## Top of page
- Eyebrow: "RETAIL · RECEIPT TEMPLATES" (painted uppercase), then inside the content a second small line "RETAIL / RECEIPTS" (DOM "Retail / Receipts", painted uppercase)
- Title: "Receipt Templates"
- Sub: "Save your receipt designs, then publish them for selection in POS printer settings."
- Actions, right: "Create template" — filled blue pill with plus icon → opens the editor with a blank "Untitled receipt"

## Notices
Under My templates, a small info line at the foot: "Each printer uses its selected published template. Select templates in POS printer settings."

## Tabs and filters
Underline tabs with counts: "Ready-made 4" (default), "My templates 3".

## Main content
A 3-column grid of cards. Each card: top grey area with a paper-receipt preview (cropped, fading at the bottom) and a centred pill "Preview" with eye icon; below, bold template name followed by a status chip; meta line "80 mm · Ready-made" (or "58 mm · …", "80 mm · Built from blank", "80 mm · Based on Standard"); description line; buttons.
- Ready-made cards: names "Standard" (A clear receipt for everyday sales.), "Compact" (58 mm; Tighter spacing to save paper.), "Detailed" (More product and sale information.), a fourth with a logo placeholder. Chip "Not published" (grey, document icon). Buttons: "Customise" (outlined pill), "Publish" (blue text link).
- My templates cards: chip "Published to POS" (green tint, check icon). Meta "80 mm · Built from blank" with description "Started from scratch.", or "80 mm · Based on Standard". Buttons: "Customise" (outlined pill), "Unpublish" (blue text link), "Delete" (disabled grey text).
Receipt preview content: "TAX INVOICE / SAMPLE STORE / 123 Example Street / Sydney NSW 2000 / ABN 12 345 678 901", order line, items, Subtotal, Discount, Tax included, TOTAL, Payment lines, "Thank you for shopping with us".

## Row actions
none (cards). Preview, Customise, Publish/Unpublish, Delete were not pressed except Create template.

## Footer and pagination
none

## Empty and loading
Account has data.

## What opens on this page
### Create template → full-width editor (inside the page frame)
Top bar: "‹" back, title "Untitled receipt", select "Paper width" ("80 mm"), segmented "AU" (selected) / "CA", switch "Gift receipt", chip "Unsaved" (orange), outlined "Preview" with eye icon, outlined "Save", filled blue "Save & close". Three columns:
- Left "ON THE RECEIPT" with count "3/40" and "Select a section to edit. Drag to reorder.": rows "Store", "Items", "Totals & tax", each with icon, up and down chevrons and an eye toggle. Then "ADD A SECTION" cards (title + muted sub): "Logo" (Your logo at the top), "Header" (A line under the store details), "Receipt info" (Order number, date, register, staff), "Customer" (Name and points balance), "Payment" (Tender, rounding and change), "Promotion" (A coupon to bring them back), "QR link" (Survey, reviews or loyalty sign-up), "Barcode" (Scan for returns and lookups), "Returns policy" (Your returns wording), "Footer" (A closing line), "Custom text" (Your own receipt message), "Divider" (Separate sections), "Space" (Add breathing room).
- Centre: "Sample sale data" (left) and "80 mm · Auto receipt length" (right) above the paper preview; below it "Prices, tax and payment values come from the sale and cannot be edited here." Also "Drag receipt text to move it anywhere within the paper. Use Move up or Move down to reorder sections."
- Right panel "TEMPLATE": "Select a section on the receipt to change it."; textarea "Description" (value "Started from scratch."); "Spacing" segmented "Standard" / "Compact" with hint "Compact reduces the gaps between sections to save paper."; red text button "Reset to Blank". Selecting a section (Store) switches the panel to "STORE" / "Name, address and tax number": switch "Store address" (on), switch "Store phone" (off), note "Name, address and tax number come from the sale's mapped location. Missing addresses are left out.", link "← Template settings". The selected block gets a blue outline on the paper.
Nothing saved. Screenshots: receipt-templates--editor.jpg, --editor-store.jpg.

## Odd things
- Two eyebrows ("RETAIL · RECEIPT TEMPLATES" and "RETAIL / RECEIPTS").
- The editor opens without a route change and reports "Unsaved" at once.
- "Customise" is British spelling.
- "Delete" is always shown but disabled for published templates.

## Deviations
- Editor: opens in place, as live (no address of its own), so it is a state of the page (`receipt-templates--editor`, `--editor-store`), not a sub-folder.
- Editor top bar: its back arrow, name and controls are the page header (back button left of the title, controls in the actions); the three columns are one card under it. The sections column is a little wider than live so each name fits beside its three 40px buttons.
- Status chips: `MpStatusChip` has no tone for "Published to POS" (live green), "Not published" or "Unsaved" (live orange), so all three are neutral, without live's icons.
- Fourth Ready-made card: its name and description were not captured; "Branded" / "Your logo above the store details." stand in.
- Template names under My templates and the receipt's store, staff, customer and values are fictional placeholders.
- Preview, Customise, Publish / Unpublish and Delete on the cards, and the editor's Preview, Save and "Add a section" cards, were not pressed live: they keep their look and do nothing.
- Editor: choosing Items or Totals & tax was not captured; the panel shows only the section's name and "Template settings". AU / CA and Gift receipt do not change the paper.
- Drag to reorder is not built (no design-system drag); Move up / Move down and the eye reorder and hide sections on the paper.
