# Merchandising (Unified)

- **Live path:** `/merchandise/2000290/stores` and below it `/merchandise/2000290/stores/:storeId/…`
- **Reached from:** left menu › "Merchandising (Unified)" (an account with Merchandising Cloud; account 2002172 has the upsell page, `merchandising.md`)
- **Captured:** 2026-12-17 · account 2000290 · window 1216×879 · no screenshots kept (the store is empty; nothing a picture adds to this record)
- **Older record:** none for the Unified app. The legacy picker is `/merchandising/dashboard` (below).
- **Generation:** other: a micro-frontend (Findify's dashboard inside the app shell), uppercase buttons painted by CSS, linked breadcrumb trail, cards with a shadow
- **Design:** the store selection is drawn from the Figma file "Merchandising" (frames "Merchandising — Grid view" and "— List view"), at the product owner's ask (17 Dec 2026). Everything else is live's, in the design system.

The live store (one, with no products, collections or rules) showed every screen empty. What a screen
says with data is taken from the app's own wording (its message catalogue, read from the page), marked
**(wording)** below. Where neither the page nor the wording shows a layout, it is under *Not seen*.

## The app's pages

| Live path under `/merchandise/:accountId` | Screen |
|---|---|
| `/stores` | Merchandising Stores (the store list) |
| `/stores/:storeId/home` | Overview |
| `/stores/:storeId/smart-collections/default-merchandising` (`?tab=merchandising`) | Default Merchandising: Pinning, Merchandising Rules, Promo Cards (coming soon) |
| `…/default-merchandising/create` | New Merchandising Rule (choose a rule type) |
| `…/default-merchandising/pinning/create` · `pinning/:ruleId/edit` | Pinning rule editor |
| `…/default-merchandising/merch-rule/create` · `merch-rule/:ruleId/edit` | Merchandising rule editor |
| `/stores/:storeId/fields-and-filters/data-preview` | Data Preview |

The app's code holds more pages (Search, Recommendations, Analytics, Collections, Collection Campaigns,
Promo cards, Synonyms, Multimarket settings). **None is in the live menu**, and the Overview's two
buttons that would lead to them go nowhere. They are not rebuilt.

## Inside a store: the menu

The left sidebar swaps to the store's menu while a store is open:

- "Switch to main" (back arrow, painted uppercase): swaps the sidebar back to the main menu, where the first row reads "Switch to store". The page stays.
- Store switcher: an autocomplete holding the store's name, with a clear ✕ and the account's stores as options.
- "Overview" (home icon)
- "Smart Collections" (group, opens) › "Default Merchandising"
- "Fields and Filters" (group, opens) › "Data Preview"

