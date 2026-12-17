# User Profile (avatar menu › Profile)

- **Live path:** `/profile` (no account id). Tabs: `/profile` (Profile), `/profile?tab=preferences`; Security tab URL not recorded (no `?tab=` seen when clicked, likely `?tab=security`)
- **Reached from:** avatar menu › PERSONAL › "Profile" ("View and edit your info")
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: profile.jpg, profile--security.jpg, profile--preferences.jpg, profile--preferences-2.jpg, profile--timezone-select.jpg
- **Older record:** none
- **Generation:** new layout (large bold title, underline tabs, pill black button, outlined floating-label fields). Left sidebar stays; no breadcrumb.

## Top of page
- Title: "User Profile" (no eyebrow, no back link, no actions)
- Tabs under the title: "Profile" · "Security" · "Preferences" (underline tab, selected = blue text and blue underline; DOM text is title case, not uppercase)

## Notices
none

## Tabs and filters
Three tabs only. Opening Preferences changes the URL to `?tab=preferences`.

## Main content
### Tab "Profile"
Two-column form, outlined fields with floating labels in the border:
- "First Name *" (text, prefilled `<name>`) · "Last Name *" (text, `<name>`)
- "Email *" (text, read only/greyed, green filled check-circle at the right end, `<email>`) · "Phone Number" (text, `<phone>`), helper under it: "Include country code, e.g. +1XXXXXXXXXX"
- Button "SAVE CHANGES" (filled black pill, DOM text is uppercase). Below the fields, left aligned.

### Tab "Security"
Sections each with a bold heading, grey helper text, then a white bordered row card (icon, bold name, centre text, black pill button at right):
- Heading "Basic authentication"; sub heading "Password" + "Passwords serve as the first layer of authentication, verifying user identity during login." Row: laptop icon, "My Password", "Created Date: <date "MMM DD, YYYY at hh:mm AM">", button "Update" (filled black pill, sentence case).
- Divider. Heading "Two-factor authentication"; sub heading "Authenticator application" + "Contains time-based OTP used as a second factor during login." Row: phone icon, "OTP", "Created Date: <date>", button "Re-configure".
- Sub heading "Recovery codes" + "These codes can be used to regain your access in case the authenticator application OTP is not available." and bold note line "Note: Reconfiguring replaces old codes with new ones, making the old ones unusable." Row: document icon, "Recovery codes", "Created Date: <date>", button "Re-configure".
(Buttons were not pressed.)

### Tab "Preferences"
Stack of sections, each a bold heading, grey helper line, then controls:
1. "Default Account" — "Choose the default account at launch when you login to Maropost Cloud." (Maropost Cloud is bold). Select (outlined, chevron) label "Select Default Account", value `<account name>`; an (i) info icon to its right. Under it a line "Time:" (bold) "<hh:mm AM/PM TZ>".
2. "Timezone" — "Choose timezone to display date and time in Maropost Cloud." Select label "Select Timezone", value format "(UTC -04:00) - America/New York - United States". Opening it shows a long scrolling list, one zone per row in the same format, ordered by UTC offset (an offset-ordered list, the example opened at +07:00 rows) with the current one selected.
3. "Notification Preferences" — "Choose what and where you want to be notified about when various events occur." One switch row: "In-app Notifications" / "Receive notification alerts about your ongoing tasks in the application." (off)
4. "Subscription Preferences" — "Sign up to receive emails about various updates to our platform." Switch rows (title + grey description): "Product Newsletters" / "Monthly newsletters providing a preview of what features are being released in the upcoming month, updates on Maropost news and marketing trends, as well as invitations to upcoming events such as webinars." · "Status Updates" / "Receive notifications to learn about the technical details and impact of planned or unplanned service outages." · "Release Notes" / "Get monthly emails on what has been released this month."
5. "Maropost Labs" — "Participate in product research to share your thoughts and opinions to help shape the future of our product." Switch rows: "Research Panel" / "As a research panel member, you will receive the user participation emails (including surveys, feedback sessions, user testing, and so on) for new product initiatives and updates." · "Product Advisory Council (PAC)" / "As a PAC member, you will have the opportunity to be involved in PAC meetings where you can get updates and provide feedback on the latest improvements and product initiatives."
6. Button "SAVE CHANGES" (disabled grey until something changes; black when enabled).
All switches were off on the captured account.

## Row actions
none (a form page)

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### Select Timezone → menu (long list, scrollable), screenshot profile--timezone-select.jpg. Closed with Escape; nothing changed.
### Select Default Account → not opened (list of accounts).
### Security buttons "Update" / "Re-configure" → not opened (they start credential flows).

## Odd things
- Path has no account id (`/profile`).
- The same "Save changes" button exists on Profile and Preferences but each tab has its own.
- Preferences repeats the timezone that the avatar menu's "Timezone" row also opens: that row goes to `/profile?tab=preferences` (a page, not a dialog), same screen as this tab.

## Deviations
- Section headings (Default Account, Timezone, the switch groups) are `MpFormSection` headings; Security's are `MpSectionHeader`. "Maropost Cloud" in two helper lines is no longer bold (the heading's description is plain text).
- Security: "Update" / "Re-configure" drawn outlined (row actions; no main action on that tab); they do nothing. "Created Date" starts mid-row but not at one x on every row (it follows each row's button width).
- Default Account's ⓘ: the icon only, its tooltip was not captured. It takes its own track inside the column, so that select is a little narrower than Timezone's.
- Timezone list: about 115 zones in live's format and offset order, not live's full list. The "Time:" line is static.
- Profile tab's Save Changes is on from the start, as live; it stores nothing. Preferences' is off until something changes.
- Name, email and phone are the sample user's; the Default Account list is the four accounts of the top bar's switcher.
- Timezone (avatar menu row) is this screen's Preferences tab: shot `timezone` in `profile/shots.json`. The menu row itself is in the shell, not linked from here.
