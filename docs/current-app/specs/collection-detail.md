# Collection Details (automated collection)

- **Live path:** `/commerce/2002172/products/collections/<id>`
- **Reached from:** Products › Collections › title link of the first row (an automated collection)
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1568×754) · screenshots: collection-detail.jpg, collection-detail--2.jpg
- **Older record:** `docs/rebuild/collections/AUDIT.md` (not compared line by line)
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "PRODUCTS · COLLECTIONS · COLLECTION DETAILS" (plain text, painted uppercase)
- Title: the collection's name ("<collection name>")
- Actions, right: "Cancel" (text) · "Save" (filled blue pill). Not pressed.

## Notices
none

## Tabs and filters
none

## Main content
Same two-column layout as the New Automated Collection form (see `collection-new.md`), filled in:
- Card "General Information": "Title*" (filled), select "Parent Collection" (empty), "Primary Description" editor (empty).
- Card "SEO Settings": a search-result preview row first (globe icon, store name in bold, line `Storefront-Collection-URL/<handle>`, then the title), followed by "Title", "Meta Description", "URL handle" (shows "/ <handle>"), "OG Title", "OG Description".
- Card "Conditions": "+ Add Rule", "Products must match:" with "All conditions" (selected) / "Any conditions", then a rule box: select "Field" ("Category"), select "Operator" ("Is equal to"), multi-select "Included Values" with a removable chip ("<value>" with ⊗), trash icon.
- Right column: card "Status" (select, "Active"), "Sales channels & templates" (plus icon, "No templates assigned. Click edit to assign channels and templates."), "Collection Image" (drop zone, "Choose file"), and "Preview" with "Found 0 Products" and a select "Select Sales Channel" (in the page text; not seen in the viewport).

## Row actions
none

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
Nothing further opened; controls match the New Collection dialogs (Sales channels, status).

## Odd things
- Tab title "Maropost - Product Collection Edit", although the on-page eyebrow says "Collection Details".
- "Found 0 Products" in Preview although the rule is set.
- The page has no delete or Duplicate control; Cancel and Save only.

## Deviations
- Same as collection-new (shared `CollectionForm.vue`): fewer editor tools, no sticky title bar.
- Filled from the list's sample row by id (rule on Category = the row's title); Preview's select has no sales channels to offer.
