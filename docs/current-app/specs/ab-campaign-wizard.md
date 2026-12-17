# New A/B Campaign (the A/B email wizard)

- **Live path:** `/accounts/2002172/campaigns/new_ab_test`
- **Reached from:** Create New Campaign (`/campaigns/new`) › the "A/B Email Campaign" card
- **Captured:** 2026-12-16 · window 1528×784 · screenshots: ab-campaign-wizard.jpg (top), ab-campaign-wizard--lower.jpg (scrolled), ab-campaign-wizard--preview-tip.png
- **Step 2 was read from the live page's own markup** (it is on the page, hidden, while step 1 shows): labels, icons, buttons and the notice are today's. Its layout, the Winning Criteria options and the ⓘ texts come from the August record `docs/rebuild/new-campaign/AUDIT.md` Part 3. Nothing was typed, and Next was not clicked.
- **Generation:** old layout (text breadcrumb, Montserrat display headings, uppercase outlined/black buttons) inside the new shell

## Top of page
- Breadcrumb, top left: "Email Campaigns" (link, underlined, → the campaign list) › "New A/B Campaign"
- Centred under it: a two-number stepper, "1" (filled blue ring) joined by a line to "2" (grey), no labels.

## Notices
- Step 1, under "Contacts": a grey band with an ⓘ, "Please select either List or Segment."
- Step 2: "All the fields are required for split groups and two or more groups are required for A/B split test. The percentage you don't allocate to split groups will be automatically allocated to the winner group. The sum of allocations should not exceed 100%."

## Main content
One wide column (about 990px), floating-label outlined fields 48px tall, one per row unless noted.

### Step 1
- "Campaign Information" (32px Montserrat bold)
- "Campaign Name*", persistent hint "You cannot use emojis in this field."
- "From Email*" · "Reply To*" (side by side, half width each)
- "Contacts" (32px Montserrat bold), the notice
- Selects, each with a chevron: "Select Lists (0)" · "Select Segments (0)" · "Select Suppress Lists (0)" · "Select Suppress Secure Lists (0)" · "Select Suppress Segments (0)" · "Select Suppress Journeys (0)" · "Select Campaign Tags"
- "Address" (text) · "Language" (select, "English")
- Switch "Show email preview link" with an ⓘ: "If you are having trouble viewing this email, click here."
- Buttons: "BACK" (outlined, → the campaign type chooser) · "NEXT" (greyed until Campaign Name, From Email, Reply To and a list or segment are set)
- The record: list and segment selects are checkbox lists with counts, alphabetical; nothing is filled from a list here.

### Step 2
- "Split Groups" (32px Montserrat bold)
- "Winning Criteria *" (select) with an ⓘ. Options and ⓘ text from the record: "Top Choices", "Highest Open Rate", "Highest Click Rate", "Manual Selection", "Highest Click-to-Open Rate", "Highest Conversion Rate"; ⓘ: "Top Choices: Selects the Subject Line and From Name based on the highest open rate. Content is selected on the highest click rate for the final campaign." · "Highest Open Rate: Selects everything based on the highest open rate for the final campaign." · "Highest Click Rate: Selects everything based on the highest click rate for the final campaign." · "Manual: Lets you select everything at a later stage after viewing reports for the final campaign." · "Highest Click-to-Open Rate: Selects everything based on the highest click-to-open rate for the final campaign." · "Highest Conversion Rate: Selects everything based on the highest conversion rate for the final campaign."
- Two icon buttons above the groups, disabled until a group is ticked: delete (trash) and duplicate (copies).
- Two group cards, each: a leading checkbox, then two rows of four fields — "Name*" · "Content Name*" (select) · "Subject*" (smiley) · "Pre-header" (smiley) / "From Name*" · "Size (%)*" · "Select Date*" (calendar icon) · "Select Time*" (clock icon) — and an ⓘ at the card's end (its text not recorded).
- A "Send Test" card: "Select contacts to send test email. You can send test email to a maximum 10 emails and a total of 20 contacts in the list(s) added." · "Enter Email (0)" ⓘ · "Select List (0)" ⓘ · "Send Test" (outlined, disabled until a recipient)
- Switch "Pre-Send Calculation" ⓘ (record: "Enabling early pre-send calculation will start calculating audience 3 hours ahead of scheduled send time to ensure campaigns are not delayed.")
- The notice
- Buttons: "back" · "Save" · "send now" (outlined, painted uppercase) · "schedule campaign" (filled black)

## Row actions / Footer / Empty
none.

## What opens on this page
Only the preview-link ⓘ was hovered.

## Odd things
- "Pre-header" here, "Preheader" in the email wizard.
- No From Name on step 1 (it is per group); no Brand select today (the August record had one).

## Deviations
- Display headings → the design system's heading type; uppercase buttons → sentence case where live's uppercase is only CSS ("BACK" is DOM "back").
- Floating labels → static top labels.
- ⓘ with no recorded text show the icon only; the emoji buttons open nothing (no emoji picker, see gaps).
- Step 2's layout and texts beyond its labels are from the August record.
- Nothing saves or sends: NEXT and back move between the steps in the browser; Save, Send Test, send now and schedule campaign do nothing.
- Breadcrumb → `MpBreadcrumb` (its eyebrow type, a chevron between levels); "Email Campaigns" stays a link to the list.
- Stepper → `MpWizardSteps` with empty names: two numbers and a short rail. On step 2 the first number shows the component's done check (live's stepper on step 2 was not seen).
- Each step's heading ("Campaign Information", "Split Groups") is the page's h1 and "Contacts" an h2, all in the page-title type; the tab reads "New A/B Campaign".
- Both notices → `MpAlert` info blocks (`live="off"`).
- Select Campaign Tags → `MpTreeDropdown` (multiple, Select all) with the email wizard's fictional tag tree; its options were not recorded.
- Lists, segments, journeys and contents are the replica's sample rows (lists and segments alphabetical, the suppress selects reuse them); Select Suppress Secure Lists has no options, as the replica has no secure lists.
- Split groups: each row of four fields is a two-column grid of two-column grids. Delete and duplicate sit at the right above the groups (their side was not recorded); duplicate adds copies of the ticked groups after the last, delete removes the ticked groups (live's minimum of groups was not recorded, so every group can be deleted).
- Size (%) is a plain text field; Select Date and Select Time are text fields whose calendar and clock open no picker.
- Send Test card: its heading "Send Test" (first in today's markup) → `MpFormSection`; Enter Email takes typed addresses as chips, its count in the label.
- Winning Criteria's ⓘ sits at the field's right end inside the column (its place was not recorded).
- The 0-contacts toast is not drawn: no sample list has 0 contacts.
- Each step opens at the top of the window.
- Shots: `lower` reaches the bottom of step 1 by clicking the empty end of the Back / Next row (the click scrolls it into view; it does nothing). No `preview-tip` state: the shots script moves the pointer away before it shoots, which closes the tooltip.
