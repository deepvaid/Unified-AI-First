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
Promo cards, Synonyms, Multimarket settings). None is in account 2000290's own menu. Since the
product owner's review of 17 Dec 2026 the first wave of them is rebuilt: see *First wave of the new
UI* at the end of this file, which replaces the menu below and the two Overview deviations it names.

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

- **The menu item is "Merchandising"** (28 Dec 2026), the name the release takes. Live's legacy item of that name is left out.
- **Store selection is the Figma's, not live's list:** "Welcome to Merchandising Cloud", "Select store to login (n)", a grid / list switch and a search. The list's "Merchandise", "Sync health" and "Last activity" columns are the Figma's. Live's three tiles and its Revenue / Orders / Last Synced columns are left out. The stores are the replica's web stores (`kit/stores.ts`); all are connected, so the Figma's "Setup required" row and its "Set up" link are not drawn (live has no setup page to open).
- **The store menu is a rail beside the page** (`shell/MerchShell.vue`, the target app's way, as the web-store admin is drawn): "Switch to main" goes back to the store selection; the store switcher lists the other stores. Live's two groups with one item each are the rail's group headings.
- "Go to legacy MHC" is left out: it leaves the app for Findify's dashboard, and the replica links only inside `/current`.
- "View Analytics" is gone (the reports are the Overview's tabs) and "Collection Campaigns" opens the campaigns; both did nothing until the first wave was built (17 Dec 2026).
- The stores hold sample data (their own products and collections, a few rules, 30 days of visits and revenue), so each screen shows what live shows empty. Rows and cards the live store could not show (*Not seen*) use the design system's parts: the product card is `MerchProductCard` (pin button, position badge, "Qty: n" / "Out of stock"); a condition is edited in a form above the conditions table (Action, strength, Field, Values), closed with "Done"; the Pinning table has no first column; Active is a switch; a condition's fields are Brand, Category and Collection, which the sample products carry.
- The merchandising rule editor has a page title (the trail's last level, "Create / Edit Merchandising Rule"); live's page has none, and its "Rule Name" field sits in the head row. Rule Name and Select Collections are labelled fields in a card.
- The store selection's count sits under the card's title ("7 records"), where every table card of the replica has it; the Figma writes "Select store to login (15)".
- Pinned products are reordered by dragging and unpinned from the card's pin button; live's "Pin to top / bottom / position" menu is not drawn (its layout was not seen).
- The Promo Cards tab and card are disabled with a "Coming soon" chip, as live.
- Data Preview lists the store's products as read-only cards under live's search and sort; what a product opens is not drawn.

---

# First wave of the new UI (added 17 Dec 2026)

At the product owner's review (Rubbecca, call of 17 Dec 2026) the replica's store menu became the new
Merchandising UI's first wave. Her login shows more of the menu than account 2000290's own; the
addresses and the wording below are the micro-frontend's own (its router and its message catalogue,
read on UAT), the layouts are from the call's recording of the new UI and from the Figma file
"MerchCloud Merchant Dashboard 2.0". Anything marked **(Figma)** was not seen running.

## The menu

- "Overview"
- "Search" › "Default Merchandising", "Search Preview", "Synonyms"
- "Smart Collections" › "Collections", "Default Merchandising", "Collection Campaigns"
- "Recommendations" › "Recommendation Engines"
- "Fields and Filters" › "Data Preview"

Left out on purpose: "Analytics" (its reports are the Overview's tabs), "Page Redirects" (in UAT's menu,
not in the first wave), Blacklisting, Banners, Content, Field Transformations, Multimarket, Settings.

| Live path under `/merchandise/:accountId/stores/:storeId` | Screen |
|---|---|
| `/home` | Overview, with the reports of `/analytics` as tabs |
| `/search/default-merchandising` (+ `/create`, `/pinning/create`, `/pinning/:ruleId/edit`, `/merch-rule/create`, `/merch-rule/:ruleId/edit`) | Search › Default Merchandising |
| `/search/preview` | Search Preview |
| `/search/synonyms` | Synonyms |
| `/smart-collections/collections` (+ `/create`, `/edit/:id`) | Collections |
| `/smart-collections/campaigns` (+ `/create`, `/:campaignId/edit`, `/:campaignId/select-rule-type`, `/:campaignId/create-pinning`, `/:campaignId/:ruleId/edit-pinning`, `/:campaignId/create-merchandising`, `/:campaignId/:ruleId/edit-merchandising`) | Collection Campaigns |
| `/recommendations/engines` (+ `/create`, `/:id/edit`) | Recommendation Engines |

## Overview with the reports

Live's Analytics page has tabs "General", "Search", "Collections", "Recommendations" (the last three
greyed on a store without data: **not seen**). General, top to bottom:
- A field "Select range" (date range, "Nov 17, 2026 - Dec 17, 2026") and the note ⓘ "Sets the dates for all charts. You can also change the dates for each chart individually."
- Card "Total revenue distribution": a ring "<share> from Merchandising Cloud", "<part> / <whole> from Merchandising Cloud", and a table "Solution" · "Share" · "Revenue" with rows "Non-Merchandising Cloud", "Search", "Autocomplete", "Recommendations", "Smart Collections". A download icon button.
- Card "Merchandising Cloud in relation to your total numbers": three rings "Revenue" ⓘ, "Orders" ⓘ, "Products Sold" ⓘ, each "<part> / <whole>", legend "Merchandising Cloud".
- Line charts, each a card with its total and date range: "Revenue" ⓘ, "Average Order Value" ⓘ "Shows how much shoppers spend per order on average. The total divides all revenue by all orders for the dates shown.", "Products Sold", "Visits", "Unique Visitors". Each has "Select range" and "Compare to".

## Search › Default Merchandising

The Smart Collections page with a search query where that has a collection (recording):
- Trail "Search › Default Merchandising". Tabs "Pinning", "Merchandising Rules", "Promo Cards" (disabled, chip "Coming Soon"); search "Search rules" ⓘ "Type a search query to find all rules applied to it."; "Add New Rule".
- Pinning table: "Query" · "Pinned Products" (a count chip) · "Actions". A rule with no query reads "Empty query".
- Merchandising Rules table: "Active" · "Rule Title" · "Queries" · "Actions".
- The two editors are the collections ones with a query field in place of the collection select.

## Search Preview

- Title "Search Preview". A search field "Search" (and "Select market" on a multimarket store: not drawn).
- With a query: "<n> results for <query>", a grid of products in rank order. Each shows its image, title, price, "ID", "Stock", "Clicks", "Purchases" and its rank; a pinned product says "Pinned to position <n>".
- Opening a product shows a panel: "Rank #<n> for <query>" and why ("because it has been manually pinned by a pinning rule. Pinned products are given priority placement for this query." / "because it has a strong query match and strong popularity, and is actively boosted by merchandising rules." / "because of its query match and popularity"); "Performance Metrics" ("For Search Query": "Product clicks", "Product purchases"; "Overall product": "Popularity"); "Query Match Breakdown" ⓘ "Results are returned based on searchable fields and their assigned weights. Items matching more criteria or higher-weighted fields appear higher in the results." with rows field · "Matched" · "Weight" and strengths "Strong" / "Medium" / "Low", "Synonym used"; "Applied Rules" ⓘ "Shows the rules applied to the product. This includes pinning rules and merchandising rules." ("Pinning Rule" · "Pinned to Position", "Merchandising Rule" · "Query:" · "Rule type:" · "Boosted by:"; none: "No rules applied, if you would like to apply rules for this product, please go to" + link "Default Merchandising"); "Advanced Scoring Details" ⓘ "Shows the scoring details used to calculate the product’s final ranking." ("Search Score" ⓘ "Shows the product's relevance to the shopper's search. This score contributes to the total score used to determine the final product ranking.", "Popularity Score" ⓘ "Popularity score of a product, based on user interactions such as clicks and purchases.", "Query Popularity Score" ⓘ "Popularity score of a product for the entered search query, based on user interactions like clicks and purchases.", "Final Score" ⓘ "The final score represents the total of all individual scoring components"). A pinned product: "Algorithmic factors are bypassed due to manual pinning".
- No results: "No search preview available for <query>" / "No products match <query> query in your catalog. Consider adding products with relevant titles and tags, or check for typos in the search term." / "Suggested actions:" "Add synonyms or redirects for this query", "Create a search merchandising rule to surface related products", "Review your catalog for missing product tags".

## Synonyms

- Title "Synonyms". Notice "Changes to synonyms will take effect following the next product synchronization."
- A search "Search synonym"; buttons to upload and to add.
- Table: a status switch ("Enabled" / "Disabled"; the bulk control reads "Enable", "Mixed") · "Type" ("Two way" / "One way") · "Queries" (chips) · "Leads To" (chips; a two-way row reads "Bidirectional") · actions (edit, delete).
- Add / edit form: "Select type", "Type a query", "Type the lead word". Errors "At least 1 query word is required", "At least 2 queries are required!", "At least 1 lead word is required!", "Type is required!". Toasts "Synonym successfully created / updated / removed".
- Upload dialog "Bulk Synonyms Upload": "Synonym Type", "Sample CSV file" with "Download Sample CSV File", a checkbox "Ignore first title row", button "Upload Synonyms"; toast "File is successfully uploaded".

## Collections

- Title "Collections", the paragraph "Smart Collections allow you to add advanced, dynamic filtering capabilities to your categories in order to help your customers find their desired items as quickly as possible. This solution utilizes our enterprise-grade Artificial Intelligence algorithm, which means products are ranked based on their trend score, and personalized per customer (based on their behavior). You can also use our advanced merchandizing suite to tailor Smart Collections to your specific business needs.", a search "Filter collections", button "Create collection".
- Table: "Status" (switch) · "Collection" · "Filters type" ("Manual" / "Synced") · "Last update" · actions (edit, delete). Toasts "Collection successfully enabled / disabled / deleted".
- Create / edit ("Create Collection" / "Edit Collection"; title "New collection"): "Page URL", "Query" ("Enter a search term to add products"), "Sort Products" ("Popularity", "Price: Low to high", "Price: High to low", "What's new"), "Additional Settings": "Collections Notes" ("Store internal information about your widget here"), a checkbox "Show the filter groups used to create this Smart Collection". Conditions: "Add condition"; table "Action" ("Include" / "Exclude") · "Field" · "Include values" ("<n> values selected"). A preview beside it: "Products" count, "Filters", "Reset". Toasts "Collection successfully created / updated".

## Collection Campaigns

- List: trail "Smart Collections › Collection Campaigns", title "Collection Campaigns", button "New Campaign". Table "Active" (switch) · "Campaign Name" · "Status" (chip "Live", "Scheduled", "Draft", "Disabled", "Expired") · "Scheduled" (two date chips, "Dec 1, 2026, 10:30" – "Dec 26, 2026, 10:29") · "Actions" (⋮: "Campaign Details", "Delete"). An expired row is muted and its switch is off and disabled, with the tooltip "You can’t enable this campaign because it has expired. Update the dates to activate it again." Empty: "No campaigns created yet" / "If you need guidance, or would like more information about campaigns, check our documentation". Toasts "Campaign successfully updated / deleted".
- Create (`/create`, trail ends "Create New Campaign"): title "Create a New Campaign"; a card "Schedule your rules with Campaigns" / "Set up a merchandising campaign to control how products are displayed across your collections. Add campaign details, configure rules for pinning, merchandising, or promo cards, and launch to start driving engagement."; field "Campaign Name"; a date range; "Scheduling uses your time zone (<TZ>): 00:00 on the start date to 23:59 on the end date."; note "Once you hit save, you will be automatically redirected to your campaign and can start adding rules."; "Cancel", "Save". Errors "Campaign name is required", "Campaign name must be 255 characters or fewer", "A date range is required", "End date must be on or after the start date", "End date can’t be in the past or today. Please select a future date." Toast "Campaign successfully created".
- Edit (`/:campaignId/edit`, trail ends "Edit Campaign"): head row field "Campaign Name", field "Date" ("Dec 1, 2026 - Dec 26, 2026"), "Delete" (outlined, bin icon), "Save" (filled; disabled until something changed). Under it "Campaign runs: <start> – <end> (<TZ>)." Tabs "Pinning", "Merchandising Rules", "Promo Cards"; search "Search rules" ⓘ; button "Add Rule" (disabled on an expired campaign, tooltip "Campaign expired. Extend the schedule and save the campaign to add rules.").
  - Pinning tab table: "Collection" · "Status" (chip) · "Scheduled" (two date chips) · "Pinned Products" (count chip) · "Actions". Merchandising Rules tab: "Active" · "Rule Title" · "Collections" · "Status" · "Scheduled" · "Actions". An expired campaign's rows can't be edited: "Currently we don't allow editing rules for a campaign that has expired. Please extend the schedule and save the campaign to edit rules."
  - Saving dates that no longer cover a rule: "Campaign must at least cover the dates of existing rules (<range>)." Leaving with unsaved details: dialog "Unsaved Campaign Changes" / "You changed the campaign details. Save them before you continue."
  - Unknown id: "Campaign not found."
- Add Rule (`/:campaignId/select-rule-type`, trail ends "Campaign Rule Type"): title "Select Rule Type" / "Choose how you want to control product display: Merchandising rules sort products, Pinning rules pin products in specific positions, and Promo Cards showcase promotional content." Three cards: "Add Pinning Rule" · "Configure and schedule pinning rules to pin specific products in collections."; "Add Merchandising Rule" · "Create scheduled rules to control product ranking, boost specific products, or apply business logic to search results."; "Add Promo Card" · "Create scheduled promo cards within the product grid to highlight offers and drive users to key pages."
- A campaign's pinning rule and merchandising rule are the Default Merchandising editors with a date range for the rule: "Campaign Dates: <start> - <end>", ⓘ "Rules can be scheduled for any date range within the campaign period.", "Rule runs: <start> – <end> (<TZ>)." A collection another rule of the kind holds on those days can't be chosen: ⓘ "Some collections are unavailable because they are fully booked during the campaign timeframe by existing scheduled pin rules." (merchandising: "…by existing scheduled merchandising rules.").

## Recommendation Engines

- Title "Recommendation Engines" (card title "All Engines"), the paragraph "Recommendations enables the utilization of enterprise-grade cross-sell and upsell capabilities. Our Artificial Intelligence algorithm will generate personalized recommendations such as 'You might also like', 'Frequently purchased together', and more. You can customize the look and feel of these widgets, and merchandise the displayed products as per your store's strategic goals.", button "New Engine".
- Table: "State" (switch) · "Engine Name" · "Page" ("Home", "Product", "Cart", "Category", "Custom") · "Type" ("Viewed together", "Ultimately bought together", "Frequently purchased together", "Popular products", "Recently viewed", "Newest products", "New trending", "Personalized", "Visual recommendations") · "Last Update" · actions (edit, delete). Toasts "Recommendation successfully created / updated / deleted".
- Create / edit ("Create New Recommendation Engine" / "Edit Recommendation Engine"), in steps:
  - "Select Page Type": cards "Home Page" · "The front page of your online store."; "Product Page" · "The product page with product details."; "Shopping Cart Page" · "The shopping cart page of your online store."; "Collection Page" · "The category page of your online store."; "Search Results" · "The search result page (SERP) displays products that match the user’s search query."; "Landing Page" · "A landing page that is not the front page, product or category."; "Thank You Page" · "The page where shoppers are directed after purchase."; "404 Page" · "Displayed when a user tries to access a non-existent or unavailable page."; "Custom Page" · "The non-specific page of your online store."
  - "Select Recommendation Type": "Popular products" · "Inspire customers by showcasing what's popular in your store."; "Trending Products" · "This recommendation highlights items gaining momentum in your store by analyzing changes in customer engagement over time."; "Newest products" · "Show customers what's fresh in your store, by showcasing your latest stocked products."; "You recently viewed..." · "Remind customers of the products they have recently browsed."; "Personalized recommendations" · "Show recommended products based on purchase history and behavior."; "Frequently purchased together" · "Increase average order value by helping customers discover accessories and products that go well together."; "Customers who viewed this also viewed..." · "Upsell and cross-sell by showing customers what other people have viewed, when looking at this product."; "Customers who viewed this ultimately bought.." · "Help customers make a decision, by showing them what customers ended up buying after looking at this product."; "Visual Recommendations" · "Show customers visually similar products by analyzing visual characteristics." (chip "Beta").
  - "Settings": "Recommendation Name", "Number of products displayed" ⓘ "The widget will only be displayed if it reaches the minimum number of products defined here. It will not show more products than the maximum defined here.", "Recommendation Notes"; "Fallback Settings" ⓘ "The fallback widget is used when the original widget cannot be populated. For example, if there is not enough data to calculate it. You can choose the fallback widget of type: 'Newest products', 'Popular Products'. Only active recommendations are selectable.": "Select Fallback Behaviour" ("Fill with Fallback" · "If not enough primary products, fill remaining slots with fallback items."; "Replace with Fallback" · "If primary is insufficient, replace it fully with fallback items."), "Select Fallback", "Add Fallback".
  - "Filters": "Add Filter"; table "Action" ("Include", "Exclude", "Bury", "Boost", "Pin") · "Field" · "Included Values". Empty: "There are no created filters yet."
  - On an edited engine: "Recommendation ID" with "Show ID" / "Recommendation ID can be used to access recommendations widget directly via API".

### Deviations: Collections and Recommendation Engines

- Collections: the rows are the store's own collections as sample data; "Filters type" and "Last update" are sample values, and a collection starts as one condition, "Include · Collection · <its name>".
- Collections: the "Collection" cell reads the collection's name with its Page URL under it; a new collection is named after the last part of its Page URL (the editor has no name field).
- Collections and engines: a row's edit and delete are a row menu ("Edit", "Delete") under an "Actions" column, and Delete asks with the app's generic prompt ("Are you sure to delete?"); the wording gives no prompt of their own.
- Collection editor: the layout is the Figma's and the merchandising rule editor's (form and conditions left, preview right); a condition is edited in a form above the table (Action, Field, Include values) and closed with "Done"; the conditions table has an "Actions" column (edit, delete) and a card title "Conditions".
- Collection editor: the title on edit is the collection's name ("New collection" is the create title); "Cancel" leaves without a prompt; "Save" is disabled until there is a Page URL and a change.
- Collection editor: a condition's fields are Brand, Category and Collection (what the sample products carry); the Figma's Tag, Color, Size, Price, Customer rating, Quantity and Discount are not drawn.
- Collection editor preview: "Filters" opens one select per field under it and "Reset" clears them (their live layout was not seen); the product cards are the design system's read-only cards; with nothing to show it reads the app's "No Results Found For Preview".
- Collections: the Figma's Product, Details and Translations columns, select column, drag handle, "Connect Hub", "Translations", the collections quota chip, "Watch tutorial" and a row's "Duplicate" are not in the wording and not drawn.
- Engines: the list's "Page" for the page types the wording has no short name for (Search Results, Landing Page, Thank You Page, 404 Page) reads "Custom"; Collection Page reads "Category". Toggling State says "Recommendation successfully updated".
- Engine editor: drawn in the design system's wizard frame (steps in the head, Back / Cancel / Next in the foot, "Save" on the last step) beside the rail; the Figma has the name field and the buttons in the head row. The frame sits a few pixels high in the rail's content area (the rail frame pads less than the wizard frame expects): a shell fix, not this page's.
- Engine editor: "Number of products displayed" is a pair of number fields marked "Min" and "Max" (the Figma's words) with its ⓘ beside them; the ⓘ of "Fallback Settings" sits in "Select Fallback Behaviour"; each "Select Fallback" row has a remove button; a fallback can be any other Newest or Popular products engine, an inactive one greyed.
- Engine editor: "Recommendation ID" is in Settings on an edited engine; "Show ID" shows the id in place.
- Engine editor: a filter is edited in a form above the table (Action, Field, Included Values) and closed with "Done"; the table has an "Actions" column and a card title "Filters"; a filter's fields are Brand, Category and Collection.
- Engine editor: the Figma's type filter and category chips on the type cards, "General/other layout" and "API" page types, "Assign Relation", "Engine Settings" (target text, price interval), the fallback switches, Relations, Filter Templates, General Settings, AB Tests, Translations, Preview and the code snippet are not in the wording (or are later phases) and not drawn.

### Deviations: Search Preview and Synonyms

- Search Preview: the ranking stands in for the search engine's and is worked out the same way on every load: a search score from the fields the query is found in (Title, Category, Tags, Brand), a popularity score from the product's place in the store, clicks and purchases that follow from both, and the store's own search pinning rules, merchandising rules and enabled synonyms. All figures are sample data.
- Search Preview: before a query is typed the products are listed by popularity with no count line; "1 result for" is written in the singular.
- Search Preview: the product card is a plain card (image, rank badge, title, price, ID, Stock, Clicks, Purchases, "Pinned to position n"); the Figma's match chips ("Strong match", "Popular"), rule badge, "Select Region", "Select Date" and "Watch tutorial" are not in the wording and not drawn.
- Search Preview: the product panel is a drawer over the page (the Figma docks it beside the grid). Its rank sentence starts "This product appears at rank #n", the Figma's lead to the wording's "because…"; an empty query reads "Empty query".
- Search Preview panel: "Popularity" under "Overall product" is the popularity score; the Figma's revenue, impressions, CTR, views and the "Query Performance" block are not in the wording and not drawn.
- Search Preview panel: Query Match Breakdown is a table "Field" · "Matched" · "Weight" (the weight a field is given: Title Strong, Category and Tags Medium, Brand Low); "Synonym used" shows the query and the word it was read as, only when a synonym found the product.
- Search Preview panel: a merchandising rule reads its name with "Query: … · Rule type: Promote (<strength>) · Boosted by: <field: values>"; what live prints after "Boosted by:" was not seen.
- Search Preview panel: on a pinned product "Algorithmic factors are bypassed due to manual pinning" takes the place of the four scores; the Figma's "Merchandising Multiplier" is not in the wording and not drawn.
- Search Preview: the three suggested actions of the no-results state are plain text (the wording gives no links).
- Synonyms: the rows are sample data built from each store's own category, collections and brand; Upload reads a CSV of queries and what they lead to, and adds a synonym per row.
- Synonyms: the buttons read "Upload" and "Add New" (the Figma's), and the table heads "Status" and "Actions" are the Figma's too.
- Synonyms: add and edit are a drawer ("Add Synonym" / "Edit Synonym", "Cancel", "Save"); the Figma edits in a table row. Its fields are labelled "Type", "Queries" and "Leads To" with the wording's prompts as placeholders; "Leads To" shows for a one-way synonym only.
- Synonyms: a row's edit and delete are a row menu ("Edit", "Delete"); Delete removes the row without a prompt (the wording gives none).
- Synonyms: the bulk control is a strip over the table while rows are ticked: the count and one switch that reads "Enable", or "Mixed" when the ticked rows differ. The Figma's bulk delete, "Filters", the synonym groups quota chip, the "Applied For" languages and "Products" columns are not in the wording (or are multimarket) and not drawn.
- Synonyms: the upload dialog has no "Synonym Type": an empty "Leads to" makes the row two-way. "Download sample file" downloads a two-row sample; "Add synonyms" is disabled until a file with synonyms is chosen.

### Deviations: Search › Default Merchandising and Collection Campaigns

- Search › Default Merchandising is the Smart Collections page's own list and editors with a scope: one list (`RulesList`), one rule-type page (`RuleTypes`), `PinningEditor` and `RuleEditor`, each drawn for collections or for search queries.
- Search rule-type cards keep the Smart Collections wording ("…pin specific products in collections."): the page under Search was not seen.
- Search pinning editor: the title is the trail's last level ("Create Pinning Rule"), or the rule's query once it exists ("Empty query" for none); live's "Choose Collection" has no counterpart that was seen.
- Search pinning editor: the query is a text field named by its placeholder "Search query", locked once the rule exists as the collection is; it offers the products whose title, category or brand holds the query (every product for an empty query), and a product the query no longer finds is unpinned.
- Search pinning editor: a query that already has a pinning rule can't be saved, with the notice "This query is unavailable because a rule is already applied to it." (the replica's sentence, after the collections ⓘ).
- Search merchandising rule editor: the queries are a field of chips labelled "Queries" (placeholder "Type a query") with no ⓘ; the preview's select reads "Select Query" and its empty state "…matching the selected query…".
- "Pinned Products" is a count chip under Search and in a campaign (as recorded) and stays a plain number under Smart Collections, as first built.
- Collection Campaigns: a date range is two fields, "Start date" and "End date" (the design system has no range field); the edit page's "Date" field is the same pair.
- Collection Campaigns: the chips and the "Campaign runs" / "Rule runs" lines give 00:00 on the start day and 23:59 on the end day, as the scheduling note says; the time zone is the browser's.
- Create campaign: "Cancel" and "Save" sit at the foot of the form card; what is wrong is said once Save is tried. A new campaign is switched on, and a Draft until it has a rule.
- Edit campaign: the page has a title (the trail's last level, "Edit Campaign") with "Delete" and "Save" beside it; live's head row of fields is a card under it. "Add Rule" is outlined: Save is the page's one filled button.
- Edit campaign: "Unsaved Campaign Changes" opens on "Add Rule" or a rule's "Edit" with changed details; its buttons were not seen and are "Cancel" and "Save" (Save saves, then goes on). Leaving by the back link or the menu does not ask.
- Edit campaign: a rule's row actions are Default Merchandising's "Edit" and "Delete"; deleting a campaign or a campaign's rule asks the app's own delete prompt ("Are you sure to delete?"), which was not seen on a campaign. The search's ⓘ is Default Merchandising's sentence.
- Edit campaign, expired: the rule rows don't open, "Edit" and the Active switches are off, "Delete" stays; a rule's page or the rule-type page opened by its address shows the expired sentence and saves nothing.
- Promo cards inside a campaign were not seen: the "Promo Cards" tab and the "Add Promo Card" card are disabled under a "Coming soon" chip, as Default Merchandising's are.
- A campaign's rule editors: the rule's dates are a card under the top row ("Campaign Dates: …" with its ⓘ, the two date fields, "Rule runs: …"); a new rule starts on the campaign's dates; dates outside the campaign show the ⓘ's sentence as the error; their trail is "Smart Collections › Collection Campaigns › Edit Campaign › Create / Edit Pinning Rule".
- A campaign's merchandising rule: a chosen collection another rule takes once the dates move shows the ⓘ's sentence as the field's error, and Save stays off.
- "Campaign not found." is the design system's error state with a button back to Collection Campaigns.
- The nine campaigns of a store are sample data (fictional names, dated from the sample today, every status), kept for the visit.

### Deviations: Overview with the reports

- Live's Analytics page is not a page of its own: its four tabs are the Overview's, and the menu has no "Analytics". General is the Overview's cards followed by Analytics' two further charts ("Average Order Value", "Products Sold"); "Total revenue distribution" and "Merchandising Cloud in relation to your total numbers" are the Overview's "Revenue Distribution" and "Merchandising Cloud Impact" and are not drawn twice.
- "Select range", "Compare to" and each chart's download are not drawn: every figure is for the last 30 days, the range each card prints.
- Search, Collections and Recommendations are greyed on live's store, so their content was not seen. Each is a table of sample figures: "Top searches" and "Searches with no results"; "Smart Collections"; "Recommendations".
- "View Analytics" is gone with the page it named. "Collection Campaigns" opens the campaigns, and the five tiles count the store's campaigns.


---

# The pages are the target app's own (17 Dec 2026, later the same day)

At the product owner's ask the replica no longer draws its own Merchandising pages. Under the
first-wave menu above, each page of a store is the **target app's own Merchandising screen**
(`src/views/Merchandising/`), mounted as it is, the way Service and ticketing are. So both prototypes
show the same Merchandise Cloud, and a change to a screen is made once, in the target.

- `shell/MerchShell.vue` keeps the rail (the first-wave menu) and tells the screens which sales channel
  the store is and where their links go (`src/composables/useMerchLinks.ts`), so nothing leaves `/current`.
- A page file here only imports its target view (`pages/merchandise/stores/[storeId]/…/page.vue`).
- What the target has beyond the first wave (Promo cards as a menu item, Blacklisting, Redirects,
  Content, Filters, Colour mapping, Connection & sync, Product sync, Integrations, Field
  transformations) has no address here; a link to one opens the Overview.
- The sections above stay as the record of the live app: its menu, addresses and wording.

| Address under `/merchandise/:accountId/stores/:storeId` | Target screen |
|---|---|
| `/home` (`?tab=search`, `collections`, `recommendations`) | `MerchandisingChannelOverview` |
| `/search/default-merchandising` (`?tab=rules`, `promo`) · `/pinning/:pinId` | `DefaultMerchandising` (search) · `SearchPinningEditor` |
| `/search/preview` | `SearchPreview` |
| `/search/synonyms` | `Synonyms` |
| `/smart-collections/collections` · `/edit/:collectionId` | `Collections` · `CollectionEditor` |
| `/smart-collections/default-merchandising` · `/pinning/:ruleId` · `/merch-rule/:ruleId` | `DefaultMerchandising` (collections) · `PinningEditor` · `RuleEditor` |
| `/smart-collections/campaigns` · `/:campaignId/edit` (`new` creates) | `CollectionCampaigns` · `CollectionCampaignEditor` |
| `/recommendations/engines` · `/:engineId/edit` (`new` creates) | `RecommendationEngines` · `EngineEditor` |
| `/fields-and-filters/data-preview` | `MerchDataPreview` |

## Deviations (from live, now that the screens are the target's)

- Wording, casing and layout are the target's ("Collection campaigns", "Add new rule"), not live's.
- Live's separate create and edit addresses (`/campaigns/create`, `/pinning/create`, `/pinning/:id/edit`) are one address with `new` in the id's place.
- A campaign is created on its own page laid out as live's "Create a New Campaign" (the notice, "Campaign details" with Campaign name and one Date field, Cancel and Save). The Date field opens "Select date range": the time-zone note, a calendar, Start time, End time and All day, Clear and Apply. Live's calendar shows two months side by side; here it is one month.
- A campaign's rule is added and edited in a drawer on the campaign's page; live has a "Select Rule Type" page and a page per rule.
- Saving in the replica changes the target store's Merchandising too: they are the same screens on the same data.
