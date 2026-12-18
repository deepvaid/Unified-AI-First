# Custom Domains

- **Live path:** `/commerce/2002172/settings/custom-domains` (the app adds `?page=1`); New Custom Domain is its own page at `/commerce/2002172/settings/custom-domains/new`
- **Reached from:** Settings › Others › "Custom Domains"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-custom-domains.jpg, settings-custom-domains--new.jpg, settings-custom-domains--new-select.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow breadcrumb, pill buttons, rounded cards)

## Top of page
- Breadcrumb: "Settings" (link) · "Custom Domains" (current), both painted uppercase, dot separator.
- Title: "Custom Domains" (bold, large).
- Actions, right side: "New Custom Domain" — filled blue pill, DOM case, no icon → goes to the `/new` page (a full page, not a dialog).

## Notices
none on the list.

## Tabs and filters
none. No search, no filters.

## Main content
One card with title "Custom Domains" and meta "0 RECORDS" (painted uppercase; count of rows). No select-all column.
| # | Header | Painted | Cell type and format | Sortable? | Align |
| 1 | Custom Domain | uppercase | domain text `<domain>` (cell not seen, no rows) | no | left |
| 2 | Store | uppercase | sales channel name | no | centre |
| 3 | Status | uppercase | status (chip, not seen) | no | centre |
| 4 | Updated At | uppercase | date (format not seen) | no | centre |
| 5 | Actions | uppercase | row actions (not seen) | no | right |

## Row actions
Not seen (0 rows).

## Footer and pagination
"Rows per page:" select (10) · "0-0 of 0" · previous / next chevrons (disabled).

## Empty and loading
Empty row text: "No records found". A spinner over a dimmed shell shows while the page loads (about 10 s on a full load).

## What opens on this page
### "New Custom Domain" → page `/custom-domains/new` (step 1 of a setup flow; Next not pressed)
- Breadcrumb: "Settings" › "Custom Domains" › "New" (painted uppercase).
- Onboarding banner (light blue rounded card, full width): circular progress "44%" at left; bold "Onboarding: Connect your domain"; "You're completing this task as part of Launch Your Store onboarding process"; "7 of 16 completed" with a blue progress bar; at right a link-button "View all tasks →". (Shown because the account is in the Get Started onboarding.)
- Centred white card (about 450 wide):
  - Heading "What's your domain name?" (bold), helper "Set up and verify your custom domain for storefront."
  - Text input, floating label "Custom Domain" (also the placeholder look).
  - Heading "Which store would you like to attach this domain?"
  - Select (autocomplete input with chevron), label "Select Sales Channel". Opens a list of the account's sales channels (one option on this account, a POS channel: `<sales channel name>`).
  - Buttons: "Cancel" (text button, white pill) then "Next" (filled blue pill, a submit button). Left to right, left-aligned under the select.
- No later steps recorded.

## Odd things
- "New Custom Domain" navigates to a page rather than opening a drawer.
- The new page carries the onboarding banner at the top.
- Section question headings are bold body text, not form-section headings; fields have no required star.

## Deviations

- New page: CurPage needs a title, so "What's your domain name?" is the page title and the card holds the helper, field and store select (live: a bold heading inside the card). The sample channel name is fictional.
- Next does nothing; Cancel links to the list.
