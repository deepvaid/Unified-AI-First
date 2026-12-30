# Shell (the frame around every page)

- **Live path:** every page; captured on `/accounts/2002172/onboarding` and `/accounts/2002172/dashboard?tab=marketing`
- **Reached from:** always present
- **Captured:** 2026-12-15 · window 1728×887 (screenshots are scaled to 1528 wide) · screenshots: shell.jpg, shell--analytics-flyout.jpg, shell--products-flyout.jpg, shell--cdp-flyout.jpg, shell--marketing-flyout.jpg, shell--commerce-flyout.jpg, shell--retail-flyout.jpg, shell--service-flyout.jpg, shell--collapsed.jpg, shell--collapsed-hover.jpg, shell--search-focus.jpg, shell--quick-create.jpg, shell--notifications.jpg, shell--notifications-filter.jpg, shell--davinci-menu.jpg, shell--user-menu.jpg, shell--account-switcher.jpg
- **Older record:** none for the shell
- **Generation:** new layout (rounded content panel on a grey frame, dotted page background, pill buttons). Theme class `marobaseLight`.

## Frame
Grey frame. Left sidebar (248 wide, `nav.the-app-sidebar`) and a top bar sit on the frame; the page is a rounded white panel with a faint dot pattern, inset from the frame. Live Chat bubble floats bottom right.

## Sidebar (expanded)
Top to bottom. Item text is sentence case, not painted uppercase. Each item = outline icon + label.
1. **Get Started pill** (full width, rounded, tinted): rocket icon, "Get Started", right-aligned "7/16", thin progress bar underneath (about 44% filled, blue). Click goes to `/accounts/2002172/onboarding` (page "Get Started with Maropost", 44% ring, "7 of 16 completed"). It shows the active tint when on that page.
2. "Dashboard" (grid icon) → `/accounts/2002172/dashboard`. Active item = grey rounded fill.
3. "Analytics" (line-chart icon) — flyout.
4. Divider.
5. "CDP" (people icon) — flyout. "Products" (box icon) — flyout.
6. Divider.
7. "Marketing" (megaphone) — flyout. "Commerce" (cart) — flyout. "Merchandising (Unified)" (shapes icon; label truncated "Merchandising (..." with an ellipsis) → `/preview/Merchandising`, not a flyout; a crown icon sits at the right end. Hover on the crown shows a tooltip "Upgrade to unlock"; hover on the label shows the full "Merchandising (Unified)". "Retail" (store icon) — flyout. "Service" (headset) — flyout.
8. Divider.
9. "DaVinci AI" (sparkle icon) + grey "NEW" chip. Not a link on its own (acts as a section label). Under it, two plain items: "Dashboard" (filled dashboard icon) → `/commerce/2002172/davinci/dashboard`; "Conversations" (chart-bars icon) → `/commerce/2002172/davinci`.
10. Divider.
11. "Apps" (puzzle icon) → `/accounts/2002172/integrations`.

**18 Dec, `2000290`:** DaVinci AI opens a flyout with Ask DaVinci (`/davinci/chat`) and
[Chatbots](chatbots.md) (`/davinci/chatbots`). Dashboard and Conversations remain separate
Commerce links. The shell keeps the originating account on these ID-less pages for the visit.
The earlier account retains the menu above plus the owner's 17 Dec Chatbots mount.

**30 Dec:** with access to a Neto store, live has "Neto" → `/neto/dashboard` (`neto.md`) between Service and DaVinci AI,
with a divider on each side.

Groups with a flyout show a small chevron (›) at the right on hover. No inline accordion exists in the expanded state: every group opens a flyout.

### How groups open (expanded)
Click a group: a rounded white-grey panel (flyout) opens to the right of the sidebar, top aligned to the item (Analytics, CDP, Products, Commerce, Service) or pinned to the top of the window when the list is tall (Marketing, Retail). No heading in the flyout. Items are plain text rows, sentence case. Thin dividers split sub-groups; sub-groups have no headings. Escape closes it. Clicking another group while one is open can swallow the first click (click again).

