# Sending Domains

- **Live path:** `/accounts/2002172/settings/sending-domains` (new: `/sending-domains/new`; one domain: `/sending-domains/<id>/verify`)
- **Reached from:** Settings › DNS Setup › "Sending Domains"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-sending-domains.jpg, settings-sending-domains--new-domain.jpg, settings-sending-domains--row-menu.jpg, settings-sending-domains--verify.jpg, settings-sending-domains--verify-2.jpg
- **Older record:** none
- **Generation:** new layout (uppercase eyebrow trail, pill buttons, rounded card).

## Top of page
- Eyebrow trail: "SETTINGS · SENDING DOMAINS" (painted uppercase, plain text).
- Title: "Sending Domains" (bold, large).
- Description: "Set up and verify sending domains for a better sending reputation and higher deliverability."
- Actions, right side: "New Domain" — filled blue pill, DOM case "New Domain" (not uppercase) → opens the new-domain page.

## Notices
Info banner (light blue fill, info icon, full content width, not dismissible): "New sending domains should be warmed up gradually. Follow the instructions and recommended sending schedule provided" + link "here" + "before ramping up volume."

## Tabs and filters
none.

## Main content
Table in a rounded white card. Card title "Sending Domains", meta "1 RECORD" (painted uppercase, small grey). No checkbox column, no search.
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Sending Domain | uppercase | `<domain>` as a blue link, plus a "Default" chip (light blue fill) on the default row | no | left |
| 2 | Status | uppercase | outlined chip: "Verified" (green) — other values likely Unverified (red) / Pending (grey) | no | left |
| 3 | Actions | uppercase | kebab icon (three vertical dots) | no | right |

## Row actions
Row (domain link) click → the domain's verification page. Kebab menu items in order, each with a left icon: "Verify Domain" (refresh icon), "Set as Default" (check icon; greyed out on the row that is already default), "Delete Domain" (trash icon). Menu opens below and right of the kebab.

## Footer and pagination
"Rows per page:" select (10) with chevron, then "1-1 of 1", then prev and next arrow buttons (disabled).

## Empty and loading
Not seen (account has a domain).

## What opens on this page
### New Domain → page (wizard step 1)
Eyebrow "SETTINGS · SENDING DOMAINS · NEW DOMAIN". An onboarding strip sits on top: ring with "44%", bold "Onboarding: Set up your sending domain", "You're completing this task as part of Connect with Your Customers onboarding process", "7 of 16 completed" with a progress bar, link "View all tasks →". Then a heading "What's your domain name?", text "Set up and verify your sending domain for a better sending reputation and higher deliverability. To learn more, see" + link "Set Up and Manage Sending Domains". Field "Domain Name *" (full width, rectangular, label inside). Info banner "Sending domain must be verified to send emails." Buttons: "Back" (outlined pill) and "Next" (grey, disabled). Screenshot settings-sending-domains--new-domain.jpg. Not pressed: Next.
### Kebab → menu
As above. settings-sending-domains--row-menu.jpg. Verify, Set as Default and Delete not pressed.
### Domain link → page "Domain Verification"
Eyebrow "SETTINGS · SENDING DOMAINS · DOMAIN VERIFICATION", same onboarding strip. Big title is the `<domain>`; h2 "Domain Verification"; text "Please verify each record in order to complete setup for your domain." Then a column of accordion cards, each with the record name at the left and a status chip at the right:
- "SPF" — Verified (green); open by default: text "To use this domain for SPF, connect your domain by setting the required DNS record(s) and verifying the connection." and a grey panel with three labelled values each with a copy icon: "Type" (`<record type>`, e.g. TXT), "Hostname" (`<hostname>`), "Value" (`<TXT value>`); button "Verify TXT" (outlined pill).
- "DKIM(TXT)" — Verified (amber/brown outline)
- "DKIM(CNAME)" — Pending (grey outline)
- "DMARC" — Verified (green)
- "Google Postmaster Tools" + muted "(Recommended)" — Unverified (red)
- "Custom Return Path" with a toggle switch (on) — Verified (green)
Then "Done" (filled blue pill). Only SPF was open; the other cards were not expanded. Screenshots settings-sending-domains--verify.jpg, settings-sending-domains--verify-2.jpg. Not pressed: Verify TXT, Done.

## Odd things
- Status chip colours differ per state, including an amber "Verified" on DKIM(TXT).
- "Default" is a chip beside the domain name, not a column.
- The new-domain and verify pages are full pages with the onboarding strip, not dialogs.

## Deviations

- Status chips use the general map (Unverified is amber, Pending amber), not live per-state colours (red, grey, amber Verified). Onboarding strip is MpProgressCard; its link goes to Get started. Domain Verification uses an expansion-panel accordion; only SPF has a body (others were not seen). New domain is at /sending-domains/new, verify at /sending-domains/1/verify.
- New domain page: the heading "What's your …?" is the page title, above the page's strip/text; live puts the heading under the onboarding strip (CurPage has no eyebrow-only header).
- Domain Verification: the domain title sits above the onboarding strip (live: strip first); SPF values are a label/value list, not live's grey panel.
