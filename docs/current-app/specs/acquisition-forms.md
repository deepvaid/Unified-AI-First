# Acquisition Forms

- **Live path:** `/accounts/2002172/acquisition/forms` (New Form chooser: `/accounts/2002172/acquisition/forms/select`)
- **Reached from:** left menu › Marketing › Acquisition › Forms (page title "Maropost - Acquisition Forms")
- **Captured:** 2026-12-15 · window 1728×831 (screenshots 1568×754) · screenshots: acquisition-forms.jpg, acquisition-forms--folders-panel.jpg, acquisition-forms--select.jpg, acquisition-forms--select-2.jpg, acquisition-forms--select-3.jpg
- **Older record:** `docs/rebuild/acquisition-forms/AUDIT.md` (this account has no forms, so the table is empty; the chooser is a page, not a dialog)
- **Generation:** old layout (text eyebrow, uppercase button)

## Top of page
- Eyebrow: "My Acquisition Forms" (plain text)
- Title: "Acquisition Forms" (no count)
- Folder icon tab pinned to the left edge of the content area at the title row (DOM "New Folder")
- Right: "New Form" (painted uppercase "NEW FORM", filled near-black) → page `/acquisition/forms/select`

## Notices
none

## Tabs and filters
none. No search, no filters.

## Main content
White bordered card table, no card title.
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 0 | (checkbox) | header checkbox (select all) | row checkbox | no | left |
| 1 | Name | as written | form name | no arrow | left |
| 2 | Form Type | as written | text (not seen; account has none) | no arrow | left |
| 3 | Status | as written | status (not seen) | no arrow | left |
| 4 | Updated At | as written | date (not seen) | no arrow | left |
| 5 | Created At | as written | date (not seen) | no arrow | left |
| 6 | Actions | as written | row menu (not seen) | no | right |

## Row actions
Not seen (empty account).

## Footer and pagination
"Rows per page:" (10) · "–" (no range) · prev/next chevrons (disabled).

## Empty and loading
Single centred grey row "No data available" (no illustration, no call to action).

## What opens on this page
### Folder tab → left panel (acquisition-forms--folders-panel.jpg)
Nav collapses to its icon rail; a panel with toggle "Always Open" (off), outlined "+ New Folder" (DOM "New Folder"), a folder row "My Acquisition Forms" (selected), and a ✕ square at the panel's right edge.
### New Form → page "Form Selection" (acquisition-forms--select.jpg, -2, -3)
- Breadcrumb: "My Acquisition Forms" (link) › "Form Selection". No eyebrow.
- Title centred: "Form Selection"; subtitle centred "Select your creation experience."
- Two-column grid of bordered white cards (each about 475px wide), a picture on top (loads a moment after the page), title centred bold below, and outlined chips for kind and position:
  1. "Create from scratch" — an illustration (people building a web page), no chips
  2. "First order discount" — chips "Popup", "Center" — preview of a popup with photo, "Get 20% Off on your first order.", email field, "SUBSCRIBE NOW"
  3. "Neutral modern" — "Popup", "Center" — "SIGN UP!" popup with a neon-sign photo
  4. "Looking for something?" — "Popup", "Center" — photo popup with a cat
  5. "Be the first to know" — "Embedded" — grey box with red "Subscribe"
  6. "Join the club" — "Embedded" — "JOIN THE CLUB" heading, brown "Subscribe"
  7. "Welcome coupon" — "Embedded" — "Get 10% off this order!", "Get Coupon" (the last card sits alone, centred in a third row)
- Below the grid, centred: "Cancel" (outlined, painted uppercase) → back to the list.
- Clicking a card was not tried (would start creating a form).

## Odd things
- Form Selection is a full page of large cards, not a dialog; cards show the real template art.
- The folder tab and "Always Open" panel repeat on every foldered list; the left menu collapses while it is open.
- No empty-state illustration, unlike the Archives page.

## Deviations
- Sample rows: live is empty; six invented forms follow the older record (docs/rebuild/acquisition-forms/AUDIT.md), with today's columns.
- Row menu (Show Script Link, Edit, Preview Form, Delete Permanently), the script dialog, the Status switch (`MpStatusToggle`) and the delete confirm come from the older record, not today's capture; the confirm and the script dialog are not verified live.
- Folder tab opens a `MpDrawerWrapper` (as Email Campaigns) instead of live's left panel; the folder button is a tonal icon button.
- New Form links to `/acquisition/forms/select` via `cur()`; that page is not built in this round.