Flyout contents, in order (`|` = divider):
- **Analytics:** Monthly Totals · Sales by Order · Dispatched Orders · Sales Summary · eRFM Report · Campaign Reports · Recurring Campaign Reports · A/B Campaign Reports · Test Campaign Reports · Journey Reports · Custom Reports · Transactional Email Reports · Log Inspector (dividers fall between Sales Summary / eRFM / Campaign Reports and similar clusters; not confirmed exactly)
- **CDP:** All Contacts · Contact Lists · Segments · Contact Fields · Contact Tags · Secure Lists
- **Products:** Product Recommendations · Products · Price Lists · Product Tax Category · Collections · Inventory · Reservations
- **Marketing:** Email Campaigns · Text Campaigns · Transactional Email · Transactional SMS · Campaign Tags | Acquisition Forms · Landing Pages · Lead Ads | Journeys · Data Journeys | Email Content · Dynamic Content · Image Library · Footer Management · Optimise on Open · Content Feeds · Coupon Banks · Preference Management
- **Commerce:** Sales Orders · Draft Orders · Returns · Fulfillment | Promotions · Gift Cards · Sales Channels (a small gap before Promotions)
- **Retail:** Sales Orders · Draft Orders · Fulfillment | Promotions · Custom Gift Cards · Purchasable Gift Cards | Payments · Locations · Registers · Staff · Receipt Templates
- **Service:** Tickets

### Collapse button and collapsed state
A small circular chevron button (‹) sits on the sidebar's right edge next to the logo, at the left of the top bar. Click collapses: the sidebar becomes a narrow rail (~72 wide, icons only, same order; the Get Started pill becomes only a rocket icon, the dividers are kept, the DaVinci AI label and chip are gone, the two DaVinci items show as icons). The button becomes › at the rail's top. The top bar logo shrinks to the "M" mark only. The search bar widens to start at the rail. Click › to expand.
In the collapsed rail a group opens on hover (not on click): a tall panel, full window height, flush against the rail, with an uppercase group heading ("MARKETING", painted uppercase) and the same item list with the same dividers.

