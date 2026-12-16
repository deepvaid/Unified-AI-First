# New Text Campaign: Compose

- **Live path:** `/accounts/2002172/sms_campaigns/new` (page title "Maropost - New Sms Campaign")
- **Reached from:** Text Campaigns (`/sms_campaigns`) › "Compose Your Message" (a button, no href)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: sms-compose.jpg, sms-compose--2.jpg, sms-compose--settings.jpg, sms-compose--settings-2.jpg, sms-compose--from-number.jpg, sms-compose--contact-tags.jpg, sms-compose--keywords.jpg, sms-compose--keyword-drawer.jpg
- **Older record:** none found; Text Campaigns is covered in `text-campaigns.md`
- **Generation:** new layout (eyebrow, pill buttons, stepper) on a dotted canvas, mixed with old field styling

## Top of page
- Eyebrow (small, grey, painted uppercase, DOM "Text Campaign" is a link, then "·" then "New Campaign"): "TEXT CAMPAIGN · NEW CAMPAIGN"
- No page title; a two-step stepper centred above the tabs: "1 Compose" (filled blue circle, active) — line — "2 Send" (outlined grey circle)
- Right column: a phone mockup (black bezel, notch, white screen) labelled "Message Preview" (very faint caption under the phone, scrolls with the page), sticky beside the form
- Left menu: Marketing highlighted

## Notices
Settings tab only: grey rounded info bar with an info icon: "Some information on this page comes from " + link "Settings > SMS Campaign Compliance Settings." + " Any change from here will be only campaign specific and won't change the values under Account Settings."

## Tabs and filters
Two tabs, centred, equal width, painted uppercase (DOM "MESSAGE", "SETTINGS" uppercase): "Message" (selected on load, blue with underline) · "Settings".

## Main content
### Message tab, in order
1. "Text Campaign Name *" — text field, full width, label inside
2. "Channel Type *" (bold label) — segmented control in a grey pill: three options "SMS" (selected, blue pill, its label is not legible when selected: DOM "SMS"), "MMS", "RCS". Clicking "MMS" did not visibly change the selection on this account.
3. "From Number" — select, default shows the account's one number (phone number in international format, e.g. `+1 855 …`), floating label in the border
4. "Message *" — big multi-line area (about 8 rows), label above it at the top-left, no border label; underneath, an attached toolbar row: left "Click Tracking" (crosshair icon + toggle, off) with a vertical divider; right: emoji icon button, "Contact Tags" (tag icon, bold), "Keywords" (briefcase icon, bold). Below the area at right: "1 SMS" · info icon · "0/160" counter
5. "Test Phone Number" — text field (about 540px), hint under it "e.g. For US/Canada, 1-xxx-xxx-xxxx", and at its right "Send Test" (DOM "SEND TEST", text button grey disabled)
6. Buttons, left: "Back" (outlined pill) · "Next" (filled pill, disabled grey until valid). Never pressed.
### Settings tab, in order
Notice (above), then four stacked options, each with a drag grip at the left:
1. Toggle (off) "Organization Name" — "Include your organization name at the start of every message. Recommended by carriers and required in certain international jurisdictions." — text field "Organization Name" with a pencil icon button at its right
2. "Message Campaign" — a chat-bubble icon in place of the toggle; "You may move the campaign of the message around other campaign settings."
3. Toggle (off) "Company Information Link" — "Includes a link with sender information after message campaign." — text field "Company Information Link" with a pencil icon
4. Toggle (off) "Opt-Out Text" — "Adds instructions on how users can opt-out of receiving messaging from this phone number." (no field, indented slightly more)
Card "Web Analytics Query Parameters" (white, bordered, bold small heading): "Each provided name and value pair will be appended as a query string parameter on the end of all website link URLs in the content. " + link "Click here to read more about Web Analytics Query Parameters." · grey note box "Note: In order to see conversion events captured in Google Analytics to be attributed to Maropost, please ensure the following query parameters are present with the values indicated:" then three monospace-ish lines `utm_source: maropost`, `utm_medium: {{campaign.type}}`, `utm_campaign: {{campaign.name}}` · row "Default Parameters" (bold) with outlined pill "Edit For This Campaign" · row "Custom Parameters" (bold) with outlined pill "+ Add Parameter".
Buttons at the end: "Back" and "Next" (same as Message tab).

## Row actions
none

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### From Number → menu (sms-compose--from-number.jpg)
The select acts as a combobox (typed text allowed) and lists one number (the account's own).
### Contact Tags → popover above the button (sms-compose--contact-tags.jpg)
Search field "Search contact tags" then rows: `{{contact.email}}`, `{{contact.first_name}}`, `{{contact.last_name}}`, `{{contact.uid}}`.
### Keywords → popover above the button (sms-compose--keywords.jpg)
Search field "Search keywords…", muted "No record found", and a row "+ Add New Keyword".
### Add New Keyword → right drawer "Add New Mobile Keyword" (sms-compose--keyword-drawer.jpg)
Title "Add New Mobile Keyword" + ✕; text "Once you create a keyword you will not be able to change the name or actions associated with this keyword."; fields "Keyword *" (text) and "Action *" (select, empty) side by side; "Select SMS Contact Lists (0)" (select, full width); "Message *" area with its own toolbar (Click Tracking toggle, emoji, Keywords), "0 SMS" + "0/160"; "Keyword Status" toggle (off) with text "This toggle will enable this Keyword to be shown in the list of keywords during SMS campaign creation process."; a dark "Save" button at the foot. Closed with its ✕, nothing saved.
### Settings tab → see Main content (sms-compose--settings.jpg, -2)

## Odd things
- The page uses the dotted canvas (like new-layout pages) but fields use the old label-in-border style.
- Eyebrow and tabs paint uppercase while the stepper words ("Compose", "Send") and bottom buttons are sentence case, unlike the usual uppercase buttons.
- The Message Campaign row has no toggle.
- The "Add New Keyword" drawer opens over the form with the popover still visible behind it.
- Preview phone stays beside the form on both tabs and is blank until text is typed.

## Deviations
- No page title: a visually hidden heading "New Text Campaign"; the eyebrow stands alone, "Text Campaign" a link to Text Campaigns.
- Message Preview phone: left out (no design-system part; gaps.md). The form column (640, live about 660) sits at the page's left.
- Tabs: `MpFilterTabs` with equal-width tabs across the form column. Stepper: `MpWizardSteps`, centred.
- Channel Type: `MpSegmentedControl`; MMS and RCS leave SMS selected, as live on this account.
- Message toolbar: a row under the textarea rather than inside its border; the switch sits before "Click Tracking" (live: label, then toggle). Its divider is given a token colour (the global divider rule colours only a horizontal line).
- Emoji (both message boxes), the drawer's Keywords, the Settings pencils, "Edit For This Campaign", "+ Add Parameter" and "Click here to read more…": keep their look, do nothing (not opened live).
- Contact Tags: choosing a tag adds it to the message (the capture did not choose one).
- "Add New Keyword" closes the Keywords popover as the drawer opens (live leaves it showing behind the drawer).
- Settings: Opt-Out Text has no grip, as the screenshot shows (the text above says every option has one). The two fields show their name as a placeholder. The Web Analytics note is an info `MpAlert` without an icon (live: a grey box).
- Next: enabled by a name and a message, does nothing (never pressed live; the Send step was not captured). Send Test: enabled by a test number and a message, sends nothing.
- Keyword drawer: lg (640); Action's options from Settings › SMS Keywords (settings-sms-keywords.md); the SMS lists are fictional; Save sits at the footer's start and closes.
