# New sales channel (step 1)

- **Live path:** `/commerce/2002172/sales-channel/new`
- **Reached from:** Sales Channels › "New Sales Channel"
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled) · screenshots: sales-channel-new.jpg, sales-channel-new--type-menu.jpg, sales-channel-new--marketplace-loading.jpg, sales-channel-new--marketplace.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "SALES CHANNELS · NEW" (painted uppercase)
- Title: "New sales channel"
- Actions: none at top; buttons sit under the form.

## Notices
Helper text under the type select (grey): Web Store: "Creates a Maropost storefront channel. Name and save – you stay in Maropost."

## Tabs and filters
none

## Main content
Single form, no card, full width: row 1: "Name*" and "Description" side by side (equal halves). Row 2: select "Sales Channel*" (full width), default "Web Store". Buttons below: "Cancel" (outlined pill), "Save" (filled pill) for Web Store.

The select offers two channel types, in order: "Web Store", "Sell On Marketplace" (the selected value then reads "Sell on Marketplace").

**Type = Web Store:** form as above, buttons "Cancel", "Save".

**Type = Sell on Marketplace:** below the select a label "Marketplace*" and grey line "Cresco is already enabled. Choose Amazon, eBay or Temu." Briefly a thin progress bar shows while options load, then a 3-column grid of outlined radio cards in order: "Amazon US", "TikTok US", "Amazon AU", "eBay AU", "Temu AU" (none selected). Buttons: "Cancel", "Continue to add products" (filled pill; replaces Save).

## Row actions
none

## Footer and pagination
none

## Empty and loading
Marketplace options show a loading bar first.

## What opens on this page
Nothing else. Step 2 (products) not opened.

## Odd things
- Only two channel types; no POS type here (POS exists only as the seeded channel).
- Tab warns "Leave site?" after the type is changed.
- Helper text mentions Cresco but the card list includes TikTok US.

## Deviations
- Marketplace radio cards: five outlined cards in a 3-column grid made from `v-card` + `v-radio` (no design-system radio-card part); the loading bar shows for 0.9 s as live.
- "Leave site?" tab warning not reproduced.
