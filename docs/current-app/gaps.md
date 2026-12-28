# The current app at `/current`: gaps

What the replica could not take from the live app, and where it had to depart from it. Each screen's
own departures are in its spec under `## Deviations`; this file holds what is wider than one screen.
For LiquidSky, the "Missing components" list is the one to read.

## Missing components

- **Folder panel from the left.** The older lists (Email Campaigns, Contact Lists, Segments, Journeys,
  Email Content, Acquisition Forms, Landing Pages) open an untitled folder panel from the page's left
  edge, with an "Always Open" pin, that collapses the app's sidebar while open. The design system's
  only side panel is `MpDrawerWrapper`, from the right and titled, so the replica uses it with the
  title "Folders". A left, pinnable panel is a Transitional candidate if LiquidSky must keep it.
- **Accordion / expansion panels.** eRFM's Settings drawer lists definitions that expand in place. The
  design system has no accordion (LiquidSky's map also has none: `qa:export` reports "expansion-panels
  — 0 stories"), so the replica uses Vuetify's `v-expansion-panels` with the theme's defaults.
- **Choropleth world map.** A campaign report's "Clicks by Country" card shades a world map by clicks,
  with a 0–max colour scale and + / − zoom. The design system has no map component (the sandbox's
  Live View draws its own from `src/assets/geo/`, outside the system), so the replica keeps only the
  card's "Top Countries" panel (`docs/current-app/specs/campaign-report.md`).
- **A full rich-text toolbar.** Live's rich-text fields (product, kit, collection, gift card, price
  list, manual payment method and dynamic content forms) carry about twenty tools: undo and redo,
  paragraph style, strike, highlight, button, image, table, font size and family, colour, alignment,
  indent, rule, code and template. `MpRichTextArea` has a fixed, shorter toolbar (bold, italic,
  underline, lists, link, quote, insert tag), so the replica's fields show only those.
- **Docked chat popup.** The DaVinci pill's "Co-pilot" opens a chat panel docked at the bottom right
  (blue header with Conversations, Expand and Close; greeting, four suggestion buttons; a composer with
  Dictate and Send; "Powered by Maropost"), with the page usable behind it. At the owner's request
  on 18 Dec, the replica uses the target's right sidebar instead, temporary on small screens.
  The sidebar and full screen share one local chat, keeping history and drafts
  within the originating account. No voice or live service (`specs/davinci-pill.md`).

- **Flow canvas.** The Journey Builder draws a journey as step tiles joined by arrows on a grid, with
  a palette to drag steps from, handles to connect them and copy / remove badges on a selected step.
  The design system has no flow or graph canvas (the sandbox's `JourneyFlowColumn` is a single column
  for future Maropost, not a free canvas), so the replica draws its tiles as buttons and its arrows as
  SVG on tokens (`docs/current-app/specs/journey-builder.md`).
- **Emoji picker.** Subject and preheader fields (the email campaign wizard, the A/B wizard, the
  journey's Send Email) carry a smiley button that opens an emoji picker. The design system has none:
  both campaign wizards open a list of eighteen (`campaigns/new/email/EmojiButton.vue`), and the
  journey's smiley opens nothing.

## Not captured (live, 15 Dec 2026, account 2002172)

- **Ticket detail:** the account has no tickets, so no ticket page could be opened. The August record
  `docs/rebuild/service-tickets/AUDIT.md` (another account) is the only description.
- **Find or Ask results:** with nothing typed the field opens no panel; typing was not allowed during
  capture. The replica's field focuses and opens nothing; typing finds pages and settings only.
- **Dashboard › Add Widget:** read on account 2000290 (21 Dec 2026) and rebuilt: a menu of the
  widgets not on the dashboard; one click puts a widget first, and widgets drag to a new place. Not rebuilt: saving the layout
  past the visit.
- **Dashboard › Commerce** (16 Dec 2026): built from the dev team's screens of the phase-one
  dashboard, not live (which still shows "Content Coming Soon"). Not in those screens: the Campaigns
  tab (a "Not rebuilt yet" panel), Export's menu (the button opens nothing), where Open store goes,
  and the store and range pills' full lists (the replica offers Online Store and POS, and since
  21 Dec 2026 the target dashboard's date menu: more ranges, Group by and Compare with; the dev
  team's own menu was not seen, UAT's Commerce tab not being the phase-one dashboard). The status rows of Total Orders have no coloured dot and Gross Margin's line no point
  on each day, because the dashboard widgets draw neither.
