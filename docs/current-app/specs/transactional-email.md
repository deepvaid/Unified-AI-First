# Transactional Campaigns

- **Live path:** `/accounts/2002172/transactional_campaigns` (New: `/transactional_campaigns/new`)
- **Reached from:** left menu › Marketing › Campaigns › Transactional Campaigns
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: transactional-email.jpg, transactional-email--2.jpg (scrolled to the foot), transactional-email--row-menu.jpg, transactional-email--new-campaign.jpg, transactional-email--new-campaign-2.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, pill button, card table with uppercase column labels)

## Top of page
- Eyebrow: "My Transactional Campaigns" (DOM text, painted uppercase, 11px, weight 600)
- Title: "Transactional Campaigns" (h2, 28px, weight 700, no count)
- Actions, right side: "New Campaign" — filled blue pill (not uppercase) → opens the New Transactional Campaign page

## Notices
Yellow (warning) full-width strip under the title, info icon (outlined circle): "You will not be able to send campaigns until DNS setup is verified." then bold link "VERIFY DNS" (link to `/accounts/2002172/settings`). Not dismissible. It loads a moment after the page and pushes the card down about 40px.

## Tabs and filters
none (no tabs, no search, no filter)

## Main content
Table in a rounded white card. Card title "Transactional Campaigns" (16px bold) with meta "31 RECORDS" (DOM "31 records", painted uppercase, 11px). No checkbox column.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | link (blue, 14px): `Email Campaign for <event> - <store name> (SC-<n>)` | not seen | left |
| 2 | "Sends" | uppercase | number, blank when none | not seen | right |
| 3 | "Updated At" | uppercase | date "MMM DD, YYYY at hh:mm AM" | not seen | left |
| 4 | "Actions" | uppercase | kebab icon button (vertical three dots) | no | centre |
Rows are about 55px tall, hover fills grey. The first kebab shows a ring on focus.

## Row actions
Row click: the name link opens the campaign's report, `/accounts/2002172/campaigns/:id` (recorded in transactional-edit.md). Kebab menu items in order: "Edit Campaign" (pencil icon) · "Duplicate Campaign" (copy icon) · "Delete Campaign Permanently" (trash icon) · "Reset Spam Count" (icon). Plain rows, no divider seen. Screenshot: transactional-email--row-menu.jpg (taken mid-fade).

## Footer and pagination
Inside the card, right-aligned: "Rows per page:" select "10" (chevron down), "1-10 of 31", previous and next chevron buttons. Under the card, left: outlined pill button "Change Content URL" (not uppercase).

## Empty and loading
Not seen (31 records).

## What opens on this page
### New Campaign → page `/transactional_campaigns/new`
Eyebrow "CAMPAIGN · NEW TRANSACTIONAL CAMPAIGN" (painted uppercase; "Campaign" first, a dot between), title "New Transactional Campaign", sub-line "Enter the details of your campaign." Single column form, outlined fields with the label inside (floating) and required mark "*":
1. "Campaign Name*" (text) — helper "You cannot use emojis in this field."
2. "Subject*" (text, emoji-picker icon at the right)
3. "Preheader" (text, emoji icon; an info icon outside, right)
4. Row of two: "From Name*" · "From Email*"
5. Row of two: "Reply To*" · "Language" (select, value "English")
6. "Content*" (select, left half) with link "Preview" plus eye icon beside it
7. Toggle "Show email preview link" (off) with info icon
8. "Select Campaign tag" (select/multi, with info icon outside right)
9. "Address*" (text)
10. Button "SAVE" (DOM "SAVE", disabled grey, left-aligned at the foot)
Nothing typed or saved. No Cancel button and no back link on the page. Screenshots: transactional-email--new-campaign.jpg, -2.jpg.
The kebab dialogs and "Change Content URL" were not opened here (same button exists as on Email Campaigns).

## Odd things
- Unlike Email Campaigns this page is the new layout (eyebrow, card, pill buttons) though it keeps the same DNS notice and "Change Content URL".
- The status "Sends" column is empty for rows that never sent.
- The DNS notice is under the title here, in the title row on Email Campaigns.

## Deviations
- 31 sample rows, names in live's pattern with fictional store names.
- "Change Content URL" keeps its look and does nothing (its dialog was not captured here); Duplicate and Reset Spam Count do nothing.
- DNS notice is an `MpAlert` warning (the design system's icon and colour), in the page body under the title as live.
- `/transactional_campaigns/new` and the campaign pages are not built this round; links use `cur()`.
