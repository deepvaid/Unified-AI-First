# Account & Billing

- **Live path:** `/accounts/2002172/account-&-billing` (Overview); `/accounts/2002172/account-&-billing/company-information`; `/accounts/2002172/account-&-billing/usage`; Subscriptions tab path not read (likely `/account-&-billing/subscriptions`). Tab titles: "Account Overview", "Company Information", "Usage".
- **Reached from:** avatar menu › ACCOUNT › "Account & Billing" ("Company, users, permissions")
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: account-billing.jpg, account-billing--2.jpg, account-billing--company.jpg, account-billing--company-2.jpg, account-billing--subscriptions.jpg, account-billing--usage.jpg, account-billing--usage-history.jpg, account-billing--usage-metrics-select.jpg
- **Older record:** none
- **Generation:** new layout (large bold title, underline tabs, rounded white cards on the dotted panel)

## Top of page
- Title: "Account & Billing" (bold, no eyebrow)
- Tabs under it: "Overview" · "Company Information" · "Subscriptions" · "Usage" (underline tabs, selected blue). Each is a route.
- No actions.

## Notices
none

## Tabs and filters
Tabs above, no filters.

## Main content
### Tab "Overview"
Two rows of two cards, then a full-width card.
1. Card "Subscriptions" (bold title) with link-style "Manage Subscription" at the top right (plain bold text, not a button). Four rows, each a bordered inner card: tinted square icon, bold name, "Plan: <bold plan>" and a green tonal chip "Active" at the right. Rows: "Marketing Cloud" (Plan: Professional) · "Commerce Cloud" (Plan: Enterprise) · "Service Cloud" (Plan: Professional) · "Retail Cloud" (Plan: Professional).
2. Card "Usage" with "View details" at the top right (plain bold text). Four meters, each = small icon + label at the left, value at the right, thin progress bar under: "Marketing Contacts" `<used>/<limit>` ("<n>/1,000,000" with thousands separators) · "Email" `<used>/<limit>` (no separators, "<n>/10000000") · "SMS" `<n>` only (value in red, bar full red) · "Ticket" `<used>/<limit>` ("<n>/6000").
3. Card "Help & Support": three rows (icon, bold title, grey subtitle, action text at the right): "Technical Support" / "Facing platform issues" / "Raise a Ticket" · "Billing Enquiry" / "Questions about invoices?" / "Email Billing team" · "Success Manager" / "Plan changes or strategy" / "Contact Sales Specialist".
4. Card "Quick Actions": six rows: "Manage Company Details" / "Facing platform issues" / "Edit Profile" (bold) · "Knowledge Base" / "Browse guides and FAQs" / "Visit knowledge base" · "Update Payment" / "Need to change your card info?" / "Billing@maropost.com" · "View Invoice" / "Plan and strategy" / "Billing@maropost.com" · "Billing Details" / "Questions about payments" / "Billing@maropost.com" · "Edit Subscription" / "Need a change?" / "Subscription@maropost.com". (Subtitles are copy as shown, some do not match their title.)
5. Full-width banner card: round help icon, bold "Need help?", "Have questions about our plans or need help? Our team is here to help." and at the left of the buttons an empty rounded pill (blank, no text) then "VIEW SUPPORT TICKETS" (outlined pill, uppercase painted).

### Tab "Company Information"
- Section "Account Information" (bold): "Account ID" label then value `2002172` (plain text, not a field).
- Row: "Account Name" (outlined text field, greyed/read only, with an (i) info icon at its right) · "Client Name" (outlined, greyed).
- Row: "Industry" (select, empty) · "Language" (select, empty).
- Row: "Website" (text, prefilled `<url>`), right column empty.
- Section "Address" (bold) with help text "This address will be available to use as part of your email footer. This will not overwrite your current address within footer management. To change your footer email please adjust within footer management."
- Fields: "Address Line 1" · "Address Line 2" (text); "Country" · "State/Province" (selects); "City" · "Zip/Postal Code" (text). Labels sit inside the field when empty and float into the border when filled.
- Button "SAVE CHANGES" (disabled grey until edited; DOM text uppercase).