- **Tables with no rows on the account:** Email Campaigns, Image Library, Campaign Reports, Custom
  Reports, Acquisition Forms, Landing Pages, Price Lists, Tickets. Their cells and row menus come
  from older records where one exists (Email Campaigns: `docs/uat-parity/marketing-flow-specs.md` §2),
  otherwise the replica shows the live empty state.
- **Records the account has none of** (round 5): Dynamic Content, Image Library and Landing Pages have
  no rows, so their edit pages (`/dynamic_contents/:id/edit`, `/image_groups/:id/edit`,
  `/landing_pages/:id`) were not seen and their links still land on "Not rebuilt yet". Acquisition Forms
  has none either: only its builder's first step, reached from "Create from scratch", was recorded.
- **Journey creation past Journey Selection** (round 7): the template dialogs were seen; their CREATE
  (refused by the auto-mode safety check) and the "Create from scratch" card were not clicked, and the
  wizard and the scratch form bounce to Journey Selection when loaded by address. The Journey Templates
  wizard, Journey Settings (scratch, Build with AI) and Edit Journey Settings come from the September
  record `docs/rebuild/new-journey/AUDIT.md`.
- **A/B email wizard, step 2** (round 7): its labels, icons and buttons were read from the live page's
  markup (present, hidden, while step 1 shows); its layout, Winning Criteria options and ⓘ texts come
  from the August record.
