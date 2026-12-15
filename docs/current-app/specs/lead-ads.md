# Lead Ads

- **Live path:** `/accounts/2002172/social_leads` (new: `/social_leads/new`)
- **Reached from:** left menu › Marketing › Lead Ads
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1528×784) · screenshots: lead-ads.jpg, lead-ads--new.jpg, lead-ads--new-2.jpg, lead-ads--page-select.jpg, lead-ads--page-tooltip.jpg
- **Older record:** `docs/rebuild/social-leads/AUDIT.md` (not re-read; today the button reads "New Meta Lead Ad" and the page is titled "New Lead Ad")
- **Generation:** old layout (text breadcrumb, uppercase black button, flat table)

## Top of page
- Breadcrumb: "My Lead Ads" (plain text)
- Title: "Lead Ads" (no count)
- Actions, right: "NEW META LEAD AD" (DOM "New Meta Lead Ad", painted uppercase; filled black, blue-and-white Meta infinity icon at left) → opens the new page
- Sidebar was collapsed to the icon rail on this load.

## Notices
none

## Tabs and filters
none

## Main content
Table in a white card, no title, no checkbox column.
| # | Header | Painted | Cell type | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Lead Ad Name" | as typed | text | not seen | left |
| 2 | "Facebook Page" | as typed | text | not seen | left |
| 3 | "Contact Lists" | as typed | text | not seen | left |
| 4 | "Created At" | as typed | date | not seen | left |
| 5 | "Updated At" | as typed | date | not seen | left |
| 6 | "Status" | as typed | status | not seen | left |
| 7 | "Action" | as typed | row action | no | right |

## Row actions
Not seen (no rows).

## Footer and pagination
"Rows per page:" select "10", "–", previous/next chevrons (disabled).

## Empty and loading
"No data found" centred.

## What opens on this page
### "NEW META LEAD AD" → page `/social_leads/new`
Breadcrumb "My Lead Ads" (link) > "New Lead Ad". Title "New Lead Ad", sub "Enter details of your new lead ad". Four sections, each a big heading (h2-ish), a grey line, then one full-width outlined field:
1. "Lead Ad Name" — "How we'll reference the lead ad in MMC" — text field "Lead Ad Name*"
2. "Facebook Page" with info icon (tooltip: "This is the list of your Facebook Pages which are in 'Active' status with the app.") — "Select the Facebook Page that will display the Lead Ad" — select "Facebook Page*" (menu shows "No data available")
3. "Facebook Lead Ad" — "Select the Lead Ad" — select "Facebook Lead Ad*" (disabled until a page is chosen)
4. "Contact Lists" — "Select the Contact list(s) that will receive the Lead Ad" — multi-select "Contact List * (0)"
Foot: "CANCEL" (outlined, uppercase) and "SAVE" (disabled grey). Form is centred, about 1200px wide at this window. Screenshots lead-ads--new.jpg, -2, page-select, page-tooltip.

## Odd things
- Required mark is a trailing "*" with no space inside the label ("Lead Ad Name*"), but "Contact List * (0)" has spaces.
- Page title/headings use a rounded geometric face different from the rest of the app.
- Account has no Facebook page connected, so dependent selects could not be shown with data.

## Deviations
- Live is empty; three fictional sample rows added in the older record's layout (kebab: Edit, Delete, Activate/Deactivate Lead Ad). Delete is drawn danger-styled; Edit goes to the new page (unfilled).
- Meta infinity icon on "New Meta Lead Ad" left out (no design-system match; button icons not added).
- New page: the info tooltip button sits at the right of the "Facebook Page" section header (MpSectionHeader has no slot beside the title). Facebook Page / Lead Ad selects have no options (account has no page connected); Contact Lists offers sample lists; Save enables once all four are set.
- Breadcrumb draws in the kit's uppercase style.
