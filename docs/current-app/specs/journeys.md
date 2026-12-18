# Journeys

- **Live path:** `/accounts/2002172/journeys` (New: `/journeys/new`)
- **Reached from:** left menu › Marketing › Journeys
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: journeys.jpg, journeys--status-select.jpg, journeys--row-menu.jpg (menu is cut off at the window edge), journeys--new-journey.jpg
- **Older record:** `docs/rebuild/new-journey/AUDIT.md` (New button page only; compare it for the chooser)
- **Generation:** old layout (text breadcrumb, uppercase black button, Vuetify 2 table)

## Top of page
- Breadcrumb: "My Journeys" (plain text, 14px)
- Title: "Journeys" (h2, 24px, 600, no count)
- Left of the title: grey folder tab button (same as Email Campaigns) → folders panel (not opened here; it has a toggle "Always Open" in the DOM)
- In the title row: DNS notice (below)
- Actions, right side: status select "All" · "NEW JOURNEY" (DOM "New Journey", painted uppercase, filled black) → opens Journey Selection page

## Notices
Yellow (warning) block with info icon in the title row, arrives after the table loads: "Journeys containing Send Email action will be disabled until DNS setup is verified." then bold "VERIFY DNS" link. Wraps to two lines. Not dismissible.

## Tabs and filters
Select (no label), value "All". Options in order: "All", "Recently Modified", "Draft", "Enabled", "Disabled". No search, no tabs.

## Main content
Table in a white card, no card title, no checkbox column (a 64px blank gutter; on row hover a drag handle and a checkbox square appear at its left).
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | (empty) | — | gutter, drag handle + checkbox on hover | no | left |
| 2 | "Name" | as typed | text, wraps to 2 lines | not seen | left |
| 3 | "Journey Status" | as typed (wraps to 2 lines) | toggle switch (blue on, grey off) | not seen | left |
| 4 | "Contacts" | as typed | number | not seen | right |
| 5 | "Active Contacts" | as typed | number | not seen | right |
| 6 | "Items" | as typed | number | not seen | right |
| 7 | "Created At" | as typed | date "MMM DD, YYYY at hh:mm AM" | not seen | left |
| 8 | "Updated At" | as typed | date "MMM DD, YYYY at hh:mm AM" | not seen | left |
| 9 | "Actions" | as typed | kebab icon + refresh icon | no | left |
A thin blue progress bar and the text "Loading... Please wait" show while loading.

## Row actions
Kebab menu items in order: "Edit Journey Builder" · "Edit Journey Settings" · "Duplicate Journey" · "View Contacts" · "Export Journey" · "Delete Journey" · "Reset Spam Count" (each with a small icon at left; the menu opens at the window's right edge). The refresh icon beside the kebab is an icon button with no label. The status toggle changes the journey state in place (not pressed).

## Footer and pagination
"Rows per page:" select "10", "1-4 of 4", previous and next chevrons, inside the card. No button under the table.

## Empty and loading
Loading text above. Empty text not seen (4 journeys).

## What opens on this page
### NEW JOURNEY → page "Journey Selection" (`/journeys/new`)
Breadcrumb "My Journeys" (blue link) > "Journey Selection". Title "Journey Selection" (large, 600). Line "Select your Journey Experience" with a green button "BUILD WITH AI" (painted uppercase, tree/network icon at left). Then 7 white cards in a grid of 4 columns (3 on row two), each with title, a green "New" badge (except the first) and a blue icon at top right, and a description:
1. "Create from scratch" (pencil icon): "Build a journey from scratch in the Journey builder"
2. "Welcome" New (people icon): "Greet new subscribers with an email series that provides an introduction to your business. Tell your subscribers the story of your business and help them see the value in remaining subscribed."
3. "Abandoned Cart" New (cart icon): "Send emails to customers who have left your products in their cart. Convince them to continue their transaction by reminding them of what they were trying to purchase."
4. "Nurture" New (light bulb icon): "Provide your contacts that are already interested in your products with additional incentives and benefits from continued subscription."
5. "Advocacy" New (refresh/cycle icon): "Send our relevant updates, promotions and discount codes to customers that have purchased products multiple times."
6. "Email Re-Engagement" New (gauge icon): "Re-engage with customers who have been inactive for over 90 days. Provide them with promotions and updates relevant to your brand to help them get interested again."
7. "Lapsed Buyer" New (person icon): "Connect with contacts that have purchased in the past, but have not purchased recently. Encourage them by showing new products or special coupons."
Below the grid: outlined button "CANCEL" (uppercase). Cards were not clicked.

## Odd things
- The DNS notice loads late and then changes the title row height.
- Journey Status is a toggle in the table, not a chip.
- A rows-per-page counter reads "1-0 of 10" while loading.
- The Journey Selection page has no card hover/selection state recorded and uses the older "New" green badge.

## Deviations
- Row "Edit Journey Builder" opens the journey builder (`/journeys/:id/builder`, live's path) and "Edit Journey Settings" the settings form (`/journeys/:id/edit`, round 7); "View Contacts", "Export Journey", "Reset Spam Count" and the refresh icon do nothing.
- Loading bar / "Loading... Please wait" not drawn. Draft is a saved state, independent of the number of items. Hover drag handle and checkbox in the gutter not drawn; no blank gutter column.
- 18 Dec: `2000290` led to No Product Access, not a builder. The name link follows the later `2002172` builder observation rather than the earlier list treatment; row actions remain available. Edits, duplication and deletion are local to the account until reload. The switch never activates a real journey.
- Journey Selection (`/journeys/new`) is built; its cards and Build with AI open what live opens (round 7, `journey-selection.md`); the "New" badges are the design system's neutral chip (live: green); the cards' blue line icons are Lucide tonal avatars.
- Journey Status toggle is `v-switch` (no matching design-system toggle chip); folder menu and Move to folder use the shared replica controls.
