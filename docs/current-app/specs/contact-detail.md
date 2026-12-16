# Contact detail

- **Live path:** `/accounts/2002172/contacts/:contactId` (numeric id; page title "Maropost - Contact Dashboard")
- **Reached from:** row click on All Contacts (the whole row is the target)
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: contact-detail.jpg, contact-detail--2.jpg, contact-detail--kebab.jpg, contact-detail--engagement-filters.jpg, contact-detail--tab-campaigns.jpg, contact-detail--tab-tickets.jpg, contact-detail--tab-orders.jpg, contact-detail--tab-abandoned-carts.jpg, contact-detail--manage-tags.jpg, contact-detail--manage-lists.jpg
- **Older record:** none
- **Generation:** old layout (text breadcrumb, uppercase tabs and buttons) with a two-column dashboard

## Top of page
- Breadcrumb: "Contacts" (blue underlined link) › "<contact name>" (plain, current). Chevron between.
- No page title h1; the name is inside the profile card.
- Actions: none at page level. Tabs on the right column (see below).

## Notices
none

## Tabs and filters
Right column tab bar, DOM text painted uppercase, selected tab blue with a blue underline: "Overview" (default) · "Campaigns" · "Tickets" · "Orders" with a count "(2)" next to it · "Abandoned Cart List". Only Orders carries a count in its label (the other tabs show counts inside their content). Tab state is not in the URL (path unchanged).

## Main content
Two columns: a left column of stacked white cards (about 410px wide), a right column (about 790px) with the tab bar and content.

### Left column cards, in order
1. **Profile card** — round pink avatar (generic person icon), name as bold title (e.g. "<name>"), email as blue underlined link under it, truncated with "…", kebab (vertical dots) at top right of the card. Two label/value rows, labels muted uppercase small: "UID" → truncated id "<id>…"; "CUSTOMER CREATED" → date "DD Month YYYY" (e.g. "14 December 2026"). A hairline under the rows.
2. **Contact Tags (0)** — "No contact tags to show." and outlined button "Add Contact Tags" (painted uppercase "ADD CONTACT TAGS") → drawer.
3. **Contact Lists (0)** — sub-headings "Email Subscription (0)" and "SMS Subscription (0)" separated by a hairline; text "No Lists to show." / "Add the customer to lists to send emails and sms."; outlined button "Add to Lists" (painted uppercase) → drawer. Below, two toggle rows: "Add to Do Not Email List" and "Add to Do Not SMS List" (switches; the state is per contact), a hairline, and a legend: blue dot "Subscribed", pink dot "Unsubscribed".
4. **Brands (0)** — "No Brands to show." / "Add the customer to a Branded List to send emails."
5. **eRFM (Customer Group)** — label/value rows: "RFM Group" → shield icon + group name (e.g. "Loyal"); "Engagement Level" → text (e.g. "Not Engaged").
6. **Most Engaging Keywords (0)** — empty box.

### Right column, Overview tab
- Row 1, four stat tiles (white cards, coloured rounded-square icon at top-left corner, centred content): "Response Rate" (two values "0.0%" with captions "Email" and "SMS", hairline between) · "Ideal Response Time" ("--" "Best Day", "--" "Best Time") · "Lifetime Value" (big number "320.0" money without symbol, caption "vs. average 598.91") · "Number of Orders" (big blue number link "2", caption "vs. average 1 Orders").
- Row 2, four tiles with icons: "Total Tickets", "Open Tickets", "Solved Tickets", "On-hold Tickets", each showing "--" when empty.
- **Customer Engagement (Last 7 days)** card: title plus muted "(Last 7 days)"; at right a "Filters" button with filter icon (painted uppercase "FILTERS"). Empty state: a 3D pineapple-with-sunglasses illustration and "No Activity Found".

## Row actions
n/a (see tabs). Kebab on the profile card (contact-detail--kebab.jpg): "Edit Contact Fields" (pencil) · "Delete Contact" (trash).

## Footer and pagination
Tab tables end with "Rows per page:" select (10) and range ("1-2 of 2", or "–" with disabled chevrons when empty).

## Empty and loading
Each tab table shows "No data available" centred in the card.

