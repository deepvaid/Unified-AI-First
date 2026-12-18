# New Email Campaign (the wizard)

- **Live path:** `/accounts/2002172/campaigns/new/email`
- **Reached from:** Create New Campaign (`/campaigns/new`) › the "Email Campaign" card
- **Captured:** 2026-12-16 · window 1318×879 · screenshots: email-campaign-wizard.jpg, email-campaign-wizard--preheader-tip.jpg, email-campaign-wizard--tag-tip.jpg
- **Older record:** `docs/rebuild/new-campaign/AUDIT.md` Part 2 (29 Aug 2026, account 116000, same path, same wizard). Its step 1 matches today's word for word. **Steps 2–4 below come from it and were not seen live today**: moving on needs a name and subject typed and Next, and steps 3–4 need Save on step 2, which creates a draft campaign; Deepak chose not to change UAT (16 Dec).
- **Generation:** new (eyebrow, centred stepper, floating-label fields, sentence-case pill buttons)

## Top of page
- Eyebrow, top left, small uppercase grey: "EMAIL CAMPAIGNS" (a link to the campaign list) · "NEW EMAIL CAMPAIGN". No title.
- Under it, centred: a four-step stepper, numbered circles joined by short rules: "1 Details" · "2 Contacts" · "3 Content" · "4 Schedule". The current step's circle is filled blue with a white number and its label is dark; the others are outlined grey. Clicking a step does nothing.

## Notices
Each step has its own (below).

## Tabs and filters
none.

## Main content
One column (about 840px), left-aligned under the stepper. Each screen: a 17px bold heading, a grey sub-line, the fields, notices, then the buttons at the bottom left.

### Step 1 — Details (seen live)
- "Campaign Details" · "Enter the details of your campaign."
- "Campaign Name *" (text), persistent hint under it: "You cannot use emojis in this field."
- "Subject *" (text), a smiley icon inside the field's right end (opens an emoji picker)
- "Preheader" (text), smiley icon inside; an ⓘ icon outside the field's right; counter "0 / 100" under the field's right. ⓘ: "Enter a short summary text that follows the subject line when the email is viewed from the inbox."
- "Select Campaign tag" (a select with a chevron); an ⓘ outside its right. ⓘ: "You can assign multiple tags to your campaign. Tags are useful for custom reporting." The older record: a checkbox list with "Select All (n)", nested tags with child counts, typeahead.
- A plain line with an ⓘ icon: "Campaign is in draft mode, please Save on Step 2."
- Buttons: "Back" (outlined pill → the campaign type chooser) · "Next" (greyed, disabled until Campaign Name and Subject are filled)