### Tab "Subscriptions"
- Heading "Subscriptions". One wide card per cloud (4): tinted icon, bold cloud name, "Plan: <plan>", a line "Start date: <date "MMM D, YYYY"> · Billing cycle: <Monthly> · Next renewal: <date>" (labels grey, values bold), green tonal chip "Active" at the right, hairline, then a green line with a check icon "Next payment will be charged on <date>". Order: Marketing Cloud, Commerce Cloud, Service Cloud, Retail Cloud.

### Tab "Usage"
- Left card "Plan Usage": radio rows (bordered, full width), lowercase cloud then plan as typed in the data: "marketing Professional" (selected), "service Professional".
- Right card "Marketing Contacts": "Monthly Usage" / "Limit resets monthly"; half-ring gauge with the centre text "Usage <1%"; two stats "<n>" "Used this month" and "<n>" "Remaining"; text button "View Usage History ⌄" (toggles to "Hide Usage History ⌃"). Opened: "Usage over time" with "Upd 14h ago" (clock icon) and legend "Within Limit" (blue dot) · "Over Limit" (red dot), a bar chart by month (Oct, Nov, Dec) with y ticks 0k, 25k, 100k, 250k, 500k, 1.0 M and a dashed limit line.
- Card "Metrics": select at the right (outlined), options "Monthly", "Yearly" (selected Monthly). Two mini cards: "Email Usage" / "<n> of 10000000 emails" with a half-ring gauge "Usage 0%"; "SMS Usage" / "<n> SMS messages sent & received" with a small line chart (blue line, pink baseline).

## Row actions
Overview rows are plain text/links (not clicked). No tables.

## Footer and pagination
none

## Empty and loading
Not seen.

## What opens on this page
- "View Usage History" → expands inline (account-billing--usage-history.jpg).
- Metrics select → menu with "Monthly", "Yearly" (account-billing--usage-metrics-select.jpg).
- Not opened (external or change data): "Manage Subscription", "View details", "Edit Profile", "Raise a Ticket", "Email Billing team", "Contact Sales Specialist", "VIEW SUPPORT TICKETS", "SAVE CHANGES". No card number or invoice amount appears on any tab.

## Odd things
- Overview "Usage" numbers use inconsistent formatting (separators on contacts, none on email); SMS shows a bare number with a red full bar.
- An empty pill button sits beside "VIEW SUPPORT TICKETS" in the "Need help?" card.
- Quick Actions subtitles do not match their titles ("Manage Company Details" says "Facing platform issues").
- Plan Usage radios are lowercase cloud names.

## Deviations
- Overview Usage meters: a label row over `v-progress-linear`, not `MpUsageMeter`, which rewrites the figures ("54K / 1M") and has no over-limit state for SMS. Live's figure formats are kept (separators on contacts, none on email, a bare red SMS figure with a full red bar).
- Quick Actions' "Billing@maropost.com" / "Subscription@maropost.com" are written with example.com (the repo holds no other email domain).
- The empty pill beside "View Support Tickets" is drawn as UAT has it since (28 Dec 2026): "Raise a Ticket", the blue main button with a chat icon.
- Half-ring gauges (Marketing Contacts, Email Usage) are `DashboardGaugeWidget`'s three-quarter arc; the centre reads the share over "Usage" (live: "Usage <1%" on one line).
- Usage over time: `DashboardChartWidget` bars; no dashed limit line, the widget's own y axis, and "Over Limit" in the widget's second colour, not red. The legend is the widget's (top right, as live).
- SMS Usage: the line widget adds a "Sent · Received" legend live does not show; the second line is the widget's dashed series.
- Plan Usage radios and the Metrics select keep their choice; the figures do not change (live's effect was not captured).
- Text actions (Manage Subscription, View details, Raise a Ticket, Email Billing team, Contact Sales Specialist, Edit Profile, Visit knowledge base, the billing addresses, View Support Tickets) do nothing: not followed live.
- Company Information: Industry, Language, Country and State/Province option lists are sample lists (not opened live); State/Province follows Country. Account Name's ⓘ is the icon only (tooltip not captured). Section headings are `MpFormSection`.
- Subscriptions view path `/account-&-billing/subscriptions` (live's was not read).
- Fictional: the company is the demo business (Scooter Village), plans are Enterprise / Professional / Essential / Professional, dates and usage figures invented; the faint lines between the Overview's card rows are `v-divider`s.
