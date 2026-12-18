# Log Inspector

- **Live path:** `/accounts/2002172/get_logs` (browser tab title "Get Logs")
- **Reached from:** left menu › Analytics (flyout) › Log Inspector
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: log-inspector.jpg, log-inspector--search-field-menu.jpg
- **Older record:** none
- **Generation:** other: legacy page (small grey type, square grey "Search" button, no eyebrow, no title, no card), shown inside the new shell. It is not in the new layout at all. The page took about 15 s to appear (grey scrim with a spinner first).

## Top of page
No eyebrow and no title: the content area starts with an empty grey strip, then a white toolbar band (full width of the content, ~30px tall) holding, right-aligned: a small select "All" (tiny arrow), a text input (no placeholder, no label), and a "Search" button (dark grey filled, square-cornered, small white text, not uppercase).

## Notices
none

## Tabs and filters
- Select "All" → list (below). Text input beside it. "Search" button applies them (not pressed, nothing typed).

## Main content
A light grey panel with a hairline border, inset from the page edges, holding a table with no card, no title, no record count. Header cells are tiny uppercase grey text with vertical hairline separators:
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Log Type" | uppercase | not seen | yes (up/down arrow icon) | left |
| 2 | "Log Subtype" | uppercase | not seen | yes | left |
| 3 | "Message" | uppercase | not seen | yes | left |
| 4 | "Status" | uppercase | not seen | no | left |
| 5 | "Remote IP" | uppercase | not seen | no | left |
| 6 | "Created At" | uppercase | not seen | yes | left |
| 7 | "Payload" | uppercase | not seen | no | left |

## Row actions
Not seen (no rows).

## Footer and pagination
None visible (no pager in the empty state).

## Empty and loading
Centred text in the table body: "No data found". Loading: the content area greys out with a white spinner.

## What opens on this page
### "All" select → dropdown list
Small white list under the select with options in order: "All" (highlighted), "Campaign Name", "Created At", "Email", "Log Type", "Log Subtype", "Message", "Remote IP" (the list is cut by a scroll area after "Remote IP"; further options may follow, not confirmed). It chooses which field the search text applies to. Screenshot: log-inspector--search-field-menu.jpg.

## Odd things
- No page title or eyebrow at all, unlike every other Analytics page.
- Small type and square button are from an older style; the table sits in a grey panel, not a white card.
- Search options (Campaign Name, Email) do not match the column list (there is no Campaign Name or Email column).
- Tab title "Get Logs" differs from the menu name "Log Inspector".

## Deviations
- Page has no title; a visually hidden h1 "Log Inspector" is added.
- Legacy small grey type, square Search button and grey panel are drawn in the design system (filled primary button, card). Empty state is the design system's empty state with live's sentence "No data found" (icon added by the component).
- Search does nothing (no rows). Sort arrows on the four sortable headers come from the table.
