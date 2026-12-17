# Store admin (a web store's own pages)

- **Live path:** `/commerce/:accountId/stores/:storeId/…`
- **Reached from:** Commerce › Sales Channels › a web store's row (opens its General settings)
- **Read:** 2026-12-17 on account 2000290, store #192 (account 2002172 has no web store). Read only: nothing was saved, published, connected or uploaded. No screenshots kept.
- **Generation:** new layout (rail beside the page, rounded cards, pill buttons)

A store still being set up shows "Store setup in progress" instead (`/sales-channel/:id/onboarding`: MCC account connection, MerchCloud integration, Storefront build, Checkout tenant, Cloud resource provisioning). Not rebuilt.

## Rail
- "Switch to main" (← , back to Sales Channels) · the store's name and number with a store switcher
- Themes · Pages · Blogs · Policies · Navigation
- "Campaigns": Storefront Campaigns · Page Templates
- Assets · Integrations · Store Settings

## Themes (`/themes`)
- "Current Theme": its line, the theme's picture, name, last update, "Customize" (theme builder), "Show Store"; ⋮
- "Installed Themes", "n/20 Themes Installed", "Upload Theme"; its line; columns Theme, Theme Name, Created By, Notes, Last Update, Actions (pencil + ⋮)
- Row menu: Publish, Preview, Share Preview Link, Rename, Download, Edit Code, Duplicate, Delete
- Themes In Focus: Maropost's own themes with "Add Theme"

## Pages, Blogs, Policies (`/pages`, `/blogs`, `/policies`)
- Lists: Image, Page Name / Blog Title, Status, Published At, Updated At, Actions (policies: Policy Name, Status, Updated At). Row menu: Update Status, Edit, Delete (policies have no Delete). Blogs also has "Settings".
- Editors (`/new`, `/:id`): Title *, Content (rich text), SEO Settings, and beside them Status, Template, Image Settings. Policies: title, content and status only.

## Navigation (`/navigation`)
- List: Menu Name, Menu Items (chips, "+n more"), Status, Actions; "Create a Menu"
- Editor: Menu name *, Active; "Menu structure" (Menu Page Name, Level L1 / L2, Actions) with "Add New"; row menu Add Subpage, Add Child Collection, Move up, Move down, Indent, Outdent, Hide, Remove From Menu; "Item details": Menu Page Name, Resource type, Link To *, Image source, Hide on Storefront, Remove From Menu

## Campaigns (`/campaigns`, `/campaigns/new`, `/campaigns/templates`)
- List: Campaign Name, Contact Lists, Assigned Template, Status, From, To; "Filters", "New Campaign" (the account had none)
- Add New Campaign: Campaign Details (Campaign Name *, Select Contact list) and Campaign Timeline: Before ("Manage Defaults"), During (Start Date *, Start Time *, Templates: Page *, Select Template *, "Add New Template"), After
- Page Templates: only its notice for a store with no published theme was seen

## Assets, Integrations
- Assets: pictures 15 a page, a sort select, "Upload Assets"
- Integrations: Google Analytics, HCaptcha, Google Places, Google Login, Microsoft Login, Apple Login, each a card with its state. Google Analytics' page: Measurement ID, Cancel, Connect

## Store Settings (`/settings`)
Five cards:
- **General:** the store's identity card; Business Identity, Contact Information, Address Information
- **Website Configuration:** Logo & Favicon, Cookie, Homepage SEO, and the sitemap and robots files
- **Abandoned Cart:** tabs Settings (Idle Delay, Funnel Control Mode, Sender, Reply-To) and Reports
- **Payments:** "Checkout Builder"; tabs Payment Gateway (Stripe, PayPal) and Manual Payments
- **Email Templates:** Notification event name; row menu Change Campaign, Edit Campaign, Edit Template

## Deviations
- **The target look** (product owner's ask, 17 Dec 2026): the rail is `MpSectionRail` in `shell/StoreShell.vue`, as the target's store editor has it; lists are the kit's table card; forms are cards of `MpFormGrid`. A section's own page has no eyebrow or back link (the rail says where you are); a page below one has both.
- The stores are the target app's seven demo stores (`kit/stores.ts`) and their pages, policies, menus, campaigns and pictures are read from them (`kit/storeContent.ts`, `kit/storeThemes.ts`). What is changed lasts for the visit and never reaches the demo store.
- Themes: no Notes column. Navigation's list: no Include-children column. Add Child Collection is left out: Add Subpage makes the same second level.
- Create a Menu's page, a campaign's End Date and End Time, and Page Templates' table were not seen: they follow the editor, the start fields and the builder's four page types.
- These keep their look and do nothing: Upload Theme, Download, Upload Assets, Upload Logo / Favicon / Image, Blogs' Settings, Campaigns' Filters, the sitemap and robots buttons, Connect, Add Manual Payment, and the Email Templates menu's links.
- "Not rebuilt yet", beside the rail: Edit Code, Checkout Builder, and every integration but Google Analytics.
- General leaves out the link to the store's Merchandise Cloud account.
