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
  Dictate and Send; "Powered by Maropost"), with the page usable behind it. The design system has
  `MpChatBubble` for its messages but no non-modal docked panel to hold them, and the sandbox's own
  Da Vinci surfaces are future Maropost, so the replica's "Co-pilot" row only closes the menu
  (`docs/current-app/specs/davinci-pill.md`).

## Not captured (live, 15 Dec 2026, account 2002172)

- **Ticket detail:** the account has no tickets, so no ticket page could be opened. The August record
  `docs/rebuild/service-tickets/AUDIT.md` (another account) is the only description.
- **Find or Ask results:** with nothing typed the field opens no panel; typing was not allowed during
  capture. The replica's field focuses and opens nothing.
- **Dashboard › Add Widget:** disabled on the account, so its panel was not seen.
- **Tables with no rows on the account:** Email Campaigns, Image Library, Campaign Reports, Custom
  Reports, Acquisition Forms, Landing Pages, Price Lists, Tickets. Their cells and row menus come
  from older records where one exists (Email Campaigns: `docs/uat-parity/marketing-flow-specs.md` §2),
  otherwise the replica shows the live empty state.
- **Records the account has none of** (round 5): Dynamic Content, Image Library and Landing Pages have
  no rows, so their edit pages (`/dynamic_contents/:id/edit`, `/image_groups/:id/edit`,
  `/landing_pages/:id`) were not seen and their links still land on "Not rebuilt yet". Acquisition Forms
  has none either: only its builder's first step, reached from "Create from scratch", was recorded.
- **DaVinci › Ask DaVinci** (full screen) was not opened; the replica's row goes to `/davinci/chat`,
  which lands on "Not rebuilt yet".
- **API Keys, JSON Web Token, SFTP Access, SFTP Import and Export** (Settings › Connections): never opened,
  because they show the account's live keys and credentials. Their cards land on "Not rebuilt yet".

## Shell departures

- The logo goes to the dashboard (live: not a link).
- "DaVinci AI" is a label row live; in the replica it highlights on hover but goes nowhere.
- Table footers keep the design system's first-page and last-page buttons beside live's ‹ ›.
- Breadcrumbs and table headers wear the design system's uppercase label style on the older pages
  too (live: sentence case there, uppercase on the newer pages).
- The collapsed rail's flyout keeps the design system's card heading.
- Live hides the sidebar's "Get Started" bar on Merchandising (Unified); the replica keeps it on
  every page.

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