## What opens on this page
### Campaigns tab (contact-detail--tab-campaigns.jpg)
Inner tabs (blue underline, painted uppercase): "Email Campaigns(0)" · "SMS Campaigns(0)" (the count is in the label, no space). Table card with "No data available" and rows-per-page footer. Column headers not shown while empty.
### Tickets tab (contact-detail--tab-tickets.jpg)
Card titled "All Tickets (0)", "No data available", rows-per-page footer.
### Orders tab (contact-detail--tab-orders.jpg)
Card titled "All Orders (2)". Each order is a card-like row, not a table: pink cart icon + "Order #<number>" bold; "Grand Total - " then green money "$<amount>" under it; status chip outlined green "completed" (lowercase); centre: store logo "MAROPOST Commerce Cloud" and a store icon with domain "<store>.maropost.store"; right: date "MMM DD, YYYY at hh:mm AM" and outlined button "More Info" (painted uppercase "MORE INFO"). Footer: "Rows per page: 10", "1-2 of 2", prev/next chevrons.
### Abandoned Cart List tab (contact-detail--tab-abandoned-carts.jpg)
Card "All Abandoned Carts (0)", "No data available", rows-per-page footer.
### Filters (Customer Engagement) → popover (contact-detail--engagement-filters.jpg)
White panel anchored bottom right over the card, title "Filters", ✕ close, buttons "Reset" (outlined) and "Apply" (filled black), both painted uppercase. Section "Date Range" with select "View data for" (default "Last 7 days"); section "Type of data" with chips/checkbox-like items "Marketing (0)", "Commerce (0)", "Service (0)".
### Add Contact Tags → right drawer "Manage Contact Tags" (contact-detail--manage-tags.jpg)
Subtitle "Select the available tags to associate the customer with that tag." Button "Save" (outlined, painted uppercase). Search field with magnifier, placeholder "Search". Section "Selected Tags (0)" with "No Selections"; section "Unselected Tags (1)" with checkbox rows (tag names). ✕ at top right.
### Add to Lists → right drawer "Manage Contact Lists" (contact-detail--manage-lists.jpg)
Subtitle "Select the check box to add the contact to the list and then use the toggle button to manage contact's Email and SMS subscription." Button "Save". Tabs "Selected Lists (0)" (selected) and "Unselected Lists(1)" (painted uppercase). Search field "Search". Sections "Subscribed (0)" and "Unsubscribed (0)" as ruled headings.
### Kebab → menu
As above.

## Odd things
- No H1: the name is a card title, the breadcrumb carries the page identity.
- Tab content swaps without a URL change, so back returns to All Contacts.
- Orders are rows of cards, not a table, unlike the other tabs.
- Mixed casing: tab labels uppercase via CSS; "Unselected Lists(1)" has no space before its count while "Orders (2)" does.
- Only the tag and list buttons are outlined; Do-Not-Email/SMS toggles sit under the list card and change state immediately.

## Deviations
- Page top: no `CurPage` (live has no page title). The breadcrumb is `MpBreadcrumb` on its own, as `CurPage` draws it; the profile card's name is the page's h1.
- Stat tiles: `MpKpiCard`, the icon beside the label instead of a coloured square on the corner. Response Rate and Ideal Response Time keep their two values in the card's value slot.
- Customer Engagement: "(Last 7 days)" is part of the card title, not a muted span. The pineapple illustration is the design system's `empty-generic` illustration.
- Engagement Filters: the popover opens above the button when there is no room below. "View data for" lists only "Last 7 days" (its other options were not captured). The Type of data items are filter chips.
- Orders tab: the order cards are rows of `CurTable` with its header row hidden. The "MAROPOST Commerce Cloud" store logo is `MpSourceCloudChip` "Commerce".
- Empty tab tables: the header row is hidden, as live shows none while empty. The footer reads "0-0 of 0" and keeps the first/last page buttons (shell-wide, see gaps.md).
- Contact Lists legend: the blue and pink dots are `MpStatusChip` "Subscribed" / "Unsubscribed".
- Do Not Email / Do Not SMS: the switch sits before its label (live: label, then the switch at the right).
- Kebab: Edit Contact Fields does nothing (what it opens was not captured). Delete Contact goes back to All Contacts (live's confirmation was not captured).
- Manage Contact Lists: the Unselected Lists tab and a selected list's Email/SMS toggles were not captured. The tab lists checkbox rows, as Manage Contact Tags does; a ticked list moves under Subscribed, without toggles.
- Both drawers: Save closes and the cards stay as they were (what live shows after saving was not captured). The ruled section headings are `MpFormSection` headings.
- The first sample contact (the shot's id) has no name, so the page shows "--", as All Contacts does.