### Step 2 — Contacts (older record)
- "Contacts" · "Select the contacts to which the campaign must be sent."
- "Brands" (select) · "Select Segment *" · "Select Table *" · "Select List *": checkbox multi-selects with "Select All", a contact count after each option, typeahead. The label carries the number chosen: "Select List * (0)".
- Notice: "Please select either List, Segment or Table."
- Sender block, two columns: "From Name *" (hint "You can not use special characters or emojis in this field.") · "From Email *" · "Reply To *" · "Language *" (select, "English") · "Address *" (full width). Picking a list fills From Name, From Email, Reply To, Address and Language from the list's settings.
- A second notice about that autofill ("In case of multiple lists, "From Name", "From Email", "Reply To" & "Address" will be autofilled based …"): the record has it cut off, so it is not drawn.
- "Add Suppress Contacts" · "Select the contacts to which the campaign must not be sent.": "Select Suppress List (0)" ⓘ · "Select Suppress Journey (0)" · "Select Suppress Segment (0)" · "Select Suppress Secure List (0)" ⓘ (the ⓘ texts were not recorded).
- Notice: "To avoid losing the progress, click save before proceeding to the next step."
- Buttons: "Back" · "Next" · "Save" (disk icon). Next and Save disabled until a list, segment or table is picked. Next saves the draft live.
- After moving on with a list of 0 contacts: a yellow notice at the top centre, "You have selected list(s) having 0 contacts for this campaign. The campaign will not be send unless you have at least 1 contact selected." (live's wording).

### Step 3 — Content (older record)
- "Content" · "Select the content for your campaign."
- "Content Name *": a searchable single select over the account's email contents.
- Toggle "Show email preview link", ⓘ "If you are having trouble viewing this email, click here."
- Toggle "Dynamic content preview", ⓘ "The content previewed will be from a contact selected from your targeted audience. If you are targeting to a very complex segment, then the screen may timeout."
- A preview card: "Render Preview" button at its top right (disabled until a content is chosen) and a pencil beside the preview that opens the content editor full screen ("Edit Content", "Editor Type: DnD"). Before a content is chosen the card shows a grey placeholder picture; after, the email renders inline with its merge tags visible.
- Buttons: "Back" · "Spam Check" · "Save". There is no Next.

### Spam Check (older record; still step 3 on the stepper)
- "Spam Check" · "Identify deliverability issues that could impact campaign performance."
- A spinner while it checks, then a large green ring with "Spam Score" and "0" in its middle, and "Fantastic! Your spam score is all clear!" under it.
- Buttons: "Back" · "Next"

### Step 4 — Schedule (older record)
- "Schedule" · "Select a method for scheduling your campaign."
- "Schedule with *" (select: "Send Now", "Priority Send", "Time Zone Optimization", "Recurring"), ⓘ listing the methods:
  - "Send Now: Send the campaign now."
  - "Priority Send: Send the campaign to your most engaged contacts first."
  - "One-Time/Time Zone Optimization: Send the campaign to your contacts as per their time zone."
  - "Send-Time Optimization: Send the campaign at your contacts' best time or best day or both based on their email opening habits. In absence of prior history, the campaign is sent at the date and time selected in the date picker."
  - "Conversion-Time Optimization: Send the campaign at your contacts' best time or best day or both based on their online purchase habits. In absence of prior history, the campaign is sent at the date and time selected in the date picker."
  - "Recurring: Send the recurring campaign by creating a schedule."
- Send Now: nothing more. Priority Send and Time Zone Optimization (and before a method is picked): "Select Date *" (hint "DD/MM/YYYY format", calendar icon) · "Select Time *" (clock icon) · toggle "Pre-Send Calculation", ⓘ "Enabling early pre-send calculation will start calculating audience 3 hours ahead of scheduled send time to ensure campaigns are not delayed."
- Recurring: two grey panels, one radio each: "Select Day Of Week" (Mon … Sun checkboxes and "Select Time *", 00:00) and "Repeat Every" (select Day / Week / Month / Year and "Select Time *").
- "Send Test Email" · "Select contacts to send test email. You can send test email to a maximum 10 emails and a total of 20 contacts in the list(s) added.": "Subject *" (filled with "Test " + the campaign's subject; smiley icon) · "Enter Email (0)" (type an address, Enter makes a chip) · "Select List (0)" ⓘ · "Send Test" (disabled until there is a recipient).
- Buttons: "Back" · "Review" · "Save" (disabled until something changes)

### Review (older record; still step 4 on the stepper)
- "Review" · "Final review for your campaign." Sections split by rules, each with a pencil that goes back to its step:
  - Content: Content Name · "Email Preview Link" YES / NO · the email rendered inline
  - Campaign Details: Campaign Name · Subject
  - Contacts: Select Lists (chips) · From Name · From Email · Reply to · Language (shows the code, "en") · Address
  - Schedule: Schedule with · "Day and Time" (for Send Now, the current date and time, "29/08/2026 09:44")
- Buttons: "Back" · "Send Now" (when the method is Send Now) or "Schedule" (any other method)

## Row actions
none.

## Footer and pagination
none.

## Empty and loading
none beyond the content placeholder and the spam check spinner.

## What opens on this page
Step 1's emoji pickers and the tag list were not opened. Nothing after step 1 was seen live.

## Odd things
- The stepper has four steps but six screens (Spam Check shares step 3, Review shares step 4).
- Step 3 has no Next: Spam Check is the only way on.
- "please Save on Step 2" and "click save before proceeding" although Next saves.
- Review shows the language code "en"; "will not be send" (live's wording).

## Deviations
Checked again 2026-12-17: step 1 reads word for word as above (at a narrow window the stepper shows its numbers only).

- **The target look** (product owner's ask, 17 Dec 2026): the target's wizard frame (`MpWizardShell` + `MpWizardStepCard`). The eyebrow stays, "New Email Campaign" is the title, the stepper sits under it, each screen's heading and line head its card, and live's buttons are in the band at the foot, with the reason while the way on waits. A back link goes to the list.
- Steps 2–4, Spam Check and Review are drawn from the September record and were not seen live today.
- Live's ⓘ texts are the fields' hints; "Schedule with" shows the chosen method's. An ⓘ whose text was not recorded is left out.
- The smileys open a short list of emoji (`EmojiButton.vue`); live's full picker is not in the design system (see gaps).
- Steps 2 and 4 put the audience selects side by side (the record does not say how they are laid out) and head the sender fields "Sender". Picking lists fills the sender from the first chosen list; every sample list has settings. The notice "Please select either List, Segment or Table." goes once one is chosen.
- Step 3: "Edit Content" (live: a pencil) opens the content in the replica's email editor, in a new tab. Render Preview is left out: choosing a content renders it at once.
- Dates and times are the browser's own pickers. Recurring's grey panels are bordered cards, and its interval select is named "Interval" (no label was recorded).
- Save keeps the campaign in Email Campaigns as a draft, Send Now and Schedule as sent or scheduled, for the visit (`campaigns/useCampaignDraft.ts`); nothing is sent. Leaving with unsaved changes asks first.
- Review lists the chosen segments and tables too, and shows "Day and Time" for every method (only Send Now's was recorded).
- The spam check always passes, after 0.4 s. The autofill notice (cut off in the record) and the 0-contacts notice (no sample list is empty) are not drawn.
- Select Campaign tag → `MpTreeDropdown`; its tags and Select Table's two tables are fictional. Brands and Select Suppress Secure List have no options, as the replica has none. Lists, segments, journeys and contents are the replica's sample rows.