Every page has, top right, the link "Go to legacy MHC ›" (new tab, Findify's own dashboard outside the app), and a linked trail: "Merchandising › Smart Collections › Default Merchandising".

## Merchandising Stores (live list)

- Title "Merchandising Stores". Three tiles: "Total Stores", "Total Revenue", "Total Orders".
- "Connected Stores" / "Overview of performance in the last 30 days", a search "Search stores" on the right.
- Table: `#` (chip "#1") · "Store" (name, bold) · "Revenue" (money) · "Orders" (count) · "Last Synced" (date or "—") · an icon button "Open store". A row opens the store's Overview.

### Legacy picker, `/merchandising/dashboard` (menu › "Merchandising")

What the Figma redraws: title "Welcome to Merchandising Cloud", "Select store to login (1)", a grid / list switch ("Grid View", "List View"), a search "Search". Grid: a tile per store (numbered square, store name). List: "Sn." · "Stores" · "URL" · a "Login" button. Under it, "Explore more from Maropost" cards (links to maropost.com). Login opens Findify's dashboard.

## Overview

- Title: the store's name. Subtitle: "Manage your store, monitor performance, and access key merchandising tools from one place".
- Card "Performance Snapshot" / "Performance for the last month", button "View Analytics" (outlined, bar-chart icon; **goes nowhere live**). Two cards side by side, each a title with ⓘ, the total, the date range "Nov 17, 2026 - Dec 17, 2026" and a line chart by day:
  - "Visits" ⓘ "Shows how many visits your store received. A new visit is counted if a shopper returns after 30 minutes."
  - "Unique Visitors" ⓘ "Shows how many different browsers visited your store. The total counts each browser once for the dates shown, even if it visited on several days."
- Section "Revenue & Merchandising Cloud", three cards:
  - "Revenue" ⓘ "Shows all sales across your store after discounts, including tax and shipping. The total adds up sales for the dates shown." Total, date range, line chart.
  - "Revenue Distribution": a ring with the Merchandising Cloud share in its centre, "Total" and the amount, "<amount> from Merchandising Cloud", then rows (colour dot, name, share, amount): "Non-Merchandising Cloud", "Search", "Autocomplete", "Recommendations", "Smart Collections".
  - "Merchandising Cloud Impact": three rows, each a small ring with a share, a name with ⓘ, "<part> / <whole>" and a bar:
    - "Revenue" ⓘ "Shows the share of your total store revenue from products shoppers found through Merchandising Cloud."
    - "Orders" ⓘ "Shows the share of your total orders that included at least one product shoppers found through Merchandising Cloud."
    - "Products Sold" ⓘ "Shows the share of all units sold that shoppers found through Merchandising Cloud. Each unit counts, even when several are the same product."
- Card "Collection Campaigns", button "Collection Campaigns" (outlined; **goes nowhere live**). Five tiles: "Total" / "across all types", "Live" / "running now" (green), "Scheduled" / "upcoming", "Draft" / "not scheduled", "Expired" / "completed".

## Default Merchandising

- Title "Default Merchandising". One row: tabs "Pinning", "Merchandising Rules", "Promo Cards" (disabled, chip "Coming soon"); a search "Search rules" with ⓘ "Type a collection name to find all rules applied to it."; a filled button "Add New Rule" → the rule-type page.
- Pinning tab table: (a narrow first column) · "Collection" · "Pinned Products" · "Actions". Empty: "No data available".
- Merchandising Rules tab (`?tab=merchandising`) table: "Active" · "Rule Title" · "Collections" · "Actions". Empty: "No data available".
- **(wording)** row actions "Edit", "Delete"; delete prompt "Are you sure to delete?" / "Are you sure you want to delete this?" / "Warning: You cannot undo this action." with "Cancel", "Delete"; toasts "Pinning rule successfully deleted", "Merchandising rule successfully deleted".

### New Merchandising Rule (`/create`)

Title "New Merchandising Rule", button "Back" (outlined). Three cards, each an icon in a ring, a title and a line:
- "Add New Pinning Rule" · "Configure pinning rules to pin specific products in collections."
- "Add New Merchandising Rule" · "Create rules to control product ranking, boost specific products, or apply business logic to search results."
- "Add New Promo Card" (disabled, chip "Coming soon") · "Create promotional messages within the product grid to highlight offers and drive users to key pages."

### Pinning rule editor

- Trail ends "Create Pinning Rule" (**(wording)** "Edit Pinning Rule"). Title "Choose Collection". Buttons "Cancel" (text), "Save" (filled; disabled until something is pinned).
- Row: select "Select Collection" with ⓘ "Some collections are unavailable because rules are already applied to them."; right, a search "Search unpinned products" and a sort icon button (both disabled until a collection is chosen).
- Two columns split by a dashed line: "Pinned" (empty: pin icon, "Drop products here to pin") and "Unpinned" (empty: "Select collection to start pinning products").
- **(wording)** sort choices "Sort by Popularity", "Newest (Created)", "Oldest (Created)", "Title from A to Z", "Title from Z to A", "Price High to Low", "Price Low to High"; a product's menu "Unpin", "Pin to top", "Pin to bottom", "Pin to position"; a card reads "Qty: n" or "Out of stock"; notices "Rule cannot be saved without pinned products. Click the pin icon or drag and drop from the second column to pin products.", "The <collection> collection has no products. A pinning rule cannot be created. Please select another collection…", "No products match your search", "All products pinned"; toasts "Pinning rule successfully created / updated".
- **(wording)** Cancel with changes: "Confirm Cancellation" / "Are you sure you want to cancel? All unsaved changes will be lost." with "Keep Editing", "Cancel Anyway".

### Merchandising rule editor

- Trail ends "Create Merchandising Rule" (**(wording)** "Edit Merchandising Rule"). No title: the head row is a field "Rule Name", then "Cancel" (text) and "Save" (filled, disabled until valid).
- Row: multi-select "Select Collections" with ⓘ "Some collections are unavailable because rules are already applied to them."; a gear icon button "Advanced Settings"; a button "Add Condition" (plus icon; disabled until a collection is chosen).
- "Advanced Settings" opens a card in place: "Popularity Weight" / "At 0 the popularity boost is disabled. Adjust the value to boost the popularity score to meet your desired outcome." and a slider with stops "0", "0.5x", "1x", "50x", "100x" (at "1x").
- Conditions table: "Action" · "Field" · "Values" · "Actions". Empty: an icon, "No conditions have been added yet" / "Click "Add Condition" to create your first merchandising rule."
- Right panel "Preview" with an expand icon button, a select "Select Collection", and "Preview will appear when fields are selected."
- **(wording)** condition actions "Include", "Exclude", "Promote"; Promote strengths "Bury", "Lower", "Higher", "Boost", with the caution "Caution: There is a performance risk to implementing too many 'Promote' conditions. We recommend up to 5 Promote Rules. Limit: 9 rules."; a condition is edited in its row and closed with "Done"; errors "Field is required", "Value is required", "At least one collection is required"; preview "Products" count and "No Results Found For Preview" / "We couldn't find any results matching the selected collection. Try creating or removing conditions to find similar results."; toasts "Merchandising rule successfully created / updated".

## Data Preview

Title "Data Preview". A search "Search" on the left, a sort icon button on the right (disabled with no products). Nothing else on the empty store.

## Not seen (the live store is empty)

- A product card's own layout in the pinning editor, the rule preview and Data Preview, and what a product opens in Data Preview.
- The fields a condition can use (they come from the store's product data) and the layout of a condition while it is edited.
- The narrow first column of the Pinning table and the Active column's control.
- What a second store looks like in the store switcher.

## Odd things

- "View Analytics" and "Collection Campaigns" on the Overview are buttons that stay on the page.
- The Overview's subtitle is "Performance for the last month" while the wording file also holds "…for the last 30 days".
- Two menu items lead to two store pickers: "Merchandising" (legacy, "Welcome to Merchandising Cloud") and "Merchandising (Unified)" ("Merchandising Stores").

## Deviations

- **Store selection is the Figma's, not live's list:** "Welcome to Merchandising Cloud", "Select store to login (n)", a grid / list switch and a search. The list's "Merchandise", "Sync health" and "Last activity" columns are the Figma's. Live's three tiles and its Revenue / Orders / Last Synced columns are left out. The stores are the replica's web stores (`kit/stores.ts`); all are connected, so the Figma's "Setup required" row and its "Set up" link are not drawn (live has no setup page to open).
- **The store menu is a rail beside the page** (`shell/MerchShell.vue`, the target app's way, as the web-store admin is drawn): "Switch to main" goes back to the store selection; the store switcher lists the other stores. Live's two groups with one item each are the rail's group headings.
- "Go to legacy MHC" is left out: it leaves the app for Findify's dashboard, and the replica links only inside `/current`.
- "View Analytics" and "Collection Campaigns" do nothing, as live.
- The stores hold sample data (their own products and collections, a few rules, 30 days of visits and revenue), so each screen shows what live shows empty. Rows and cards the live store could not show (*Not seen*) use the design system's parts: the product card is `MerchProductCard` (pin button, position badge, "Qty: n" / "Out of stock"); a condition is edited in a form above the conditions table (Action, strength, Field, Values), closed with "Done"; the Pinning table has no first column; Active is a switch; a condition's fields are Brand, Category and Collection, which the sample products carry.
- The merchandising rule editor has a page title (the trail's last level, "Create / Edit Merchandising Rule"); live's page has none, and its "Rule Name" field sits in the head row. Rule Name and Select Collections are labelled fields in a card.
- The store selection's count sits under the card's title ("7 records"), where every table card of the replica has it; the Figma writes "Select store to login (15)".
- Pinned products are reordered by dragging and unpinned from the card's pin button; live's "Pin to top / bottom / position" menu is not drawn (its layout was not seen).
- The Promo Cards tab and card are disabled with a "Coming soon" chip, as live.
- Data Preview lists the store's products as read-only cards under live's search and sort; what a product opens is not drawn.