- **Email campaign wizard, steps 2–4** (round 6): moving past Details needs a name and subject typed,
  and Content and Schedule need Save on Contacts, which creates a draft campaign; UAT was not changed
  (Deepak's choice, 16 Dec). Contacts, Content, Spam Check, Schedule and Review come from the August
  record `docs/rebuild/new-campaign/AUDIT.md` (same path, another account), whose Details step matches
  today's word for word.
- **Journey steps' settings** (round 6): the account's journeys hold only Abandoned Cart, Send Email
  and End, which were opened. The other steps' settings come from the September record of a newer
  builder (`docs/rebuild/journey-builder/AUDIT.md` §6) where it has them; fourteen steps have no record.
  Exit's confirm is a browser box from an embedded frame whose text could not be read.
- **API Keys, JSON Web Token, SFTP Access, SFTP Import and Export** (Settings › Connections): never opened,
  because they show the account's live keys and credentials. Their cards land on "Not rebuilt yet", except
  API keys, which is the page the One account menu proposal draws (`specs/settings-api-keys.md`).

## Shell departures

- The logo goes to the dashboard (live: not a link).
- **The top bar has the new account menu**, ahead of live (the product owner's ask, 28 Dec 2026): the account
  button, the "?" Help menu, and Settings in the user menu in place of the gear. What moved and what was left
  out is in `specs/shell.md` › Deviations.
- **The Dashboard is drawn in the target look** (the product owner's ask, 16 Dec 2026): phase one of
  the live dashboard. The left menu's Dashboard opens the account's dashboards (Marketing, Service,
  Commerce, Retail, those it subscribes to, from `src/current/kit/subscriptions.ts`) instead of going
  straight to the page, and a segmented switch in the page's header shows them all, one click each, in place of live's tab row. In
  the collapsed rail, Dashboard opens its flyout on hover like the other groups and has no highlight
  of its own.
- **Page heads, table heads and folders in the target look** (the product owner's ask, 16 Dec 2026;
  recipe.md says how far): the trail is the eyebrow with a back link, not live's linked breadcrumb;
  each table card has a title and record count; the pages live files in folders have the target's
  folder menu, Manage folders and a "Move to folder" row action (live: a folder panel left of the
  page, and a row is dragged into a folder). Checked against UAT that day so nothing live lacks was
  added: no table search beyond live's, no column picker, no new tabs or filters.
- **More stores than live's account has.** Sales Channels and the Commerce dashboard's store picker
  list seven web stores (`src/current/kit/stores.ts`: the target app's demo stores Vitaheal,
  Northfold, Torqline, Lumos Home, Aurora Outdoor, Daybloom, Hallonvik) besides the account's POS;
  live's account 2002172 has POS only. A row opens the store's own pages
  (`specs/store-admin.md`); Open store opens its storefront in the target app, in a new tab
  (`paths.ts` `storefrontUrl`, the one address outside `/current`). The Commerce dashboard's figures for those stores are drawn from a profile each,
  not from orders.
- **Settings, a store's pages, the theme builder and both campaign wizards are in the target look**
  (product owner's ask, 17 Dec 2026): the Settings rail, the store rail, the target's builder frame
  and its wizard frame. Live's controls and wording, with nothing live lacks; what differs is in
  `specs/settings.md`, `store-admin.md`, `theme-builder.md`, `email-campaign-wizard.md` and
  `ab-campaign-wizard.md`. Not rebuilt: a store's setup progress page, Edit Code, Checkout Builder,
  five of six integrations, and twenty of the builder's twenty-four page types.
- **A dashboard widget tells what UAT's tells, no more and no less** (product owner, 28 Dec 2026, "for now"):
  no top contacts on Marketing, no figures at the foot of a card where UAT has none. Commerce is not part of
  this: UAT has no Commerce dashboard yet.
- The first seven rows of All Contacts are full records with order histories (product owner's ask).
- "DaVinci AI" was a label row on `2002172`. On `2000290` (18 Dec) it expands to Ask DaVinci
  and Chatbots. The commerce links remain separate on both accounts.
- **Filter is in the table card's toolbar on every list** (product owner, 28 Dec 2026): it changes what the
  table shows, so the design system puts it there. Live has it in the page head on eleven commerce lists.
  Export, Import and New stay in the head, as in the target.
- **A table's own select is the design system's pill** (`kit/CurFilterSelect.vue`; product owner, 28 Dec 2026) on
  seventeen pages: live has a boxed field that says "All", the pill says "All statuses", "All locations".
- Table footers keep the design system's first-page and last-page buttons beside live's ‹ ›.
- Trails (eyebrows) and table headers wear the design system's uppercase label style on the older
  pages too (live: sentence case there, uppercase on the newer pages).
- The collapsed rail's flyout keeps the design system's card heading.
- Live hides the sidebar's "Get Started" bar on Merchandising (Unified); the replica keeps it on
  every page.
- **Service and ticketing are the target app's own screens** (the product owner's ask, 17 Dec 2026):
  Tickets, a ticket on its own page, New Ticket, and Settings › Reply Templates, Ticket Types, Ticket
  Tags, Inboxes (with an inbox's own page) and Agent Settings mount the target's views
  (`src/views/Service/Ticket*.vue`, `src/views/Settings/pages/service/`) at the live addresses, in the
  replica's frame. They are not skin-only: they have what the target's service desk has (views, spam
  and trash, the orders panel, tags, an inbox's tabs). Their links stay inside `/current`
  (`kit/serviceLinks.ts`, through `src/composables/useServiceLinks.ts`); an order opens Sales Orders,
  since the replica's order page holds other orders. The live captures stay in `specs/` as the record
  of live. `current:check` lets `src/current/` import these views and no other sandbox page.
- **Merchandising (Unified) opens the product, not the upsell page** (17 Dec 2026): the menu item goes
  to the store selection at `/merchandise/:accountId/stores`, as on a live account with Merchandising
  Cloud (2000290). The store selection is the Figma's ("Merchandising" file, grid and list), not
  live's list; a store's menu is a rail beside the page (`shell/MerchShell.vue`). Only what the live
  menu has is built: Overview, Default Merchandising (pinning and merchandising rules) and Data
  Preview. Live's "Go to legacy MHC" link (Findify's dashboard, outside the app) is left out, and the
  legacy "Merchandising" menu item is not in the replica's menu. The live store is empty, so the
  product card, a condition's form and the rules' rows are the design system's
  (`specs/merchandising-unified.md` › Not seen, Deviations).
- **Merchandising (Unified) is the new UI's first wave** (product owner's review, 17 Dec 2026). The
  store's rail is Overview, Search (Default Merchandising, Search Preview, Synonyms), Smart Collections
  (Collections, Default Merchandising, Collection Campaigns), Recommendations (Recommendation Engines)
  and Fields and Filters (Data Preview). Account 2000290's own login shows less of that menu (no
  Search, no Recommendations), so those pages are built from the micro-frontend's message catalogue
  and router, the call's recording and the Figma file "MerchCloud Merchant Dashboard 2.0", not from a
  running screen. Live's Analytics page is not a menu item: its reports are the Overview's tabs
  (General, Search, Collections, Recommendations). Live greys the last three on a store without
  data, so their tables are the replica's own. "Page Redirects", which UAT's menu shows, is left out
  at the product owner's word, with everything else the first wave lacks.
- **Merchandising's pages are the target app's own screens** (later on 17 Dec 2026, at the product
  owner's ask: the same Merchandise Cloud in both prototypes). Each `page.vue` under
  `pages/merchandise/stores/[storeId]/` only imports its view from `src/views/Merchandising/`; the
  rail stays the first-wave menu, and `shell/MerchShell.vue` gives the screens the store's sales
  channel and the replica's addresses (`src/composables/useMerchLinks.ts`). Change a screen in the
  target, never here. `current:check` lets `src/current/` import these views as it does Service's.
- **Chatbots is in the `2002172` menu, though that capture had no such item** (17 Dec 2026, at the product owner's
  ask: the same Chatbots flow as the target's). "Chatbots" sits under DaVinci AI, after
  Conversations, where the target's Da Vinci AI group has it, and opens the target app's own screens
  at `/accounts/:accountId/chatbot`: the list, the archive, a chatbot's conversations and its builder
  (which has the frame to itself). Each `page.vue` under `pages/accounts/chatbot/` only imports its
  view from `src/views/Service/Chatbot*.vue`; their links stay in the replica through
  `src/composables/useChatbotLinks.ts` (`kit/chatbotLinks.ts`). "View plans" opens Settings: the
  live accounts have no plans page here (an account someone signed up for has, and it opens that).
  The chatbots are the target account's, as the screens read them.
  `2000290` opens the same [list and creation drawer](specs/chatbots.md) at `/davinci/chatbots`
  by owner request on 18 Dec. The account-specific addresses remain valid. The menu address
  was observed in UAT; the creation and customization steps come from the target prototype.

- **An account someone signed up for shows here with a plan, a trial and setup steps** (24 Dec 2026, for
  the product owner's PLG and Merchandising demo). `/current/signup` opens the shared sign-up, and the
  account it makes opens in the replica. The target app's own screens show what the live captures have
  none of: the starter dashboard, Subscription plans, the trial-ended page, Account & Billing and Get Started, with the trial's
  banner and button and the two-step sign-in. The store selection lists the account's own store, and
  its rail puts a crown on what the package leaves out. `kit/trialAccount.ts` is the one file that reads
  the target's account, plan and setup stores (`current:check` allows it by name); links stay in the replica
  through `src/composables/usePlgLinks.ts` (`kit/plgLinks.ts`). Sign-up and checkout are full pages both
  apps share, as on live, where Identity and Chargebee host them. The live account `2002172` is
  unchanged. **Everything else such an account opens here (Products, Orders, Contacts, Sales Channels…)
  is still the live account's sample data.**

- **December review limits.** `2000290` Journeys returned No Product Access on 18 Dec. The
  manual editor follows the Dec 16 reference with local saves. Build with AI stops at settings;
  segment generation, theme AI output and commerce New Analysis were not verified. See the
  [evidence and walkthrough](december-journeys-davinci.md) before showing these controls.

- **Product media drop area.** The product editor's Media block: image tiles with a "main" star and a
  number badge, a remove ✕, the file name under each, and a "+" tile to add. `ProductMediaField`
  (Product › Products) adds a label and hint live lacks, so the replica leaves the block out.

- **SMS message preview.** Transactional SMS's new-campaign page shows the message in a phone-shaped
  "Message Preview" panel. The design system has no phone preview (the sandbox's SMS phone mock is a
  one-off, outside the system), so the replica leaves the panel out.

## Design-system issues found on the way

- **A drawer's backdrop on a scrolled page:** `MpDrawerWrapper`'s scrim is positioned to the layout, not
  the window, so after the page scrolls it dims only the top of the screen (on the sandbox's own Sales
  Orders: scrolled 500px, the scrim covers the top 284px). Seen first in the replica; it is a shared fix.

- **`MpFilterTabs` in a narrow column:** its `min-width: 0` on a tab loses to Vuetify's
  `.v-tab.v-tab.v-btn { min-width: 90px }`, and it adds its own bottom margin, so the Tickets inbox
  shows three of its five status tabs before the scroll arrow. Fixing it changes a shared component
  (and the sandbox pages using it), so it is left for a design-system pass.
