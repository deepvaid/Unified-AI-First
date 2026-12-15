# Dynamic Content

- **Live path:** `/accounts/2002172/dynamic_contents` (new: `/dynamic_contents/new`)
- **Reached from:** left menu › Marketing › Content › Dynamic Content
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: dynamic-content.jpg, dynamic-content--new-loading.jpg, dynamic-content--new-editor.jpg
- **Older record:** `docs/rebuild/content-reporting/dynamic-content/AUDIT.md` (not compared in detail)
- **Generation:** old layout (text breadcrumb, uppercase black buttons, Vuetify 2 table)

## Top of page
- Breadcrumb: "My Dynamic Content" (plain text)
- Title: "Dynamic Content" (no count)
- Right of the title: outlined button "View Archives" (painted uppercase) → Archives page (not opened)
- Actions, right side: "New Dynamic Content" — filled black, painted uppercase; it is a link → `/dynamic_contents/new`

## Notices
none

## Tabs and filters
none. No search, no select, no folder panel.

## Main content
Table in a white card, no card title.
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | (checkbox column, empty header) | — | select checkbox | no | left |
| 2 | "Name" | as typed | link | not seen | left |
| 3 | "Number of Segments" | as typed | number | not seen | right |
| 4 | "Created At" | as typed | date | not seen | right |
| 5 | "Updated At" | as typed | date | not seen | right |
| 6 | "Actions" | as typed | row menu | no | right |

## Row actions
Not seen: the account has no dynamic content.

## Footer and pagination
Inside the card: "Rows per page:" select "10", "–", previous and next chevrons (disabled). The select did not open a list while the table was empty.

## Empty and loading
Empty text: "No data available" (centred, grey).

## What opens on this page
### New Dynamic Content → page "New Dynamic Content" (`/dynamic_contents/new`), first screen only
Page shows a spinner over a dimmed page for several seconds first (`dynamic-content--new-loading.jpg`). Breadcrumb "Dynamic Content > New Dynamic Content" ("Dynamic Content" is a blue link). Title "New Dynamic Content". Field "Name*" (text, full width) with hint "Must only contain lowercase alphabets, numbers or underscores.". Section heading "Original Content Preview" with text "This content will be displayed to the contacts who do not fall into any of the below segment groups (under rules).". A select "Content Feed". Then a rich-text (CKEditor-style) editor with Source button, a three-row toolbar (Styles, Format, Font, Size selects) and a row of tag dropdowns: "Campaign Tags", "Contact Tags", "Other Tags", "Dynamic Areas", "Table Tags", "Coupon Tags", "Product Feed Templates Tags". Below the editor a "Preview" button (painted uppercase). Then a block "Rule 1" with a select "Segment *", another "Content Feed" select, another editor with the same toolbar and a "Preview" button. At the foot: "Add New Rule" (painted uppercase), "Cancel", "Save" (painted uppercase). Nothing typed or saved. Screenshot: dynamic-content--new-editor.jpg.

## Odd things
- The first-screen table has an empty-header checkbox column but the Number of Segments / dates are right-aligned while Name is left.
- Editor page is a long scrolling form with two full editors.

## Deviations
- Live list is empty; four fictional sample rows are shown, in the older record's layout (kebab: Archive Dynamic Content, Edit Dynamic Content). Dates drawn as YYYY-MM-DD.
- Breadcrumb drawn as the shared uppercase line; "View Archives" sits in the title-append slot.
- Editor page: MpRichTextArea replaces the CKEditor (basic toolbar; the seven tag dropdowns become its one "Insert tag" menu with seven groups; no Source button, Styles/Format/Font/Size selects). Loading spinner screen not built. Preview and View Archives do nothing. Content Feed / Segment options are fictional.
- Add New Rule adds another Rule card.
