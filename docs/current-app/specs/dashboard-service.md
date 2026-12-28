# Dashboard › Service

- **Live path:** `/accounts/2002172/dashboard?tab=service`
- **Reached from:** left menu › Dashboard › "Service" tab (click the tab; the URL gains `?tab=service`)
- **Captured:** 2026-12-15 · window 1728×887 · screenshots: dashboard-service.jpg, dashboard-service--2.jpg, dashboard-service--3.jpg, dashboard-service--date-menu.jpg
- **Older record:** none
- **Generation:** new layout (rounded white section card, thin-outlined rounded tiles, pill outlined controls, Inter-like type). Differs from the Marketing tab.

## Top of page
- Tabs: "Marketing", "Service" (selected), "Commerce", "Retail" (DOM case, not uppercase).
- Inside one big rounded white panel: greeting "Good <part of day>, <first name>!" (bold, large, black, plain, not Montserrat). No "Add widget" button on this tab, no kebabs.

## Notices
none.

## Tabs and filters
Each tile has either a small round-rectangle outlined icon button (calendar-clock icon, no text) at its top right that opens a range menu, or a select with a funnel icon.

## Main content (in order)
Row 1: four equal outlined tiles, each: title + ⓘ icon at the left, calendar-clock icon button at the right, one very large number below in a different colour per tile:
1. "New tickets" — 0, black.
2. "Open tickets" — 0, sky blue.
3. "Pending & on-hold tickets" — 0, dark blue.
4. "Unresolved Tickets" — 0, pink.
Row 2: **Tickets Summary** (full width, outlined card). Title left (plain, medium weight); select with funnel icon, value "Today", chevron, at the right. Legend line centred: sky-blue square "Received Tickets" 0 | green square "Resolved Tickets" 0. Below, an inner rounded box with a line chart (hours "00" to "23" on x axis, y 0–1, dots) and at the right three stats stacked: "Average Resolution time" / "00:00 min", "Average Response time" / "00:00 min", "Average first Response time" / "00:00 min" (value format "hh:mm min", bold).
Row 3: two cards.
5. **Tickets by Channel** ⓘ (about 2/3 width) — select "7 Days". Inner rounded box with three short bars and counts: "Email" (orange), "Inbound call" (indigo), "Walk in" (red), each count 0 above the bar.
6. **Tickets by Priority** ⓘ (1/3 width) — calendar-clock icon button. Three bubbles (sky blue small, pink large, dark small) each with 0; legend of three radio-like circles "High" (pink ring), "Medium" (blue ring), "Low" (grey ring).
Row 4: two cards.
7. **Ticket By Type** ⓘ — "+ New Ticket Type" (outlined pill button with plus) at the right top; horizontal bar chart axis 0 to 1 with category rows: "Incident", "Payment", "Pricing", "Product Enquiry", "Refund", "Return", "Service Request", "Technical Suppo" (clipped, no ellipsis).
8. **Contact Search** ⓘ — radios "By Email" (selected) and "By Phone"; outlined field with search icon, placeholder "Search by Email".

## Row actions
none.

## Footer and pagination
none. The big panel ends with some padding then the frame.

## Empty and loading
Account has no tickets so everything shows 0 and empty charts.

## What opens on this page
### Calendar-clock icon button (Tickets by Priority and the four tiles) → small menu
Four options: "Today", "7 Days" (selected in blue), "30 Days", "90 Days". Screenshot dashboard-service--date-menu.jpg.
### Tickets Summary select → options not opened (Today is the default); Tickets by Channel select options: "Today", "7 Days", "30 Days", "90 Days".
### "+ New Ticket Type" → not opened (it changes data).

## Odd things
- Section titles inside tiles are not bold geometric as on Marketing; this tab looks like another product.
- "Technical Suppo" clipped in the bar chart category list.
- Info "ⓘ" icons on most titles (tooltips not read).

## Deviations

- Widget controls as the Commerce dashboard's (16 Dec 2026): each tile's and widget's range is a small tonal pill with the value and a chevron, a tile's beside its figure so the four tiles line up (live: a calendar-clock button or a select with a funnel). Contact Search lists the top seven contacts with name and email, as UAT's Light theme does (28 Dec 2026).
- Target look, at the product owner's ask (16 Dec 2026): the Dashboard is drawn as phase one of the live dashboard will be, not skin only. The tab row is gone: the dashboard is chosen from the left menu's Dashboard (Commerce, Marketing, Service, Retail, those the account subscribes to) or the switcher on the title, and the address keeps live's `?tab=`. The title, its line and any controls sit in a band in the card colour pinned at the top; the cards scroll under it.
- Title: "Service"; the dashboard switch at the band's right (a segmented control of the account's dashboards, Commerce, Marketing, Service, Retail: all in view, one click each, in place of live's tab row; Commerce first, the default); no greeting under it (product owner, 28 Dec 2026; live has one). The outer panel around the tiles is gone, and Tickets Summary's chart is no longer in a card of its own: its three averages are the figures at the card's foot.
- Figures: a small local seed of tickets replaces live's zeros. Every range control changes them.
- Tiles: numbers in the surface colour (live: black, sky, dark blue, pink).
- Tickets Summary: the two counts are a label/value row and the swatches are the chart's own legend. The three averages are a label/value list. The select's options are taken to be Tickets by Channel's (Today, 7 Days, 30 Days, 90 Days), because they were not opened live.
- Tickets by Channel, Ticket By Type: drawn as bar lists (DashboardBarListWidget: horizontal bars, each with its count) instead of live's vertical bars and its horizontal chart with an axis. "Technical Support" is written in full (live cuts it to "Technical Suppo").
- Tickets by Priority: a donut with its legend list (live: three bubbles; the design system has no bubble chart).
- "+ New Ticket Type": does nothing (not opened live). Contact Search: typing changes nothing in the list, on UAT too; an email that is not complete says "Invalid email."
- ⓘ icons: drawn without tooltips (their text was not captured).
