# Transactional Email › New Campaign (step 1)

- **Live path:** `/accounts/2002172/transactional_campaigns/new`
- **Reached from:** Transactional Campaigns › "New Campaign" button (client-side route, no dialog)
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: transactional-new.jpg, transactional-new--2.jpg
- **Older record:** none
- **Generation:** new layout (small-caps eyebrow, display title, outlined floating-label fields, black pill SAVE)

## Top of page
- Eyebrow, two crumbs: "CAMPAIGN" (link to `/transactional_campaigns`, painted uppercase) · "NEW TRANSACTIONAL CAMPAIGN" (plain)
- Title: "New Transactional Campaign"
- Subtitle: "Enter the details of your campaign."
- Actions: none at the top.

## Notices
none.

## Tabs and filters
none.

## Main content
One single-step form, full width, no card, no sections. Every field is outlined with a floating label inside the box; required fields end in `*`.
| # | Label | Control | Notes |
|---|---|---|---|
| 1 | "Campaign Name*" | text | helper below: "You cannot use emojis in this field." |
| 2 | "Subject*" | text, emoji-picker icon at the right end | full width |
| 3 | "Preheader" | text, emoji-picker icon, info icon (i) outside the box at the right | optional |
| 4 | "From Name*" | text | left half |
| 5 | "From Email*" | text | right half |
| 6 | "Reply To*" | text | left half |
| 7 | "Language" | select, default "English" | right half; label floats because it has a value |
| 8 | "Content*" | select (chevron), empty | left half; to its right a link "Preview" with an eye icon |
| 9 | "Show email preview link" | toggle, off, info icon (i) after the label | |
| 10 | "Select Campaign tag" | select (chevron), info icon outside at the right | |
| 11 | "Address*" | text | full width |
- Button: "SAVE" — black pill, disabled (grey) until the form is valid. DOM "SAVE", not uppercased by CSS (typed in caps). No Cancel or Back button.

## Row actions
none.

## Footer and pagination
none.

## Empty and loading
none.

## What opens on this page
Nothing was opened (read only). "Preview" needs a Content choice first.

## Odd things
- It is "step 1" only in the sense of the task; the live page is a single form, not a wizard.
- Eyebrow says "CAMPAIGN" (not Transactional) and links to the list.
- The page scrolls inside the content card; SAVE sits at the very bottom.

## Deviations
none.