## Top bar
56 high (token appbar), on the grey frame. Left to right:
1. **Logo:** black rounded square with white "M" then "MAROPOST" wordmark. It is not a link (no anchor). In collapsed mode only the "M" square.
2. **Collapse button** (see above).
3. **"Find or Ask" search:** long pill (about 565 wide), search icon, placeholder "Find or Ask", at the right a small "⌘K" key chip. `<input aria-label="Search">`. Clicking or pressing ⌘K only focuses it (blue focus ring); with an empty query no panel opens (nothing typed per rules, so no results/tabs/sections were seen).
4. Spacer.
5. **"+" button** (round, icon only, tooltip "Quick create"). Opens a menu "CREATE NEW" (uppercase small heading), rows with icon, title, grey subtitle and a one-letter shortcut chip at the right: "Dashboard" / "Name it and start adding widgets" / D · "Email campaign" / "One-off or A/B broadcast" / E · "Segment" / "Build from CDP traits" / S · "Automation" / "Multi-step journey" / A · "Contact list" / "Upload or filter" / L.
6. **Bell** (round, red count badge "36" at the top right). Opens a panel (about 460 wide, under the bell, URL gains `?notifications=open`). Header row: title "Notifications", search icon, filter icon, "See all" (link), "Mark all read" (link). Search icon turns the header into a rounded field with placeholder "Search notifications", a filter icon and "Cancel". Filter icon opens a list with a check on the selected: "All kinds" (grid icon, selected), "Imports", "Exports", "Reports", "Cleansing", "Spam alerts", "Errors" (red), "Other". Body is grouped by date headings in uppercase: "TODAY", "YESTERDAY", "DEC 13" and so on. Row: grey document icon tile at the left; bold title `<type> <n> Completed` (example form "Inventory Export <n> Completed"); below it grey `date "MMM DD, YYYY at h:mm AM/PM"` then " · " then a kind word ("Exports"); at the right a download icon button and a blue unread dot. Panel scrolls; footer hint text "/ to search   Esc to close search or the menu". No tabs.
7. **Settings gear** (round icon button, aria "Settings") → `/accounts/2002172/settings`.
8. **"DaVinci" pill:** rounded pill, circular loader/spinner-like ring icon then "DaVinci". Click turns it blue-violet gradient and opens a small menu of two rows: "Co-pilot" / "Chat with DaVinci in a popup" (robot icon) and "Ask DaVinci" / "Chat with DaVinci in full screen" (wave icon). Nothing was sent.
9. **Avatar** (round, blue, initials "DV"). Opens a tall panel (about 290 wide) from the right edge:
   - Header: big initials avatar, `<name>`, `<email>`.
   - "PERSONAL": "Profile" / "View and edit your info" · "Timezone" / "Manage timezone preferences".
   - "ACCOUNT": "Account & Billing" / "Company, users, permissions" · "Users & Permissions" / "Manage users and permissions" · the current account row (initials tile "MR", account name "MRC QA 2026-Aug 001", "Account #2002172", chevron ›) · "Connections" / "Manage connected services" · "Process Queue" / "View background processes".
   - Divider group: "Support" / "Get help and support" (external link `portal.maropost.com/support`) · "Maropost Galaxy" / "Cross-product workspace" (`galaxy.maropost.com/s/`) · "Roadmap" / "Planned product work" (`www.maropost.com/coming-soon/`) · "System Status" / "Trust and availability" (`status.maropost.com`).
   - "Theme" / "Toggle light or dark mode" with a small sun and moon control at the right, the theme in use filled (read again 24 Dec 2026 on account 2000291).
   - "Sign Out" (not pressed).
   - No Language item in this panel.
   - **Account switcher sub-panel** (opens to the left of the panel on clicking the account row; in the replica, on a phone it takes the panel's place, with Back above it): uppercase heading "ALL ACCOUNTS", a field with placeholder "Search accounts...", rows (initials tile, name, "Account #<id>"): "MMC-MSC-MCC Scooter Village" #2000290, "MRC QA 2026-Aug 001" #2002172 (selected: blue text and check), "Old Code Cloud-UAT 1400" #1400, "Regular UID Cloud-UAT - 116000" #116000, then a "Loading..." line at the end.

## Live Chat bubble
Bottom right, fixed. Round blue button with a chat-bubbles icon; a small grey round "✕" (aria "Dismiss chat") at its top right. HubSpot widget (`iframe` title "Chat Widget"). Not opened.

## Notices
none in the frame on these pages.

## Odd things
- "Merchandising (Unified)" is truncated in the sidebar and carries a crown with the tooltip "Upgrade to unlock"; it links to `/preview/Merchandising`.
- "DaVinci AI" is a heading-like item with a "NEW" chip; "Dashboard" under it is a different page from the main Dashboard (`/commerce/2002172/davinci/dashboard`).
- Flyouts instead of an accordion; the collapsed rail opens flyouts on hover and adds an uppercase heading.
- Sidebar group labels are sentence/title case while the collapsed flyout heading is painted uppercase.
- Empty Find or Ask shows no panel when focused (only typing may open results).
- Tab titles read "(36) Maropost - <page>", the count being the unread notifications.

## Deviations
The new account menu, ahead of live (product owner's ask, 28 Dec 2026, after leadership compared the app with
the target: account button, Help and Settings under the profile). Its shape is the target app's
(`MpHelpMenu`, `MpUserDropdown`); the parts are the replica's own, in `src/current/shell/`.
- **One account switcher:** Switch, on the account card in the user menu, at every width. The bar had the target's account button beside it from 28 to 30 Dec 2026; it came out at the product owner's word, agreed with the team: one switcher is enough. UAT's Marobase look has the one too.
- **"?" Help** (new, between "+" and the bell): live's four help links moved here from the user menu (Support → Contact support, Maropost Galaxy → Help center, System Status, Roadmap), with Chat with us (a message only: live opens its chat bubble), Your support tickets (the same address as Contact support until support gives it its own) and Keyboard shortcuts. The target's What's new is left out: the replica has no such page.
- **One line a row:** the rows of Quick create, Help, DaVinci and the user menu have a name and no second line or hint (product owner, 28 Dec 2026: they took too much space). The groups are as they were. The account card, the account list and Exit trial session keep theirs.
- **Settings gear:** gone from the bar. Settings is All Settings in the user menu, and opens the same page with the rail beside it.
- **User menu:** the rows, names and order of the One account menu proposal (Confluence, Jagdeep Singh, 22 Dec 2026), at the product owner's ask on 28 Dec 2026: the account card with your role and Switch; This account (Account & billing, Users & roles, API keys, Integrations, Background jobs, All settings); You (Profile & security, Preferences, Look with light, dark and Auto); Find any page or setting; Sign out. The rows are `src/current/nav/findPages.ts`, the same in every account and for every role. From live's names: Users & Permissions → Users & roles and Process Queue → Background jobs (the pages take the new names too), Profile → Profile & security, Timezone → Preferences, Theme → Look, Sign Out → Sign out. API keys comes out of Settings › Connections and has its own page (`settings-api-keys.md`). Connections gives way to Integrations, the page Apps opens. Left out: the Classic and Marobase switch in Look, because the prototype has only the Marobase look.
- **Connections page:** no longer in the menu, still at its address. The proposal forwards the address to Integrations; that waits for an answer on where the page's Infusionsoft setup goes.
- **Find or Ask** finds the pages of the side menu, of the user menu and of Settings while you type, because Find any page or setting leads to it. With nothing typed no panel opens, as live.
- **Account list:** live's "ALL ACCOUNTS" heading, initials tiles and "Loading..." line are gone, its field reads "Search by name or number", and a row says the account's number and your role in it (sample roles: live shows none). The target's list ends in Start free trial, which is left out because live has none.
