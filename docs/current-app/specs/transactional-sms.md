# Transactional SMS Campaigns

- **Live path:** `/accounts/2002172/transactional_sms_campaigns` (new: `/transactional_sms_campaigns/new`)
- **Reached from:** left menu › Marketing › Transactional SMS
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1528×784) · screenshots: transactional-sms.jpg, transactional-sms--row-menu.jpg, transactional-sms--rows-per-page.jpg, transactional-sms--new-message.jpg, transactional-sms--new-settings.jpg, transactional-sms--new-settings-2.jpg, transactional-sms--new-keywords.jpg
- **Older record:** `docs/uat-parity/marketing-flow-specs.md` (not re-read in full)
- **Generation:** new layout (eyebrow, pill button, card table with uppercase headers)

## Top of page
- Eyebrow: "MY TRANSACTIONAL SMS CAMPAIGNS" (plain text, small, painted uppercase; DOM "My Transactional SMS Campaigns")
- Title: "Transactional SMS Campaigns" (h1, no count)
- Actions, right: "New Campaign" — filled blue pill, mixed case → opens the new-campaign page

## Notices
none

## Tabs and filters
none (no tabs, search or filters)

## Main content
White card, card title "Transactional SMS Campaigns", meta "4 RECORDS" (painted uppercase). No checkbox column.
| # | Header | Painted | Cell type | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | text link (blue) to the campaign | not seen | left |
| 2 | "Sends" | uppercase | number | not seen | right |
| 3 | "Updated At" | uppercase | date "MMM DD, YYYY at hh:mm AM" | not seen | left |
| 4 | "Actions" | uppercase | kebab icon button | no | right |

## Row actions
Name link opens the campaign. Kebab menu (small panel, icons left): "Edit Campaign" (pencil), "Duplicate Campaign" (copy). Not pressed.

## Footer and pagination
In card, right: "Rows per page:" select "10" (options 5, 10, 25, 50, 100), "1-4 of 4", previous/next chevrons (disabled).

## Empty and loading
Not seen (account has rows).

## What opens on this page
### Rows per page → menu: 5 · 10 · 25 · 50 · 100 (blue text on selected).
### Row kebab → menu (see above), screenshot transactional-sms--row-menu.jpg.
### "New Campaign" → page `/transactional_sms_campaigns/new`
Eyebrow "TRANSACTION SMS CAMPAIGN · NEW TRANSACTIONAL CAMPAIGN" (sic, "TRANSACTION"; two segments split by a dot). Left column form, right column a blue panel with a phone mock and caption "MESSAGE PREVIEW". Two tabs, painted uppercase: "MESSAGE" (selected, blue underline) and "SETTINGS".
**MESSAGE tab:** text field "Text Campaign Name *" · select "From Number" (outlined, value is a phone number, caret) · large textarea "Message *" with a toolbar under it: switch "Click Tracking" (on), then right: "Image" (icon), emoji icon, "Contact Tags" (tag icon), "Keywords" (briefcase icon) · segment counter "1 SMS" (blue) with info icon and "0/160" right-aligned · text field "Test Phone Number" with helper "e.g. For US/Canada, 1-xxx-xxx-xxxx" and a disabled text button "Send Test" beside it · bottom buttons: "Back" (outlined pill) and "Save" (disabled grey pill). A toast "Connection not found." (warning icon, ✕) appeared bottom right on load.
"Keywords" opens a popover above/below: search field "Search keywords...", body "No data available", footer link "+ Add New Keyword" (opens a drawer/panel titled "Add New Mobile Keyword" with fields Keyword *, Action *, Message * (with Click Tracking, Keywords), "1 SMS 0/160", switch "Keyword Status" with text "This toggle will enable this Keyword to be shown in the list of keywords during SMS campaign creation process." and button "Save"; note "Once you create a keyword you will not be able to change the name or actions associated with this keyword." Panel not pictured, text only). Screenshot: transactional-sms--new-keywords.jpg.
**SETTINGS tab:** info block (grey fill, info icon): "Some information on this page comes from Settings > SMS Campaign Compliance Settings. Any change from here will be only campaign specific and won't change the values under Account Settings." (the Settings words are links). Then drag-handle rows: switch + "Organization Name" with text "Include your organization name at the start of every message. Recommended by carriers and required in certain international jurisdictions." and a read-only field with the org name and pencil icon · "Message Campaign" (chat icon, no switch) "You may move the campaign of the message around other campaign settings." · switch "Company Information Link" "Includes a link with sender information after message campaign." with URL field and pencil · switch "Opt-Out Text" "Adds instructions on how users can opt-out of receiving messaging from this phone number." Then a white block "Web Analytics Query Parameters": "Each provided name and value pair will be appended as a query string parameter on the end of all website link URLs in the content. Click here to read more about Web Analytics Query Parameters." (link) · grey note "Note: In order to see conversion events captured in Google Analytics to be attributed to Maropost, please ensure the following query parameters are present with the values indicated:" then `utm_source: maropost`, `utm_medium: {{campaign.type}}`, `utm_campaign: {{campaign.name}}` · "Default Parameters" label with outlined pill "Edit For This Campaign" · "Custom Parameters" label with outlined pill "+ ADD PARAMETER" (painted uppercase). Buttons "Back" / "Save" repeat at the foot. Screenshots: transactional-sms--new-settings.jpg, -2.jpg.

## Odd things
- List is new layout but the new-campaign page keeps the older look (small outlined fields, mixed tab case, Montserrat-like feel).
- Eyebrow on the form says "TRANSACTION SMS CAMPAIGN", not "Transactional".
- "Message Campaign" row has no switch and a different icon.
- Org name / link fields look read-only, edited via the pencil.

## Deviations
- New-campaign page: live shows only the eyebrow segments; a page heading is required, so "Transaction SMS Campaign" is the eyebrow and "New Transactional Campaign" the title.
- Blue "Message Preview" panel with phone mock: no design-system match, left out.
- "Connection not found." toast on load: transient and an error state, left out.
- Settings tab: drag handles are decorative icons, rows do not reorder. Add New Keyword drawer is text-only in the capture; Action options are invented. Second Settings screenshot (below the fold) is the same page scrolled.
- Name link and Edit Campaign open the new-campaign page (the campaign page was not captured).
