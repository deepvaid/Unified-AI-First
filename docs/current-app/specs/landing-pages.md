# Landing Pages

- **Live path:** `/accounts/2002172/landing_pages` (New Page chooser: `/accounts/2002172/landing_pages/template`)
- **Reached from:** left menu › Marketing › Acquisition › Landing Pages (page title "Maropost - Landing Pages")
- **Captured:** 2026-12-15 · window 1728×831 (screenshots 1568×754) · screenshots: landing-pages.jpg, landing-pages--type-filter.jpg, landing-pages--select-template-loading.jpg, landing-pages--select-template-usage.jpg, landing-pages--select-template-industry.jpg, landing-pages--my-templates.jpg
- **Older record:** `docs/rebuild/landing-pages/AUDIT.md` (this account has no pages; the table is empty; the Select Template page is described from today)
- **Generation:** old layout (text eyebrow, uppercase buttons)

## Top of page
- Eyebrow: "My Landing Pages" (plain text)
- Title: "Landing Pages" (no count)
- Folder icon tab pinned at the left edge by the title (DOM "New Folder"), same control as Contact Lists
- Right, in order: select showing "All" (editor type filter; options in order: All, WYSIWYG, Drag & Drop (Legacy), Drag & Drop) · "New Page" (painted uppercase "NEW PAGE", filled near-black) → page `/landing_pages/template`

## Notices
none

## Tabs and filters
Only the editor-type select. No search.

## Main content
White bordered card table, no title. (No checkbox header was seen, unlike Acquisition Forms.)
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | as written | page name | no arrow | left |
| 2 | Editor Type | as written | text (WYSIWYG / Drag & Drop …) — not seen | no arrow | left |
| 3 | Domain Status | as written | status (not seen) | no arrow | left |
| 4 | Publish At | as written | date (not seen) | no arrow | left |
| 5 | Expire At | as written | date (not seen) | no arrow | left |
| 6 | Updated At | as written | date (not seen) | no arrow | left |
| 7 | Actions | as written | row menu (not seen) | no | right |

## Row actions
Not seen (no rows).

## Footer and pagination
"Rows per page:" (10) · "–" · prev/next chevrons (disabled).

## Empty and loading
One centred grey row "No data available". No illustration or call to action.

## What opens on this page
### Editor type select → menu (landing-pages--type-filter.jpg)
Options: All · WYSIWYG · Drag & Drop (Legacy) · Drag & Drop.
### Folder tab → left panel
Same as Contact Lists / Acquisition Forms (toggle "Always Open", "+ New Folder", a folder row for this section, ✕); not re-opened here.
### New Page → page "Select Template"
- Breadcrumb "My Landing Pages" (link) › "Select Template"; title "Select Template" (left aligned, h1).
- Tabs (painted uppercase, light-blue selected underline): "LIBRARY" (default) · "MY TEMPLATES".
- Library tab (landing-pages--select-template-loading.jpg, -usage.jpg, -industry.jpg): two columns. Left rail (about 270px): heading "Categories" with a link-button "Clear All" (grey, right), then three collapsible groups, headers painted uppercase with chevrons: "USAGE", "INDUSTRY", "SEASONAL". USAGE opens a checkbox list in this order: Newsletter, Events, Product-Promotion, Service-Promotion, Dark-Mode-Optimized. INDUSTRY: E-Commerce, Fashion, Beauty-Cosmetics, Manufacturing, Computer-Internet, Business-Services, Music, Luxury, Home_garden, Financial-Money, Pets-And-Animal-Care, Small-Business. SEASONAL opened with no items rendered. Labels are shown exactly like that (hyphens, underscore). Right: a card grid, five cards wide (cards overflow the right edge of the window and are cut off), first card "Blank Template" with a grey image placeholder, text "Start from scratch" and a filled black button with a pencil icon "Start Designing" (painted uppercase "START DESIGNING"); the other cards are tall template previews (full-length email-like page images, no title visible); while loading they show grey skeleton bars.
- Page foot: "Back" (outlined, painted uppercase).
- My Templates tab (landing-pages--my-templates.jpg): at the top right of the page a filled button "Start From Scratch" (painted uppercase "START FROM SCRATCH"); a table card with headers "Name" · "Updated At" · "Created At" · "Actions", empty text "No data available", "Rows per page: 10" "–"; below the card an outlined "Back" button.
Clicking "Start Designing" or a template was not done (it would create a page).

## Odd things
- The library grid runs off the right edge of the window (no right gutter) and the template previews are full-page screenshots of very different heights.
- Category labels keep hyphens and an underscore ("Home_garden"), i.e. raw slugs.
- "Start from scratch" appears twice in two shapes: card button "Start Designing" (Library) and "Start From Scratch" (My Templates).
- Casing of the "Back" button is DOM lowercase "back" painted uppercase.

## Deviations
- Sample rows: live is empty; five invented pages follow the older record (docs/rebuild/landing-pages/AUDIT.md), with today's columns. Domain Status is `MpStatusChip` outlined; Name is a link.
- Row menu (Verify Domain, Preview Landing Page, Duplicate Landing Page, Delete Landing Page Permanently) and the delete confirm come from the older record; the confirm is not verified live. Verify Domain, Duplicate and Delete act on the sample rows.
- Folder tab opens a `MpDrawerWrapper` instead of live's left panel.
- New Page links to `/landing_pages/template` via `cur()`; Select Template (Library / My Templates) is not built in this round.
