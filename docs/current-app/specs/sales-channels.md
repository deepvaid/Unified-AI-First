# Sales Channels

- **Live path:** `/commerce/2002172/sales-channel` (becomes `?page=1`); new: `/commerce/2002172/sales-channel/new`
- **Reached from:** left menu › Commerce › Sales Channels
- **Captured:** 2026-12-15 · window 1728×831 (screenshots scaled) · screenshots: sales-channels.jpg, sales-channels--row-menu.jpg, sales-channels--new.jpg, sales-channels--new-type-select.jpg
- **Older record:** `docs/uat-parity/commerce-flow-specs.md`
- **Generation:** new layout (eyebrow, pill button). Captured with the left menu collapsed to its icon rail (the app remembered the collapsed state in this tab); the page itself is unaffected.

## Top of page
- Eyebrow: "SALES CHANNELS" (plain, painted uppercase)
- Title: "Sales Channels"
- Subtitle under the title (regular grey text): "Control which products are available in which channels"
- Actions, right: "New Sales Channel" — filled blue pill → navigates to `/sales-channel/new`.

## Notices
none

## Tabs and filters
none

## Main content
One rounded card, title "All sales channels" (sentence case), meta "1 RECORD".

| # | Header (verbatim DOM) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Store | uppercase | store number as blue link "#2" | no | start |
| 2 | Title | uppercase | channel name, blue link ("POS") | no | start |
| 3 | Type | uppercase | outlined neutral black/grey pill "Web Store" | no | start |
| 4 | Marketplace | uppercase | text, "N/A" for web stores | no | start |
| 5 | Description | uppercase | plain text, wraps to 2 lines | no | start |
| 6 | Date Added | uppercase | date "MMM DD, YYYY at hh:mm AM/PM"; down arrow = sorted descending | yes | start |
| 7 | Status | uppercase | outlined green chip "Enabled" | no | start |
| 8 | Actions | uppercase | kebab icon | no | end |

## Row actions
Store and Title links open the channel/store editor (not opened). Kebab menu has a single item: "Edit" (pencil icon).

## Footer and pagination
"Rows per page:" "10", "1-1 of 1", arrows (disabled).

## Empty and loading
Not seen (1 record). ~15 s load.

## What opens on this page
### New Sales Channel → page "New sales channel"
Eyebrow "SALES CHANNELS · NEW", title "New sales channel" (sentence case), no header buttons. Form directly on the page background (no card): two fields side by side, "Name*" and "Description"; below, full-width select "Sales Channel*" (default "Web Store"; options "Web Store", "Sell on Marketplace"; the open list shows it as "Sell On Marketplace") with helper text "Creates a Maropost storefront channel. Name and save – you stay in Maropost." (the helper stays the same shown for Web Store); then buttons at the left: "Cancel" (outlined pill) and "Save" (filled blue pill). Screenshots: sales-channels--new.jpg, sales-channels--new-type-select.jpg. Nothing was saved. The "Sell on Marketplace" branch was not opened.
In page text there is also a hidden "New sales channel" dialog (Name*, Description, Cancel, Save) in the DOM of the list page; it was not seen on screen.

## Odd things
- Buttons of the new-channel form sit at the left under the fields, not in the header like other create pages.
- Option label casing differs: "Sell on Marketplace" vs "Sell On Marketplace".
- Subtitle under the title is present here only.
- The Type pill is black-outlined while status chips are green.

## Deviations
- Rows: live's account has the POS channel only; the replica adds seven web stores (`src/current/kit/stores.ts`, the target app's demo stores) at the product owner's ask (16 Dec 2026). A web store's Store number, Title and Edit open its own pages at General, as live (`store-admin.md`, 17 Dec 2026); Open store opens its storefront in the target app, in a new tab.
- The eyebrow is left out: it says the title again.
- Table card: a title ("All sales channels") and record count over the table, the target app's list card; no search, tabs or column picker (live has none).
- The New sales channel page and the channel editor are not built; links go through cur() to /sales-channel/new and /sales-channel/:id (the editor path is a guess; the spec gives none).
