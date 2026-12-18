# Content Feeds

- **Live path:** `/accounts/2002172/content_feeds`
- **Reached from:** left menu › Marketing › Content › Content Feeds
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: content-feeds.jpg, content-feeds--folders-panel.jpg, content-feeds--new-feed-dialog.jpg
- **Older record:** `docs/rebuild/content-reporting/content-feeds/AUDIT.md` (not compared in detail)
- **Generation:** old layout (text breadcrumb, uppercase black buttons, Vuetify 2 table)

## Top of page
- Breadcrumb: "My Content Feeds" (plain text)
- Title: "Content Feeds" (no count)
- Left of the title: small grey folder tab button (opens the folders panel)
- Actions, right side: "New Feed" — filled black, painted uppercase → dialog

## Notices
none

## Tabs and filters
none. No search, no select.

## Main content
Table in a white card, no card title.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | (checkbox) | — | select-all / row checkbox | no | left |
| 2 | "Name" | as typed | link | not seen | left |
| 3 | "Updated At" | as typed | date | not seen | right |
| 4 | "Created At" | as typed | date | not seen | right |
| 5 | "Action" (singular) | as typed | row menu | no | right |

## Row actions
Not seen: no feeds exist.

## Footer and pagination
"Rows per page:" select "10", "–", previous and next chevrons.

## Empty and loading
Empty text: "No data available". A full load shows a dimmed page with a spinner for several seconds.

## What opens on this page
### Folder tab → left panel
Panel with a toggle "Always Open" (off), outlined button "New Folder" (plus icon, painted capitalize), one folder row "My Content Feeds" (folder icon, selected, grey), and a grey ✕ at the panel's top right edge. Screenshot: content-feeds--folders-panel.jpg. Escape does not close it.
### New Feed → dialog "New Feed"
Intro: "Create a reusable email template and use a structured data file to provide specific content at send time. To learn more, see" + link "Content Feeds". "Feed Type" radios: "Single Feed" (selected), "Merge Feed". Field "Name *". Heading "Update Content Feed On:" with two selects "Day of the Week" and "Hour of the Day". Field "URL *" with an eye icon button. A grey info box: "For Journey campaigns and Transactional campaigns only" / "The content feed will be pulled from the specified URL according to the defined update schedule. For normal, batch and recurring campaigns, the content feed will be pulled at the time of the campaign's scheduled send date and time." Buttons, right: "Cancel", "Save" (both text buttons, painted uppercase). Closed with Cancel. Screenshot: content-feeds--new-feed-dialog.jpg. The Merge Feed option was not opened.

## Odd things
- "Action" is singular here, "Actions" on the sibling Content pages.
- The folder panel pushes the page right; the app menu shows as an icon rail while it is open.

## Deviations
- Five fictional sample feeds shown (live has none), in the older record's layout: select column, linked name, pencil only in Action (the record says no kebab).
- Day of the Week / Hour of the Day options were not captured live; sample lists used. URL field hides its text until the eye button is pressed (assumed).
- Folders panel is a right-side `MpDrawerWrapper` (as Email Campaigns), not live's left panel that pushes the page.
- The grey info box is an `MpAlert` (info). The Merge Feed option does nothing different (not captured live).
