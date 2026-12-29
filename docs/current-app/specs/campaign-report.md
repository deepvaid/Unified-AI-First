# Email Campaigns › campaign report (Dashboard / ISP / Details)

- **Live path:** `/accounts/2002172/campaigns/:id` (Dashboard) · `/campaigns/:id/isp` · `/campaigns/:id/details`
- **Reached from:** Transactional Campaigns › a campaign's name link (page title "Campaign Dashboard Main")
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: campaign-report.jpg, campaign-report--2.jpg, campaign-report--3.jpg (bottom row), campaign-report--isp.jpg, campaign-report--details.jpg
- **Older record:** none
- **Generation:** old layout (link breadcrumb, uppercase tabs and buttons, flat cards with shadows)

## Top of page
- Breadcrumb: "Email Campaigns" (link, blue underlined) > "<campaign name>" (plain)
- Title: "<campaign name>" (wraps to two lines)
- Right: two date fields "Start Date" and "End Date" (each with a calendar icon), "EXPORT REPORT" (filled black, painted uppercase; not pressed) and an info icon.
- Tabs under the title: "DASHBOARD" · "ISP" · "DETAILS" (painted uppercase, selected one blue with underline). Each tab changes the URL; the header stays.

## Notices
none. One toast-like error "Error: Request failed with status code 500" appeared at the foot of the Dashboard (Coupon Bank Usage failed) with an ✕.

## Main content
### DASHBOARD
- Five cards in a row, the first four white with a coloured square icon on the top-left corner (yellow envelope, indigo open envelope, green click, pink filter), the last solid cyan: "Total Sent" (0) · "Total Open Rate" (0.00% blue, "0", "Unique Open Rate: 0.00% (0)") · "Total Click Rate" (0.00%, "0", "Unique Click Rate: 0.00% (0)", "Click to Open Rate: 0.00%") · "Conversion Rate" (0.00%) · "Total Revenue" ($0, white on cyan).
- "User Engagement" card (left, wide): select "8 Hours", legend "Total Opens" (dark dot) and "Total Clicks" (cyan dot), a line chart (empty axis), and a "Details" list: "Total Opens: (0.00%)", "Unique Opens", "Total Clicks", "Unique Clicks", "Click-To-Open", "Complaints", "Unsubscribed", "Conversions" (each "(0.00%)").
- "Email Delivery" card (right): donut with "0.00% Delivered", legend grid "Soft Bounces", "Delivered", "Hard Bounces", "Total Bounces", "Unsubscribed", "Complaints" (each "0.00% (0)").
- "Clicks by Country" card: world map with colour scale 0 to "max", zoom "+" "-", and "Top Countries" panel ("No clicks yet").
- "Opens by Device" card: donut "0.00% Desktop", legend "Desktop" "Tablet" "Mobile" "Unknown" (each "0.00% (0)"), info note "Unknown accounts for bot or data center opens, and unidentifiable opens."
- Last row, three equal cards side by side (screenshot campaign-report--3.jpg):
  - "Web Funnel": drawn like Opens by Device: centre figure "0.00%" over "Completed", then a two-column legend with coloured dots: "Recovered", "Completed", "Started", "Abandoned" (each "0.00% (0)").
  - "Opens by Language": title only, empty body.
  - "Coupon Bank Usage": an outlined select "Filter" under the title, then (live data failure) red text "Error: Request failed with status code 500" centred in the card.
### ISP
Left card "Sends by Domain" (donut centre "0%"). Right table, headers "Domain · Sent · Delivered · Opens · Clicks · Bounces · Unsubscribers · Complaints", body "No data available".
### DETAILS
Left card: campaign name with pencil and trash icon buttons (not pressed), outlined chip "Trans", then "ID" `<number>`, "Report Created" `date "MMM DD, YYYY at hh:mm AM"`, section "Details" with label/value pairs "Subject", "Content", "From", "From Email" `<email>`, "Reply To Email" `<email>`, "Address", "Language", "Modified" `date`. Right card: "Tags (0)" and "No Tags to show."

## Row actions
none.

## Footer and pagination
none.

## Empty and loading
All values are zero on this campaign (no sends), so charts are empty.

## What opens on this page
Nothing opened beyond switching tabs.

## Odd things
- Title is repeated in the document (breadcrumb, heading, Details card).
- Tab URLs `/isp` and `/details` change the page title ("Campaign Dashboard Isp", "… Details").
- Cards use flat white tiles with a light shadow (not bordered).

## Deviations
- A campaign opened from the Marketing dashboard's Recent Sent Campaigns (29 Dec 2026) has the figures of its row there: Opened and Clicked are the report's total opens and total clicks. Its Details have no type chip, because only a transactional campaign's ("Trans") was captured.
- Clicks by Country: the world map, its 0–max colour scale and the + / − zoom are left out (the design system has no map); the Top Countries panel stays, its "No clicks yet" drawn as an empty state. A campaign with clicks lists countries with counts (live's list was not captured).
- Coupon Bank Usage: the title and the outlined "Filter" select, which has no choices (they failed to load live). Live's red "Error: Request failed with status code 500" (in the card and as a toast) is a live data failure and is not drawn.
- Donuts (Email Delivery, Opens by Device, Web Funnel, Sends by Domain): with no figures, as live, no ring: the centre figure, then the legend as a two-column label / value grid. With figures, the dashboard donut and its own legend list.
- User Engagement: the "8 Hours" select lists only "8 Hours" (its other choices were not captured) and sits at the card's right, not beside the title. The chart's hour labels (1h–8h) were not captured. Details lines: label | value rows.
- Figure tiles: the coloured square icons are MpKpiCard's tinted glyphs; Total Revenue is a white tile like the others (live: solid cyan).
- Start Date / End Date: their labels sit above the boxes (the design system's static top label). The ⓘ after Export Report has no tooltip (not captured). Export Report does nothing.
- Details: the pencil and trash do nothing (not pressed live). "ID" and "Report Created" are label / value pairs like the Details fields.
