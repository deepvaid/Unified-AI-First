# Tags (Ticket Tags)

- **Live path:** `/service/2002172/tags`
- **Reached from:** Settings › Service › "Ticket Tags" (the page itself is titled "Tags")
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-ticket-tags.jpg, settings-ticket-tags--new-drawer.jpg
- **Older record:** none
- **Generation:** new layout (Service module version, same frame as Reply templates and Ticket Types)

## Top of page
- Breadcrumb: "Settings" (link) · "Tags" (current), painted uppercase.
- Title: "Tags".
- Actions, right side: "NEW TAG" — DOM text "New Tag", filled blue pill, painted uppercase, no icon → opens a right drawer.

## Notices
none.

## Tabs and filters
none.

## Main content
One rounded white card holding only the table (no card title or count).
| # | Header | Painted | Cell type and format | Sortable? | Align |
| 1 | Name | uppercase | tag name (not seen; account has none), probably a coloured chip | no | left |
| 2 | Created At | uppercase | date (format not seen) | no | left |
| 3 | Updated At | uppercase | date (format not seen) | no | centre |
| 4 | Actions | uppercase | row actions (not seen) | no | right |
No checkbox column.

## Row actions
Not seen (0 records).

## Footer and pagination
"Rows per page:" select (10) · "0-0 of 0" · previous / next chevrons (disabled).

## Empty and loading
Empty row text inside the table: "No records found".

## What opens on this page
### "NEW TAG" → right drawer (about 480 wide; dimmed page behind)
- Title "New Tag" with ✕ at the right; hairline under header.
- Intro (small text): "Create tags so that you can mark tickets."
- "Tag Name" — text input (floating label, no star).
- "Tag Color" — a heading and a row of eight square colour swatches (rounded 4px, about 24 px). In order: light blue (selected by default, with a white check mark in a blue outlined frame), green, pale grey-blue, yellow, purple, blue, orange, red.
- "Use Custom Color" — a heading and a field with a colour square on the left, a divider, and a hex value, default "#4C9AFF" (the selected swatch's hex; changes with the swatch).
- A small outlined pill "Tag preview" (shows the tag's name and colour as it will look; here in the default light blue).
- Hairline, then right-aligned: "Cancel" (outlined pill) and "Save" (filled blue pill, disabled until a name is typed).

## Odd things
- Nav card says "Ticket Tags", page and breadcrumb say "Tags".
- Tag preview is a live chip, not a field.
- The drawer sits at the same width as Reply templates' drawer; Ticket Types' is narrower.

## Deviations
- Swatches are round icon buttons (live: 4px-rounded squares); swatch and hex values are live's own colour data.
- "Use Custom Color" is a read-only field showing the hex (no colour square, not editable); "Tag preview" is an `MpTagChip` showing the typed name once there is one.
- Row cells and actions were never seen (0 records): the table is empty.
