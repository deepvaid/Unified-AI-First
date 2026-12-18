# Segments

- **Live path:** `/accounts/2002172/segments` (New Segment: `/accounts/2002172/segments/next-gen`)
- **Reached from:** left menu › CDP › Segments (page title "Maropost - Segments")
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: segments.jpg, segments--builder-filter.jpg, segments--row-menu.jpg, segments--new.jpg, segments--new-ai-drawer.jpg, segments--ai-prompts.jpg, segments--category-menu.jpg, segments--add-criteria.jpg
- **Older record:** `docs/rebuild/new-segment/AUDIT.md` (today "New Segment" opens the Next Gen builder directly; there is no legacy/next-gen chooser on the button)
- **Generation:** old layout (text eyebrow, uppercase buttons)

## Top of page
- Eyebrow: "My Segments" (plain text)
- Title: "Email Segments" (no count in the title)
- Folder icon tab pinned at the left edge by the title (grey; DOM "New Folder"), same as Contact Lists
- Next to the title: outlined "View Archives" (painted uppercase)
- Right, in order: select showing "All" (small outlined select with caret; filters by builder: options "All", "Builder (Legacy)", "Builder (Next Gen)") · "New Segment" (painted uppercase, filled near-black) → page `/segments/next-gen`

## Notices
none

## Tabs and filters
The builder select above is the only filter. No search.

## Main content
White bordered card table, no title. Hover reveals drag handle and a row checkbox at far left.
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | as written | segment name text | no arrow | left (indented to leave room for hover handle) |
| 2 | Builder | as written | text "Next Gen" or Legacy | no arrow | left |
| 3 | Contacts | as written | integer count | no arrow | right |
| 4 | Created At | as written | date "MMM DD, YYYY at hh:mm AM" | no arrow | left |
| 5 | Updated At | as written | date "MMM DD, YYYY at hh:mm AM" | no arrow | left |
| 6 | Action | as written (singular, unlike other tables' "Actions") | kebab icon button | no | right |

## Row actions
Kebab menu (icons at left; menu opens off the right edge): "Export Segment" · "Edit Segment" · "Archive Segment" · "Delete Segment Permanently" · "Create a Duplicate Segment" · "Refresh Count". Row click not tested.

## Footer and pagination
"Rows per page:" (10) · "1-1 of 1" · prev / next chevrons.

## Empty and loading
Not seen (one segment).

## What opens on this page
### New Segment → page "New Next Gen Segment" (segments--new.jpg)
Opens with a right drawer already on top (below); close it to reach the builder.
- Breadcrumb "My Segments" (link) › "New Next Gen Segment"; title "New Next Gen Segment".
- Row: "Segment Name *" (wide outlined text) and, right, a toggle on by default "AND (Match all)".
- Toggle (off) "Include all active contacts" with (i) icon.
- Card "Rule 1" with a drag handle at left. Inside a white criteria row: drag handle, outlined select "Select the category *" (floating label; options: Contact Attributes, Purchase Activity, Membership, Relational Data, Site Visits, Campaign Activity — segments--category-menu.jpg), and a trash icon button (grey square) at the right.
- Under the criteria: "+ Add Criteria" (text button, painted uppercase "ADD CRITERIA") and a green pill "Build with AI" (network icon, painted uppercase "BUILD WITH AI") → opens the AI drawer.
- Adding a criteria inserts a joiner between rows: two pills "OR" (selected, light blue) and "AND" (disabled grey) (segments--add-criteria.jpg), then a second criteria row.
- Below the rule card: "+ Add Rule" (painted uppercase "ADD RULE").
- Text: bold "Total criteria count: 1/100"; helper "You can select nested segments with a maximum total of 100 filters. Having a high filter count affects the performance of the segment negatively."; "Note: Segments are calculated using Eastern Time (ET)".
- Footer buttons: "Cancel" (outlined) and "Save" (disabled grey), painted uppercase.
### Build with AI → right drawer (segments--new-ai-drawer.jpg, segments--ai-prompts.jpg)
18 Dec update: the five-row description below is the original `2002172` capture. The replica uses the nine rows seen on `2000290`; see [segment-builder](segment-builder.md) for wording and the preview boundary.

Opens automatically on arrival (about 780px wide, scrim). Title "Build Segments with AI", ✕ at right. Text: "This feature uses natural language processing to build segments using human readable sentence structure. This currently supports a limited set of records - " + blue link "Learn More". Accordion "Describe Segment Rule or Select Prompt*" (open) containing: outlined button "Segment Prompts" (refresh icon, painted uppercase) at right; text field "Segment Rule*" with magnifier at right and counter "0/1000". Focusing the field lists five sample prompts (sentences like "New subscribers within the last 30 days", "Subscribers who have not clicked or opened an email in the last 30 days", "Subscribers who have not purchased in the last 30 days", "Contacts whose domain is <domain>", "Subscribers who have purchased at least 3 times in the last 90 days"). Buttons "Preview Rule" and "Generate" (disabled, painted uppercase). A second collapsed accordion "Preview Segment Rule".
### Folder tab → panel
Same folder panel as Contact Lists (not re-opened here).
### Kebab → menu
As listed.

## Odd things
- The page's title is "Email Segments" though the left menu says Segments; the eyebrow says "My Segments".
- The AI drawer opens on top of the new segment page without being asked.
- Column header is "Action" here but "Actions" on Contact Lists and All Contacts.
- Row menu includes a permanent delete with the wording "Delete Segment Permanently".

## Deviations
- Hover drag handle and row checkbox left out (the kit table has no select column).
- Folder tab opens as a right `MpDrawerWrapper`, not a left panel.
- Kebab items other than Edit Segment (links to next-gen) and Delete Segment Permanently do nothing. View Archives links to `/archive?filter=segments`.
- Sample segment is "Recent buyers", not live's name.
