# Link Tracking Domains

- **Live path:** `/accounts/2002172/settings/link-tracking-domains` (new: `/link-tracking-domains/new`)
- **Reached from:** Settings › DNS Setup › "Link Tracking Domains"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-link-tracking-domains.jpg, settings-link-tracking-domains--row-menu.jpg, settings-link-tracking-domains--new-domain.jpg
- **Older record:** none
- **Generation:** new layout (uppercase eyebrow trail, pill buttons, rounded card).

## Top of page
- Eyebrow trail: "SETTINGS · LINK TRACKING DOMAINS" (painted uppercase).
- Title: "Link Tracking Domains".
- Description: "Set up and verify link tracking domains for a better sending reputation and higher deliverability."
- Actions, right: "New Domain" — filled blue pill, DOM case → opens the new-domain page.

## Notices
none on the list (unlike Sending Domains).

## Tabs and filters
none.

## Main content
Table in a rounded card; title "Link Tracking Domains", meta "1 RECORD" (uppercase). No checkbox column.
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Link Tracking Domain | uppercase | `<domain>` plain text (not a link, no Default chip) | no | left |
| 2 | Status | uppercase | outlined chip "Unverified" (red) | no | left |
| 3 | Actions | uppercase | kebab icon | no | right |

## Row actions
Kebab menu items: "Verify Domain" (refresh icon), "Set as Default" (check icon, greyed out), "Delete Domain" (trash icon). The domain text is not a link. Not pressed.

## Footer and pagination
"Rows per page:" (10), "1-1 of 1", prev/next arrows (disabled).

## Empty and loading
Not seen.

## What opens on this page
### New Domain → page
Eyebrow "SETTINGS · LINK TRACKING DOMAINS · NEW DOMAIN", the onboarding strip ("Onboarding: Configure link tracking", 44%, "7 of 16 completed", "View all tasks →"). Heading "What's your link tracking domain?", text "Set up and verify your link tracking domain for a better sending reputation and higher deliverability using a subdomain." Field "Link Tracking Domain *". Help text "Enter a subdomain of your sending domain. Do not set up link tracking with a root domain as it can overwrite DNS records and affect website hosting servers." Info banner "Link tracking domain must be verified to track clicks." Buttons "Back" (outlined) and "Next" (grey disabled). This page is narrower (about 625 wide) and centred. Not pressed: Next.
### Kebab → menu
See Row actions. settings-link-tracking-domains--row-menu.jpg.

## Odd things
- Same list layout as Sending Domains minus the banner and the domain link.
- Row-click does nothing visible; the only way to verify is the kebab.

## Deviations

- Status chip colours from the general map. Kebab items do nothing except Delete (removes the row). Onboarding strip is MpProgressCard.
- New domain page: the heading "What's your …?" is the page title, above the page's strip/text; live puts the heading under the onboarding strip (CurPage has no eyebrow-only header).
