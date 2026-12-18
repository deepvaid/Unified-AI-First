# Email Campaigns

- **Live path:** `/accounts/2002172/campaigns`
- **Reached from:** left menu › Marketing › Campaigns › Email Campaigns
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: email-campaigns.jpg, email-campaigns--status-select.jpg, email-campaigns--folders.jpg, email-campaigns--change-content-url.jpg
- **Older record:** `docs/uat-parity/marketing-flow-specs.md` §2 (not re-read in full). Today the account has no campaigns, so row content was not seen.
- **Generation:** old layout (text breadcrumb, uppercase buttons, Vuetify 2 look inside the new shell)

## Top of page
- Breadcrumb: "My Campaigns" (plain text, 14px; it is the current folder name)
- Title: "Email Campaigns" (h2, 24px, weight 600, no count)
- Left of the title, at the page's left edge: grey folder icon button (mdi-folder) → opens the folders panel
- In the title row, between title and actions: yellow notice (see Notices)
- Actions, right side, in order: status select "All" (white, shadowed, ~250px wide) · "NEW CAMPAIGN" (DOM "New Campaign", painted uppercase; filled black) → opens the campaign type page

## Notices
- Yellow (warning) block with an outlined info icon, squeezed into the title row: "You will not be able to send campaigns until DNS setup is verified." followed by a bold link "VERIFY DNS" (DOM " VERIFY DNS ", weight 700; link to `/accounts/2002172/settings`, same tab). On a narrower main area the link wraps under the sentence. Not dismissible. Shows only while DNS is unverified. It appears a moment after the page loads.

## Tabs and filters
- No tabs, no search box.
- One select, no visible label, value "All". Options in order: "All", "Recently Modified", "Draft", "Scheduled", "Sent", "A/B Campaigns", "Recurring". The list opens over the field, first row highlighted.

## Main content
Table in a white card (hairline border, light shadow), no card title, no select-all checkbox (the first column is an empty 64px header, a checkbox/selection gutter).
| # | Header | Painted | Cell type | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | (empty) | — | gutter | no | left |
| 2 | "Name" | as typed | text | not seen | left |
| 3 | "Contacts" | as typed | number | not seen | right |
| 4 | "Status" | as typed | status | not seen | left |
| 5 | "Sent At" | as typed | date | not seen | left |
| 6 | "Updated At" | as typed | date | not seen | left |
| 7 | "Actions" | as typed | row actions | no | left |
Header text is plain, not uppercase, mid grey.

## Row actions
Not seen: the account has no campaigns.

## Footer and pagination
Inside the card, right-aligned: "Rows per page:" with select "10" (down caret), range "–" when empty, previous-page and next-page chevron buttons (disabled). Under the card, left-aligned: outlined button "Change Content URL" (DOM text "Change Content URL", painted capitalize/mixed with bold letter-spacing look, black 1px border, square-ish corners).

## Empty and loading
Empty text, centred in the table body: "No data available".

## What opens on this page
### Folder icon button → left panel
Page content shifts right and the app sidebar collapses to its icon rail while the panel is open. Panel contents top to bottom: toggle switch "Always Open" (off) · outlined button "+ New Folder" · folder list with one row "My Campaigns" (folder icon, selected, grey fill). A grey square ✕ button sits at the panel's top right edge and closes it. Screenshot: email-campaigns--folders.jpg. (New Folder and the toggle were not pressed.)

### Status select → menu
Seven options listed above; no checkboxes, plain rows, 13px. Screenshot: email-campaigns--status-select.jpg.

### "Change Content URL" → dialog (cancelled)
Centred white dialog, dim scrim. Title "Change Content URL for Campaigns" with a grey info icon. Info block (grey fill, info icon): "Please note that changing the URL here will change it in all the sent and scheduled campaigns that contains the old URL." Field "Old URL *" (combobox/autocomplete with down caret, outlined) with helper below: "Note: Search text must contain consecutive characters. Please enter 5 or more characters." Field "New URL *" (text, outlined). Footer right: "CANCEL" (text button, painted uppercase) and "SAVE" (text button, disabled until valid). Screenshot: email-campaigns--change-content-url.jpg.

### "NEW CAMPAIGN" → page `/accounts/2002172/campaigns/new`
See `new-campaign.md`.

## Odd things
- The DNS notice sits inside the title row and pushes the table down (about 40px) when it appears late.
- The folder button is a small grey tab hanging off the left edge of the page, not a toolbar button.
- Opening the folder panel collapses the global sidebar to the icon rail.
- "Change Content URL" lives under the table, away from the header actions.
- Buttons are uppercase (NEW CAMPAIGN, CANCEL, SAVE) but "Change Content URL" is not.
- Rows-per-page options were not opened.

## Deviations

- Rows: the account has none; the replica shows sample campaigns. Draft rows carry the kebab from the July notes (Edit Campaign, Delete Campaign Permanently) and every row the Duplicate icon. The Sent rows' menu was never recorded, so they show none.
- The empty 64px gutter column (drag handle and checkbox on hover, per the July notes) is left out.
- Folder button: opens the design system's right-hand drawer titled "Folders" (live: an untitled panel from the left that also collapses the sidebar).
- DNS notice: stays in the title row as an MpAlert; it wraps to two lines at this width as live does.
