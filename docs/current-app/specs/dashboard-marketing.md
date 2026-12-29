# Dashboard › Marketing

- **Live path:** `/accounts/2002172/dashboard?tab=marketing`
- **Reached from:** left menu › Dashboard (opens on the Marketing tab)
- **Captured:** 2026-12-15 · window 1728×887 · screenshots: dashboard-marketing.jpg, dashboard-marketing--2.jpg … --10.jpg (scroll order), dashboard-marketing--widget-menu.jpg, dashboard-marketing--date-select.jpg, dashboard-marketing--datepicker.jpg
- **Older record:** none
- **Generation:** old layout inside the new shell (white square-corner cards with a light shadow, Montserrat-like bold widget titles, uppercase outlined button, Vuetify 2 look; blue #0bb4ff-type palette for charts). Not the pill-button new layout.

## Top of page
- Tabs row: "Marketing" (selected, blue text, blue underline), "Service", "Commerce", "Retail". Tab text is DOM-case, not uppercase. URL `?tab=` changes on click.
- Greeting: "Good <part of day>, <first name>!" (bold, large, left) — screenshot says "Good Evening, <first name>!".
- Right: "ADD WIDGET" — outlined, grey, "+" icon, DOM text "Add Widget", painted uppercase. **Disabled** (greyed, `v-btn--disabled`) when captured, so its panel could not be opened.

## Notices
none. When the account has no widgets the page text reads: "Dashboard is a powerful tool to make data-driven decisions." / "Use "Add Widget" option to select widgets for your dashboard." (seen while loading).

## Tabs and filters
Widgets sit in a 3-column grid of white cards (about 375 wide each; wide widgets span 2 or 3 columns). Each widget: bold title top left, kebab "⋮" top right. Widgets load asynchronously (spinner, then data; the first paint can show zeros).

## Main content (widgets in order, left to right, top to bottom)
Row 1 (3 cards, equal height):
1. **Recent Updated Lists** — controls: two outlined date fields with calendar icon, "<yyyy-mm-dd>" and "<yyyy-mm-dd>" with a "-" between (default last 30 days to today); each opens a month calendar popup (blue header with year and day, month arrows, S M T W T F S grid; future days enabled/past days before range greyed). Draws a table or, empty, the centred bold text "No data is available".
2. **Deliverability Score** — draws a thick light-blue donut with "10 | 10" (score large black, "/ 10" grey) in the centre. No controls.
3. **Email Usage** — controls: radio "Month to date" (selected) and "Contract Annual Usage". Draws a light-grey donut with "183" and "of 10,000,000 Emails" (count, "of <cap> Emails").
Row 2:
4. **Subscriber Summary** (spans 2 cols) — control: select with filter icon, "Last 7 Days". Left a 3-row list with thin dividers: "Unique Subscribers" (with an ⓘ icon), "Unique Unsubscribers …" (label truncated with ellipsis), "Net Growth/Attrition …" (truncated), each with a bold number at the right; the third is in a pink rounded chip with a down-arrow icon and number. Right: a tall bright-blue card "Lifetime Total" with three numbers stacked and separated by thin white lines; the last number sits in a dark-blue circle.
5. **Average Contact Lifecycle** — one very large number "0" and "DAYS" under it. No controls.
Row 3:
6. **Opens and Clicks Source** (2 cols) — select "Last 7 Days"; radios "Opens" (selected) and "Clicks"; legend with two dots "Data Center" (blue) and "Other" (pale blue); donut with "0%" and "Data Center" in the centre.
7. **Contact Search** — radios "By Email" (selected) and "By Phone"; a text field with search icon, placeholder "Search by Email" (changes with the radio). Lots of empty card space below.
Row 4:
8. **Total Campaign Revenue** (2 cols) — select "Last 7 Days"; label "Total Revenue", big "$0" (money "$<n>") and at the right grey "0%"; an empty line chart with grid and x labels "09 Dec" … "15 Dec" (date "DD Mon").
Row 5:
9. **RFM & Engagement Insights** (3 cols, full width) — title with ⓘ icon; select "Last 7 Days"; a switch "Revenue" (off); kebab. Left a matrix table: column headers "Most Engaged", "Highly Engaged", "Engaged", "Lightly Engaged", "Not Engaged", "Total"; row headers "Champions", "Loyal", "Recent", "Need Attention", "Inactive", "Total". Each cell: number, then "(0.0%)" below; some cells show a red up-triangle or green down-triangle with the number and a "(+n%)" / "(-n%)" in the same colour. Total row and column on a grey fill. The matrix scrolls inside its box. Right column "Create Segment" (bold heading, ⓘ icon), helper text "Click a cell or select from the dropdowns below to create a segment.", select "Select RFM Attribute *", select "Select Engagement Attribute *", buttons "RESET" (outlined, black, painted uppercase) and "CREATE" (disabled grey).
Row 6:
10. **Performance Summary** (3 cols) — select "Last 7 Days". A six-item legend header, each: label, colour swatch pill, count and percent in grey: "Sent" 57 (100%), "Delivered" 51 (89.47%), "Opened" 18 (35.29%), "Clicked" 0 (0.00%), "Bounced" 6 (10.53%), "Complaints" 0 (0.00%). Below, a grouped bar chart per day ("Dec 09" … "Dec 15"), y axis 0–35, bars sky-blue, dark grey, green, violet, pink, amber.
Row 7:
11. **ISP Report** (2 cols) — two selects: "Last 7 Days" and a domain select (value "gmail.com"; options are the domains from Email Address by Domain). Legend: "Bounces", "Sends", "Clicks", "Deliveries", "Opens", "Complaints" (swatch pills). A line chart with dots, y axis from -1 to 1 when empty, x labels "Dec 9" … "Dec 15".
Row 8:
12. **Email Address by Domain** (2 cols) — no controls. Left legend with six dots: "example.com", "yopmail.com", "gmail.com", "live.com", "maropost.com", "other". Right a donut with the leading share "81.5%" and "example.com" in the centre.
Row 9:
13. **Recent Sent Campaigns** (3 cols) — select "Last 5 Campaigns". Table headers "Campaign Name", "Status", "Sent Date and Time", "Sent", "Delivered", "Opened", "Clicked", "Revenue", "Actions" (no sorting arrows, plain grey, not uppercase); empty body: "No data available". The card keeps a big empty area.
Row 10:
14. **Email Volume** (2 cols) — select "Last 7 Days"; legend "Sent" (blue pill), "Delivered" (dark pill); smooth line chart with dots, y 0–35, x labels "09 Dec" … "15 Dec".
15. **SMS Volume** (2 cols) — select "Last 7 Days"; legend "Outbound" (blue) with number 0 and "Inbound" (pink) with number 0; flat line chart with y 0–1.
16. **Calendar** (2 cols) — month calendar: "‹  December 2026  ›", outlined "Today" button at the right (painted as in DOM, not uppercase), weekday header "Sun Mon … Sat" with today's weekday blue, today's day in a solid sky-blue circle, other-month days grey. Right pane: date heading "15 December, 2026" and a grey-dot row "0 Campaigns".

After the second column cards the right column of the grid is empty on several rows (cards are not stretched to fill).

## Row actions
none (widgets). Kebab on every widget.

### Kebab menu
Opens a small white menu under the kebab with one item: trash icon + "Remove Widget" (screenshot dashboard-marketing--widget-menu.jpg). Not pressed.

## Footer and pagination
none.

## Empty and loading
Widgets show a centred spinner on a dimmed (grey) card while loading; the first full paint can show zeros ("-| 10", "0 of 0 Emails"). Empty table text: "No data is available" (Recent Updated Lists) and "No data available" (Recent Sent Campaigns).

## What opens on this page
### Date range select (all "Last 7 Days" selects) → menu
Options in order: "Last 7 Days", "Last 30 Days", "Last 90 Days", "Year To Date". (Recent Sent Campaigns uses "Last 5 Campaigns"; its other options were not opened.) Screenshot dashboard-marketing--date-select.jpg.
### Recent Updated Lists date field → calendar popup
Vuetify 2 date picker: blue header (year small, "Sun, Nov 15" large), month title "November 2026" with ‹ ›, S M T W T F S, selected day in a blue circle. Screenshot dashboard-marketing--datepicker.jpg.
### Add Widget → menu (read 21 Dec 2026 on account 2000290, where two widgets are off the dashboard; nothing chosen)
A small white menu under the button, one row for each widget that is not on the dashboard: a "+" icon and the widget's title, in alphabetical order. Choosing a row puts that widget first on the dashboard (the others move down one place) and saves the layout. The button is disabled while every widget is on the dashboard (account 2002172). Widgets can also be dragged to a new place: the whole card is picked up (after a short move or hold), a placeholder shows where it will land, the others close up round it, and the layout is saved. A widget the account has no permission for cannot be added.

## Odd things
- Whole page is a different visual generation than the shell: square-ish shadowed cards, bold geometric title font, uppercase outlined button.
- Truncated labels in Subscriber Summary ("Unique Unsubscribers …", "Net Growth/Attrition …").
- Add Widget is disabled.
- Widgets keep a large empty area when they have no data (Recent Sent Campaigns, Contact Search).

## Deviations

- **What a widget tells is what UAT's tells** (product owner, 28 Dec 2026, "for now"): read on UAT's Light theme that day on accounts 2000290 and 2000291. So Contact Search has no list of contacts, Average Contact Lifecycle and Total Campaign Revenue have no figures at their foot, the Calendar does not offer the last and next campaign, Email Address by Domain's legend gives shares, and Recent Sent Campaigns offers the last 5, 10, 15 or 20. The look stays the design system's. Where UAT's new theme has lost something production's Classic theme has, production is right: Total Campaign Revenue keeps its % (a chip beside the total), which UAT's new theme lacks (ANA-8683).
- Year To Date's months carry their year ("Jan 2026") on all five charts, as on UAT and in production.
- Widget controls as the Commerce dashboard's (16 Dec 2026): each range or domain choice is a small tonal pill with a chevron opening a menu, Recent Updated Lists' two dates are one pill opening a range calendar, Opens and Clicks' radio pair is a segmented control, and Email Usage keeps live's radios, one under the other, so "Contract Annual Usage" fits a narrow card. Widgets live draws at two thirds with nothing beside them take the full row (Total Campaign Revenue, Calendar), and ISP Report with Email Address by Domain, and Email Volume with SMS Volume, share a row, so no row has a hole.
- Target look, at the product owner's ask (16 Dec 2026): the Dashboard is drawn as phase one of the live dashboard will be, not skin only. The tab row is gone: the dashboard is chosen from the left menu's Dashboard (Commerce, Marketing, Service, Retail, those the account subscribes to) or the switcher on the title, and the address keeps live's `?tab=`. The title, its line and any controls sit in a band in the card colour pinned at the top; the cards scroll under it.
- Title: "Marketing"; the dashboard switch at the band's right (a segmented control of the account's dashboards, Commerce, Marketing, Service, Retail: all in view, one click each, in place of live's tab row; Commerce first, the default); no greeting under it (product owner, 28 Dec 2026; live has one). Add Widget is in the band, on the right of the switch, as live (product owner, 28 Dec 2026; it was on the left from 24 Dec). Only Marketing has it, so the switch sits further left on this dashboard than on the others. On a phone the switch comes first and Add Widget is under it. Each widget is a card in the target look (title, controls and kebab in its head); Total Campaign Revenue's total and change are the card's headline.
- Figures: sample figures replace live's zeros, sized from the demo business (45,231 subscribers, its contacts' email domains, its web revenue). Every "Last 7 Days" select changes them; Year To Date is drawn by month.
- Recent Updated Lists: a table with the columns production has (seen 28 Dec 2026), "Name" and "Contacts": the lists that changed between the two dates and the contacts each gained in them ("+226"), most first. No date under a name and no mail icon. "No data is available" when none changed in the range.
- Deliverability Score, Email Usage: drawn as the gauge ring (DashboardGaugeWidget). The score reads "9" over "/ 10". Pointing at a part of Email Usage's ring picks it out, and on the grey part the centre shows the emails left over "Remaining", as on UAT (29 Dec 2026).
- Subscriber Summary: each of the three rows has an ⓘ with live's own text (read on UAT, 29 Dec 2026): "New Subscribers for the selected period.", "New Unsubscribers for the selected period." and "Growth/Attrition for selected period.". The net chip is green with an up arrow when growth is positive. Lifetime Total's three numbers are plain, with no circle round the last. Lifetime Total names its three figures (Ever subscribed, Unsubscribed, Subscribed now; live shows them bare) and is a soft accent panel of rows, as tall as the list beside it, instead of live's tall solid blue card.
- Opens and Clicks Source, Email Address by Domain: the donut part's legend shows each count, or each domain's share. Both draw it beside the ring (22 Dec 2026: Email Address by Domain had its six rows under the ring, which made its card, and so its row, much taller than its neighbours).
- Figures at a card's foot (17 Dec 2026): Opens and Clicks Source (total, from data centers, from people), from the same figures as the card.
- The domain choice on ISP Report carries an @ mark and Recent Sent Campaigns' choice a list mark, not the calendar mark of a date range.
- Performance Summary, SMS Volume: the counts (and shares) are a label/value row above the chart. The colour swatches are the chart's own legend.
- RFM matrix: drawn with CurTable and shows all six rows (live scrolls them in a fixed box). The Total row and column have no grey fill. Change marks are arrows (live: triangles), coloured as live: a rise in red, a fall in green. The Revenue switch shows revenue in each cell (live behaviour not captured). Create turns on once both selects are filled, and does nothing (live: not pressed).
- Recent Sent Campaigns: sample rows, as many as chosen. Each row's menu is UAT's (read on account 116000, 29 Dec 2026, ANA-8691): "Duplicate Campaign" and "Campaign Report". Neither was pressed there; here Duplicate Campaign opens New Campaign, and Campaign Report opens that campaign's report with the row's figures.
- Calendar: Vuetify's date picker (weekday initials, month and year menus) with Today above it. A dot marks each day with a campaign; the day pane lists that day's campaigns (name, 10:00 AM, sent and opened, or the contacts it goes to when scheduled) with their status. Campaigns go out on the days the dashboard's email figures already have them; scheduled ones are named from a short fictional list.
- Contact Search: an email that is not complete says "Invalid email.", as UAT. A whole one lists nothing in the card, on UAT too.
- Row heights (22 Dec 2026): cards in a row stay the same height, and a long list does not set it. Service's Contact Search and Recent Updated Lists scroll their list inside the card (`DashScroll.vue`): it shows at least `component.widget.listMinHeight`, takes any more height its row has, and shows in full where cards are stacked (below 960px). A chart takes the height its card has left (`DashFill.vue`), so a card drawn taller than its content has no blank band; Commerce's two small lines and Service's chart do the same.
- ⓘ icons: drawn without tooltips (their text was not captured).
- Remove Widget: drawn as a destructive menu item (red), as the design system does.
- Add Widget (21 Dec 2026, the product owner's review: "add widget is not working"): as live, a menu of the widgets that are not on the dashboard, by name, each with a plus; choosing one puts it first on the dashboard. The button carries the design system's chevron (MpSplitButton). With every widget on the dashboard the button is off, as live (product owner, 29 Dec 2026; from 21 Dec it stayed on and its menu said so); pointing at it shows "Every widget is on your dashboard" / "Remove one from its menu to add it here.", as on UAT. The dashboard's widgets and their order are kept for the visit only (live saves them).
- Moving a widget (21 Dec 2026): as live, a widget is dragged to a new place and the others make room as it passes over them. It is picked up by its head, as the target dashboard's widgets are, with a grip that shows when the card is pointed at (live: anywhere on the card, which would fight the charts and fields inside it). For the keyboard and for touch, the widget's menu has "Move earlier" and "Move later" above Remove Widget (live has no such items); the focus stays on the widget's menu button after a move. After widgets are moved or added a row can end short, as on live.
