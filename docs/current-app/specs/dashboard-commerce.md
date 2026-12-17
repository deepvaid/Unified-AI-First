# Dashboard › Commerce

- **Live path:** `/accounts/2002172/dashboard?tab=commerce`
- **Reached from:** left menu › Dashboard › "Commerce", or the dashboard switch in its header
- **Captured:** 2026-12-16 · from eight screenshots of the dev team's phase-one Commerce dashboard (a local build, shared by the product owner; not live UAT, which still shows "Content Coming Soon" here). Not kept: they show a development account's figures.
- **Older record:** 2026-12-15, live UAT: a single "Content Coming Soon" empty state (clock icon, "We're working hard to bring you this feature. Please check back later.").
- **Generation:** phase-one dashboard in the target look (card-coloured title band, pill filters, rounded cards).

## Top of page
- Title "Commerce" with a small chevron beside it: the dashboard switcher.
- Under it, a tab row: "Overview" (selected), "Campaigns". At the right end of the row, two outlined pill buttons: "Open store" (arrow-up-right icon) and "Export" (download icon, chevron).
- A hairline, then the filter row: a grey pill with a store icon, the store's name and a chevron; a grey pill with a calendar icon, the range ("Last 90 days", also seen "Last 7 days") and a chevron; at the far right, grey "Synced just now".
- The title, tabs and filter row stay pinned while the cards scroll under them.

## Notices
none.

## Tabs and filters
- Overview / Campaigns. Only Overview was seen.
- Store pill → the account's stores. Range pill → date ranges ("Last 7 days" and "Last 90 days" seen).

## Main content
Cards, top to bottom:
1. Three equal cards:
   - **Net Revenue**: big figure with cents, a line sparkline to its right, then a divider and three figures: Gross sales · Discounts (amber, "-$…") · Refunds (amber, "-$…").
   - **Total Orders**, subtitle the range ("Last 90 days"): big count, then four rows each with a coloured dot, the status, its count at the right and a thin bar: Completed, In transit, Pending, Canceled.
   - **Avg Order Value**: big whole-dollar figure, sparkline, divider, Net revenue · Total orders.
2. **Sales Trend** ("Daily revenue", two thirds wide): line chart of each day's revenue, dollar axis, date axis; footer Peak day · Avg daily revenue. **Incomplete Orders** ("Pending and canceled orders", one third): a ring with "Incomplete" and the count in its centre; legend rows Pending and Canceled, each "count · percent"; footer Incomplete orders · Share of all orders.
3. **Order Summary** ("Track overall sales activity & growth"; "<n> orders placed"; chart by day; footer Completed · Pending · In transit). **Sales Breakdown** ("Gross vs. discounts vs. refunds"; legend Net sales, Discounts, Refunds; chart; footer the same three).
4. **Gross Profit** ("Track overall sales activity & growth"; "$<n> gross profit"; chart; footer Net revenue · Total COGS · Calculation "Revenue – COGS"). **Gross Margin** ("Revenue after discounts & refunds"; "<n>% avg. gross margin"; line chart with a percent axis and a point on each day; footer Revenue · Gross profit).
5. **New Customers** ("First-time customers"; "<n> first-time customers"; line chart; footer Avg per day · Peak day · Growth rate). **Returning Customers** ("Repeat customers"; the same shape).
6. **Total Refunds** ("Track overall sales activity & growth"; "$<n>" and "<n> refunds"; chart; footer Avg refund · Refund rate), half width.

## Row actions
none.

## Footer and pagination
none.

## Empty and loading
Not seen. A card with no data draws its axes with a flat line at zero.

## What opens on this page
- Store pill, range pill: menus (contents not seen beyond the values above).
- Export: a menu (not seen). Open store: not seen.

## Odd things
- Three cards share the subtitle "Track overall sales activity & growth", including Gross Profit and Total Refunds.

## Deviations

- Built from the dev team's screens of the phase-one dashboard, at the product owner's ask (16 Dec 2026), not from live, which still shows "Content Coming Soon".
- Dashboard switch: the dev screens' chevron beside the title is a segmented control at the band's right instead (Commerce, Marketing, Service, Retail, the dashboards the account has), so every dashboard is in view and one click away, as live's tab row has them (product owner, 17 Dec 2026). Overview and Campaigns stay tabs: views inside Commerce.
- Opens by default: Dashboard with no tab, or a tab the account lacks, opens Commerce (product owner, 16 Dec 2026).
- Stores: the picker lists "Online stores" (the account's Online Store, then the web stores of `src/current/kit/stores.ts`, the target app's demo stores, which Sales Channels lists too) and "In-store" (POS). Open store opens the chosen web store's storefront in the target app, in a new tab; it is off for the Online Store (no storefront in the replica) and POS.
- Figures: the demo business's own, never the screens'. "Online Store" is its web orders and "POS" its in-store sales; the other web stores' 90 days are drawn from a profile each (size against the Online Store, average order, discounts, refunds, cost of goods). Every card is worked out from one table a day (`commerceData.ts`), so they agree: the statuses add up to Total Orders, Net Revenue is gross sales less discounts and refunds, Avg Order Value is net revenue over the orders, gross profit is net revenue less the cost of goods.
- The demo business holds 60 days of orders. Days 60 to 89 ("Last 90 days") are drawn a day at a time from the revenue the store aimed for then and the shape of its own days. Growth rate compares with the same number of days before and shows "—" for 90 days, which has none before it.
- The Online Store's web orders carry no discounts, so its Discounts read "-$0.00". POS's loyalty members are its only known buyers, so its New Customers are few.
- Range pill: Last 7, 30 and 90 days (30 was not seen).
- Total Orders: the rows have no coloured dot (the bar-list part draws none).
- Gross Margin: no point on each day at rest (the chart shows one on hover).
- Campaigns: a "Not rebuilt yet" panel (not in the screens). Export: the button opens nothing (its menu was not in the screens). Open store: goes nowhere.
- "Synced just now" is fixed text.
