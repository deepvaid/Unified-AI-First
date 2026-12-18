# Landing Pages: Select Template

- **Live path:** `/accounts/2002172/landing_pages/template` (the tabs are `#library` and `#mytemplate` anchors; the path does not change)
- **Reached from:** Landing Pages (`/landing_pages`) › "New Page" (a link, DOM "New Page")
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: landing-page-template.jpg, landing-page-template--usage.jpg, landing-page-template--industry.jpg, landing-page-template--seasonal.jpg, landing-page-template--my-templates.jpg, landing-page-template--2.jpg
- **Older record:** `docs/rebuild/landing-pages/AUDIT.md`
- **Generation:** old layout (text breadcrumb, uppercase tabs and buttons)

## Top of page
- Breadcrumb: "My Landing Pages" (link to `/landing_pages`) > "Select Template" (plain text)
- Title: "Select Template" (left-aligned, bold, no count)
- Actions: on the Library tab none; on My Templates, right side: "Start from scratch" (DOM; painted uppercase "START FROM SCRATCH", filled near-black)

## Notices
none

## Tabs and filters
Tabs under the title, hairline below, underline on the active one, painted uppercase: "Library" (DOM; selected on load, blue) · "My Templates".
Library tab, left column "Categories" (h3) with "Clear All" (muted link, right) over three collapsible white cards. Only one opens at a time (opening one closes the others). Each option is a checkbox (unchecked) with a label:
- "Usage" (DOM; painted uppercase "USAGE"): Newsletter, Events, Product-Promotion, Service-Promotion, Dark-Mode-Optimized
- "Industry": E-Commerce, Fashion, Beauty-Cosmetics, Manufacturing, Computer-Internet, Business-Services, Music, Luxury, Home_garden, Financial-Money, Pets-And-Animal-Care, Small-Business
- "Seasonal": Fashion-Week, Christmas, Fathers-Day, Seasonal-Promotion, Spring, Labor-Day, Fall, Cyber-Monday, Mothers-Day, Valentines-Day, Memorial-Day
All closed on load; chevron down/up at the right of each header. Option labels are raw slugs (hyphens, one with an underscore).

## Main content
Library: a masonry of five columns of white bordered cards, to the right of the Categories column, running past the right edge of the window (the page does not shrink them; the fifth column is cut off at 1568px). Each card is a tall screenshot of an email-style template with no title or caption. First card is special:
- "Blank Template" (h3, bold, centred) · "Start from scratch" (muted) · a grey image placeholder circle above · "Start Designing" (DOM; painted uppercase, filled near-black, pencil icon on the left, centred)
The other cards: Father's Day camera sale, Valentine's jewellery, Mother's Day skincare, pet food, social media welcome, national garden month, Christmas, Easter sale, Labor Day cars, Memorial Day etc. Some cards load blank (white) first. The page scrolls as a whole; the Categories column scrolls away with it (not sticky).
My Templates: a table, not in a card, no title: columns "Name", "Updated At", "Created At", "Actions" (as written, no sort arrows); the account has none, so one centred muted row "No data available". Pagination "Rows per page:" "10" select, "–", prev and next chevrons (disabled).
Under the My Templates table: "Back" (DOM; painted uppercase, outlined, dark border) → back to the Landing Pages list.

## Row actions
Template cards are the click targets (not clicked: would start a page). No hover state recorded.

## Footer and pagination
Library: none. My Templates: "Rows per page:" 10 · "–".

## Empty and loading
My Templates: "No data available". Library cards load their pictures late.

## What opens on this page
### Usage / Industry / Seasonal → inline checkbox list (screenshots -usage, -industry, -seasonal)
Opens inside the sidebar card; the others collapse. Nothing changes the card grid until a box is ticked (not ticked).
### My Templates → tab (screenshot -my-templates)
See Main content.

## Odd things
- The Library tab has a "Back" button in the DOM, shown under My Templates; on the Library tab it is below the endless card list.
- "Start from scratch" exists twice: the Blank Template card on Library, and the top-right button on My Templates.
- Category labels show slugs, not sentence-cased words.

## Deviations
- Template cards: a design-system placeholder plus the template's name; live shows a tall screenshot with no caption. The grid is three columns, not live's five that run past the window edge.
- Blank Template's picture circle is an avatar with an image icon.
- Library has no Back button (live's sits under its endless card list); My Templates has it.
- Cards and Start Designing / Start from scratch do nothing.
