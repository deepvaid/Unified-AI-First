# Text Campaigns

- **Live path:** `/accounts/2002172/sms_campaigns` (Compose: `/accounts/2002172/sms_campaigns/new`)
- **Reached from:** left menu › Marketing › Text Campaigns (page title "Maropost - SMS Campaigns")
- **Captured:** 2026-12-15 · window 1728×831 (screenshots 1568×754) · screenshots: text-campaigns.jpg, text-campaigns--status-select.jpg, text-campaigns--row-menu-draft.jpg, text-campaigns--row-menu-delivered.jpg, text-campaigns--compose.jpg, text-campaigns--compose-2.jpg, text-campaigns--compose-settings.jpg
- **Older record:** none
- **Generation:** list page old layout (text eyebrow, uppercase button, plain table); the compose page is new layout (uppercase eyebrow with "·", stepper, pill buttons, dotted canvas)

## Top of page
- Eyebrow: "My Text Campaigns" (plain text)
- Title: "Text Campaigns" (no count)
- Right, in order: select showing "All" (small outlined, caret; status filter, options in order: All, Sending, Scheduled, Draft, Journey, Paused, Delivered, Stopped) · "Compose Your Message" (DOM mixed case, painted uppercase "COMPOSE YOUR MESSAGE", filled near-black) → page `/sms_campaigns/new`

## Notices
none

## Tabs and filters
Only the status select. No search.

## Main content
White bordered card table, no card title, no checkbox column.
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | as written | campaign name text | no arrow | left |
| 2 | Contacts | as written | integer | no arrow | right |
| 3 | Sends | as written | integer | no arrow | right |
| 4 | Replies | as written | integer | no arrow | right |
| 5 | Clicks | as written | integer | no arrow | right |
| 6 | Status | as written | outlined rounded chip, grey outline, lowercase-initial-cap text: "Draft", "Delivered" (other statuses per the filter list) | no arrow | left |
| 7 | Sent At | as written | date "MMM DD, YYYY at hh:mm AM"; blank for a draft | no arrow | left |
| 8 | Updated At | as written | date "MMM DD, YYYY at hh:mm AM" | no arrow | left |
| 9 | Actions | as written | kebab icon button | no | right |

## Row actions
Kebab menu depends on status. Draft: "Duplicate Campaign" · "Edit SMS Campaign" (pencil) · "Delete SMS Campaign Permanently" (trash). Delivered: "Duplicate Campaign" only (menu clipped off the right edge of the window in the screenshot). Row click not tested.

## Footer and pagination
"Rows per page:" (10) · "1-2 of 2" · prev/next chevrons.

## Empty and loading
Account has data; not seen.

## What opens on this page
### Compose Your Message → full page (text-campaigns--compose.jpg)
- Eyebrow: "TEXT CAMPAIGN · NEW CAMPAIGN" (DOM uppercase text, small, grey).
- Stepper centred: "1 Compose" (blue filled circle, current) — line — "2 Send" (grey ring).
- Layout: form column (about 660px) at left, a large phone mock (iPhone frame, empty white screen, faint caption "Message Preview" below it) at right.
- Tabs under the stepper (painted uppercase, underlined): "MESSAGE" (selected) · "SETTINGS".
- Message tab, in order: outlined field "Text Campaign Name *"; label "Channel Type *" with a three-way segmented switch "SMS" (selected, blue pill; label hidden as white text on blue) · "MMS" · "RCS"; select "From Number" showing a phone number "+1<digits>" with chevron; "Message *" rich box (empty, large) with a bottom toolbar: "Click Tracking" with a target icon and an off toggle · emoji icon · "Contact Tags" (tag icon, bold) · "Keywords" (briefcase icon, bold); under it right-aligned "1 SMS" (i) "0/160". Below: outlined "Test Phone Number" with helper "e.g. For US/Canada, 1-xxx-xxx-xxxx" and a disabled link-button "SEND TEST"; footer pill buttons "Back" (outlined) and "Next" (disabled grey). (compose-2.jpg shows the scrolled bottom.)
- "Keywords" opens a form (in the DOM) with "Keyword *", "Action *", "Select SMS Contact Lists (0)", "Message *", "Keyword Status" toggle with helper "This toggle will enable this Keyword to be shown in the list of keywords during SMS campaign creation process.", and "Save". Not opened.
- Settings tab (text-campaigns--compose-settings.jpg): grey info notice "Some information on this page comes from " + link "Settings > SMS Campaign Compliance Settings." + " Any change from here will be only campaign specific and won't change the values under Account Settings." Then rows each with a drag handle: toggle "Organization Name" ("Include your organization name at the start of every message. Recommended by carriers and required in certain international jurisdictions.") with a text field "Organization Name" and pencil icon; "Message Campaign" (message-bubble icon; "You may move the campaign of the message around other campaign settings."); toggle "Company Information Link" ("Includes a link with sender information after message campaign.") with field "Company Information Link" and pencil; toggle "Opt-Out Text" ("Adds instructions on how users can opt-out of receiving messaging from this phone number.") with a card below; "Web Analytics Query Parameters" with text "Each provided name and value pair will be appended as a query string parameter on the end of all website link URLs in the content. Click here to read more about Web Analytics Query Parameters." and a Note about Google Analytics attribution (truncated).
Step 2 "Send" not opened (Next is disabled; not pressed).
### Status select → menu (text-campaigns--status-select.jpg)
Options as listed.
### Kebab → menu
As listed.

## Odd things
- The list page is the old layout while the compose page is the new one: the same flow mixes two skins.
- "Compose Your Message" is the primary action label (not "New Campaign").
- Status shows in an outlined chip, not the coloured MpStatusChip style of other lists.
- In the SMS/MMS/RCS switch, the selected "SMS" label is invisible (white on blue pill with no text visible in the screenshot).
- The delivered row's menu has only Duplicate; no delete.

## Deviations
- Compose page (`/sms_campaigns/new`) not built this round: the button and "Edit SMS Campaign" link to it with `cur()`.
- Duplicate Campaign does nothing (sample data, nothing persists). Sample rows are 2 (Draft, Delivered), so the other status filters show an empty table.
- The status select is the design system's round pill (`kit/CurFilterSelect.vue`), not live's small grey-shadow select.
