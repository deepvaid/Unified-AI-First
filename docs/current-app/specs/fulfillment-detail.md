# Fulfillment detail

- **Live path:** `/commerce/2002172/fulfillment/:fulfillmentId`
- **Reached from:** Fulfillments › row kebab › "Edit" (and the ID link)
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: fulfillment-detail.jpg, fulfillment-detail--kebab.jpg
- **Older record:** `docs/uat-parity/commerce-flow-specs.md`
- **Generation:** new layout (eyebrow, pill buttons), but the page title is a small label
- **Source:** the "Detail page" section of `fulfillment.md`, set out in this template

## Top of page
- Eyebrow: "FULFILLMENTS · #20"
- Title: "Fulfillment #20" (small bold, under the eyebrow), with a small blue cube icon
- Right: outlined pill "Pack" (the next step) and a kebab.

## Notices
none

## Tabs and filters
none

## Main content
Main column:
1. Card "Products" — table headers in normal case: "Product", "Unit Price", "Product QTY", "Location", "Amount"; rows with thumbnail, blue product name, "SKU: …", "$ 0.00", "x1", city, "$ 0.00".
2. Card with a 4-step progress (circles joined by lines): "Pick", "Pack", "Pick Carrier", "Shipped" (current = filled dark blue; others lighter); under it a pale strip "Fulfilled from: <city> | Fulfilled on: <date>"; section "Shipping Information" (truck icon) with "Shipping Address" (name, city/state/postcode, CITY/STATE/postcode, country); a collapsible card "Fulfillment Created by System" (truck icon, chevron) with label/value pairs "Fulfilled from", "Shipping Method", "Shipping", "Delivery Time", "Ship From", "Ship To" (all N/A except Ship To).

Right rail:
1. Card "Payment Status" (chip), "Fulfillment Status" (chip), "Total" (bold money).
2. A pale card "Order ID: #901" (blue link).
3. "Timeline" with input "Write Internal Notes" and a send icon.

## Row actions
Kebab items: "Print Picklist", "Put On Hold", "Split Fulfillment", "Change Location", "Cancel Fulfillment" (plain text rows, no icons). None pressed. Screenshot: fulfillment-detail--kebab.jpg.

## Footer and pagination
none

## Empty and loading
not seen

## What opens on this page
Kebab menu (above). Nothing else was opened.

## Odd things
- The detail page title is small and sits inside the eyebrow row.
- Detail-page kebab has no icons while the list kebab does.
- Spelling mix: "Fulfilled" vs "fulfil" in the Change Location dialog.

## Deviations
- Cube icon: beside the title → left of the eyebrow and title (`CurPage #lead`), set down to the title's line.
- Next-step button: "Pack" on a Picked fulfillment (as live), "Pick Carrier" on a Packed one, none once Shipped (live was seen on a Picked one only). Pressing it does nothing (not pressed live).
- Kebab: "Change Location" opens the list's Change Location dialog; "Print Picklist", "Put On Hold", "Split Fulfillment" and "Cancel Fulfillment" do nothing (none pressed live).
- Steps: `MpWizardSteps` (numbered steps in a row at the left of the card) instead of circles spread across the card.
- "Fulfillment Created by System": a `v-expansion-panels` panel, open on load.
- Product thumbnails: a placeholder image mark. The Timeline's send icon does nothing.
