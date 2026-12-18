# Tickets

- **Live path:** `/service/2002172/tickets`
- **Reached from:** left menu › Service › Tickets
- **Captured:** 2026-12-15 · window 1728×887 · screenshots: tickets.jpg, tickets--inbox-menu.jpg, tickets--filters.jpg, tickets--new-menu.jpg
- **Older record:** `docs/rebuild/service-tickets/AUDIT.md` (August, another account; not compared line by line). This account has no tickets, so no ticket row or ticket detail could be seen.
- **Generation:** new layout (pill buttons, rounded split panel, Inter-like type). The page has no eyebrow; the title is a bare heading.

## Top of page
- Title: "Tickets" (bold, large, left, plain text; no count, no subtitle, no breadcrumb).
- Actions, right side, in order:
  - "Filters" — outlined pill, funnel icon → opens a right drawer.
  - "New" — filled blue pill, "+" icon and a chevron (rotates up when open) → opens a menu.

## Notices
none.

## Tabs and filters
Master–detail split inside one rounded white card (border, no shadow) under the title: a list pane (about 375 wide) at the left and a detail pane filling the rest, divided by a hairline.
List pane, top to bottom:
1. Inbox selector row: inbox icon, "All Inboxes · All Tickets" (text is `<inbox> · <view>`), a chevron at the right (rotates up when open), a circular refresh icon button at the far right.
2. Search field: rounded, search icon, placeholder "Search tickets".
3. Status tabs with scroll arrows "‹" and "›" at both ends: "All" (selected, blue text and underline), "New", "Open", "Pending", "On Hold", "Closed" (the last is clipped until scrolled). Tab text is DOM-case, not uppercase. No counts shown.
4. Ticket list (empty here).

## Main content
List pane empty state: grey ticket icon with "No tickets found" centred. Detail pane empty state: larger grey ticket icon with "Select a ticket to view its details" centred.
Ticket rows were not visible (no tickets in the account).

## Row actions
Not seen. The detail pane opens on selecting a row (per the empty-state text).

## Footer and pagination
none seen.

## Empty and loading
As above. A full page load shows a white blank page for about 10–20 s before the shell appears.

## What opens on this page
### Inbox selector → menu (screenshot tickets--inbox-menu.jpg)
A panel under the row. Group heading "ALL INBOXES" (painted uppercase, with a small collapse chevron at its left); under it, indented: "All Tickets" (selected, light blue fill), "My Tickets", "High Priority Tickets". A hairline, then top-level rows "Spam" and "Trash", another hairline.
### Filters → right drawer (screenshot tickets--filters.jpg)
A drawer about 380 wide over a dimmed page, rounded left corners. Header: title "Filters", a ✕ at the right, grey sub-text "In All Inboxes · All Tickets. Status stays on the tabs above the list." Body sections with small uppercase headings:
- "TICKET": "Status" chips (pill toggles) "New", "Open", "Pending", "On Hold", "Closed"; "Priority" chips "Low", "Medium", "High"; "Channel" chips "Email", "Webstore", "Inbound Call", "Walk In"; "Type" select, placeholder "Any type"; "Tags" select, placeholder "Any tag".
- "PEOPLE": "Agent" select, placeholder "Anyone"; "Contact" select, placeholder "Contacts"; "Group" (value chip "General").
- "ACTIVITY": "Created" chips "Any time", "Today", "Last 7 days", "Last 30 days", "Custom range"; "Read status" chips "Any", "Unread", "Read".
Footer (sticky): "Clear all" (text button), "Save as view" (outlined pill), "Apply" (filled pill, disabled until a change).
### New → menu (screenshot tickets--new-menu.jpg)
Two rows with grey icons: "New ticket", "New contact". Not opened further.

## Odd things
- The count is not in the title; status tabs show no counts.
- The inbox selector label joins inbox and view with " · ".
- The "New" button turns a lighter blue while its menu is open.
- Tabs clip ("Closed" hidden behind the "›" arrow).

## Deviations
- Sample tickets: the live account has none, so the list shows 8 fictional tickets in the August row layout (AUDIT.md: unread dot, subject, contact, snippet, short date, status chip). Spam and Trash hold none and show live's "No tickets found".
- Rows have no checkbox: the August rows had one, but it opens the bulk surface (Assign, Close, Mark as unread, Delete), which is not built this round.
- Selecting a row only highlights it (August's light fill and left bar). The ticket pane (property bar, thread, composer, side panels) is not built this round, so it keeps "Select a ticket to view its details".
- Inbox row label for Spam / Trash: "Spam" / "Trash" (live's label there was not captured).
- Inbox menu: "All Inboxes" in sentence case (live paints it uppercase); the panel's group stays open while it folds and closes on a pick.
- Filters › Group: drawn as a toggle chip "General" like the other chip rows (the capture cuts off at Group).
- Filters › Created and Read status: one choice each, "Any time" and "Any" picked at first (not visible in the capture). "Custom range" applies no date filter: its date fields were not captured.
- Filters › Save as view and the inbox row's refresh button keep their look and do nothing (what they open or reload was not captured / there is no data to reload).
- Filters › Type lists the August account's ticket types without its test entries; Tags has none (this account's tags were not captured); Agent and Contact list sample names.
- New › New ticket and New contact go to the August addresses (`/service/2002172/tickets/create-new`, `/accounts/2002172/contact/new?ticket=true`); not opened live.
- Status tabs: `MpFilterTabs` draws each tab at least 90 wide (Vuetify's `.v-tab.v-tab.v-btn { min-width: 90px }` beats the component's own `min-width: 0`) and keeps its built-in `mb-4`, so three tabs show before "›" (live shows five) and there is a gap under them. A design-system finding, left as the component draws it.
- The page fills the content frame's height (`.mp-frame-fill`) so the card reaches the bottom, as live.
