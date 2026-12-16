# Email Content: Select Template

- **Live path:** `/accounts/2002172/contents/template?folder` (a bare `?folder` query; the tabs do not change the path)
- **Reached from:** Email Content (`/contents`) › "New Content" (a button; "My Templates" on the same list goes to the same page, not tried separately). Page title "Maropost - Content Templates"
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: email-content-templates.jpg, email-content-templates--usage.jpg, email-content-templates--my-templates-loading.jpg, email-content-templates--my-templates.jpg
- **Older record:** `docs/rebuild/email-content/AUDIT.md`
- **Generation:** old layout (text breadcrumb, uppercase tabs and buttons)

## Top of page
- Breadcrumb: "My Email Contents" (link to `/contents`) > "Templates" (plain text)
- Title: "Select Template" (below the onboarding notice, left-aligned, bold, no count)
- Actions: Library tab none; My Templates tab, right of the title: a select "All" (outlined, small) · "New Template" (DOM "New Template", painted uppercase, filled near-black) · "Start from Scratch" (DOM "Start from Scratch", painted uppercase, filled near-black)
- On My Templates a folder icon tab appears pinned at the left edge of the content (DOM "New Folder", capitalize); it opens the left folder panel ("Always Open" toggle, "New Folder", folder "My Content Templates"), as on other foldered lists (panel not opened)

## Notices
Onboarding card between breadcrumb and title: light blue, full content width, text "Onboarding: Create an email" (bold) / "You're completing this task as part of **Connect with Your Customers** onboarding process" / "7 of 16 completed" with "44%" at the right of a blue progress bar; at the far right a link "View all tasks" (DOM; painted uppercase? DOM reads "View all tasks", computed uppercase on the button, shown as "View all tasks →" with an arrow). Not dismissible. Appears on both tabs.

## Tabs and filters
Tabs, painted uppercase: "Library" (selected on load) · "My Templates".
Library, left column "Categories" with "Clear All" at the right, four collapsible cards (all closed on load; opening one closes the others; chevron down/up). Options are checkboxes with sentence-case labels:
- "Industry": Automotive, Beauty & Personal Care, Culture, E-Commerce, Education, Computer Internet, Electronics, Fashion, Food And Beverage, Health And Wellness, Home Garden, Luxury, Marketing & Design, Media & Entertainment, News, Blog & Magazines, Non Profit, Others, Pets And Animal Care, Photography, Publishing, Manufacturing, Small Business, Sports, Travel, Transportation Storage
- "Automated": Abandoned Cart, Activation, Confirmation, Notification, Discovery, Thank You, Transactional, Welcome
- "Seasonal": April Fool’s Day, Back To School, Black Friday, Christmas, Cyber Monday, Earth Day, Easter, Fall, Fashion Week, Father’s Day, Global Observances & Celebrations, Holiday, Labor Day, Mother’s Day, New Year, Seasonal Promotion, Spring, St. Patrick’s Day, Valentine’s Day, Winter
- "Usage": Animated, Business Services, Dark Mode, Delivery, Events, Instagram Bio, Mystery, Newsletter, Product Launch, Product Promotion, Re-Engagement, Service Promotion, Survey, Teaser, Tutorial
Card headers are DOM "Industry", "Automated", "Seasonal", "Usage", painted uppercase. Nothing ticked by default.

## Main content
Library: five-column masonry of white bordered cards to the right of Categories; the fifth column runs off the right edge at 1568px. First card is "Blank Template" (h3, centred) · "Start from scratch" (muted) · grey image placeholder circle · "Start Designing" (painted uppercase, filled near-black, pencil icon). The other cards are tall screenshots of email templates (abandoned cart, back to school, Father's Day, etc.) with no title or caption.
My Templates: table directly on the page (no card), columns "Name", "Created By", "Editor Type", "Updated At", "Created At", "Actions" (as written, no sort arrows); empty here: one centred muted row "No data available". A "Loading... Please wait" row with a progress line shows first. Below: "Back" (DOM, painted uppercase, outlined) → back to the list.

## Row actions
Not seen (no templates). Library cards are click targets (not clicked).

## Footer and pagination
My Templates: "Rows per page:" 10 · "–" (or "1-0 of 10" while loading) · prev/next chevrons disabled.

## Empty and loading
"No data available" on My Templates.

## What opens on this page
### Categories card → inline checkbox list (screenshot -usage)
### My Templates "All" select → menu (screenshot -my-templates)
Options in order: "All" (selected), "Drag & Drop", "WYSIWYG", "Drag & Drop (Legacy)".
### New Template / Start from Scratch / Blank Template → editor (not opened; would start a content)

## Odd things
- The same page serves "New Content" and "My Templates", titled "Select Template" with breadcrumb "Templates".
- Category labels here are sentence-cased words with curly apostrophes, unlike Landing Pages' hyphenated slugs; the order of cards differs (Industry, Automated, Seasonal, Usage).
- "Start from scratch" appears three ways: Blank Template card, "Start from Scratch" button, plus "New Template".

## Deviations
- Onboarding card: sits under the title row (the kit's page head puts the title first); live puts it between breadcrumb and title. It is `MpProgressCard`, so its look (percentage ring) differs from live's bar.
- Folder icon button sits left of the title (the kit's `#lead`), not pinned at the content edge; its drawer holds Always Open, New Folder and "My Content Templates".
- Template cards: placeholder plus a name, three columns, as Landing Pages' Library. No Back button on Library.
- New Template, Start from Scratch, Start Designing, the cards and the type select's filtering do nothing (no templates to filter).
