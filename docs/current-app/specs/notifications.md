# Notifications (bell › See all)

- **Live path:** `/accounts/2002172/notifications`
- **Reached from:** top bar bell › panel header link "See all" (the panel itself is `?notifications=open` on the current page)
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: notifications.jpg, notifications--2.jpg, notifications--bell-panel.jpg
- **Older record:** none (panel documented in `shell.md`)
- **Generation:** new layout (eyebrow back link, bold title, rounded table card, pill button)

## Top of page
- Back link: "← Back" (small grey, above the title)
- Title: "Notifications" (large bold)
- Actions, right side, same row as the title: "Mark All as Read" — outlined pill, blue bold text, sentence case, no icon. Not pressed.

## Notices
none

## Tabs and filters
none (the panel has a search and a kind filter; this page has neither)

## Main content
One white rounded card. Card header: "Notifications" (bold) with meta "449 RECORDS" under it (grey small, painted uppercase; count is part of the meta line, not the title). No checkbox column.
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
| 1 | Message | uppercase | bold-ish text "<Type> <n> Completed" (example form "Inventory Export <n> Completed") | no | left |
| 2 | Status | uppercase | outlined green chip "Finished" (rounded rectangle, green border and text, no fill) | no | left |
| 3 | Updated At | uppercase | date "MMM DD, YYYY at hh:mm AM" | no | left |
| 4 | Duration | uppercase | text "1 second" | no | left |
| 5 | Actions | uppercase | download icon button | no | right |
Row height about 62. Rows mirror the panel's but the dates here read earlier (the panel shows local-adjusted times; the table is a few hours different).

## Row actions
Row click does nothing seen. Inline icon: download (↓ tray) in Actions. No kebab.

## Footer and pagination
Inside the card, right aligned: "Rows per page:" select "10" ▾ · "1-10 of 449" · ‹ (disabled) and › arrows.

## Empty and loading
Not seen.

## What opens on this page
- Bell panel (on any page) → popover under the bell, documented in shell.md; screenshot notifications--bell-panel.jpg shows header "Notifications", search icon, filter icon, "See all", "Mark all read", grouped by date (uppercase "YESTERDAY", "DEC 14"), rows with a document tile, bold title, "<date> at <time> · Exports", download icon and blue unread dot, hint line "/ to search  Esc to close search or the menu".
- Nothing pressed on the page.

## Odd things
- "Mark all read" in the panel vs "Mark All as Read" on this page (different casing and wording).
- The panel's row times and this table's "Updated At" differ for the same item (e.g. panel 6:00 PM vs table 07:30 AM on the same day): different timestamps, not the same time zone display.
- Status is always "Finished" for exports; the panel has no status.

## Deviations
- Back link is a text button that goes back in history. Mark All as Read and the download buttons do nothing. Sample rows reuse the bell panel's kinds (exports, imports, reports, cleansing), all Finished / 1 second; 449 rows generated.
