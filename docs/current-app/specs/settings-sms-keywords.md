# SMS Keywords

- **Live path:** `/accounts/2002172/mobile_keywords`
- **Reached from:** Settings › Campaigns › "SMS Keywords"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-sms-keywords.jpg, settings-sms-keywords--new-keyword.jpg, settings-sms-keywords--action-select.jpg, settings-sms-keywords--invalid-response.jpg
- **Older record:** none
- **Generation:** new layout (small uppercase eyebrow, pill buttons, bold title).

## Top of page
- Eyebrow breadcrumb: "SETTINGS · SMS KEYWORDS" (painted uppercase, plain text).
- Title: "SMS Keywords".
- Actions, right side, in order: "Invalid Response Message" (outlined pill, no icon) → opens drawer · "New Keyword" (filled blue pill) → opens drawer. Both DOM-case, not uppercased.

## Notices
none.

## Tabs and filters
none.

## Main content
One card with title "SMS Keywords" and meta "0 RECORDS" (painted uppercase). Table, no select-all checkbox column.
| # | Header | Painted | Cell type | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | KEYWORD | uppercase | text | not seen | left |
| 2 | STATUS | uppercase | not seen (empty account; likely chip/toggle) | not seen | left |
| 3 | USED IN CAMPAIGNS | uppercase | number | not seen | left |
| 4 | REPLIES | uppercase | number | not seen | left |
| 5 | CLICKS | uppercase | number | not seen | left |
| 6 | CREATED AT | uppercase | date | not seen | left |
| 7 | UPDATED AT | uppercase | date | not seen | left |
| 8 | ACTIONS | uppercase | row actions | no | right |

## Row actions
Not seen: the account has no keywords.

## Footer and pagination
"Rows per page:" select showing "10" (chevron) · "0-0 of 0" · previous and next chevrons (disabled).

## Empty and loading
Centered text in the table: "No SMS keywords found".

## What opens on this page
### "New Keyword" → right drawer
Title "Add New Mobile Keyword", close ✕ top right. Intro: "Once you create a keyword you will not be able to change the name or actions associated with this keyword." Fields, in order:
- "Keyword *" (text input, outlined; floating label) and "Action *" (select, same row, half width). Action options: "Subscribe", "Unsubscribe", "Add To DNM", "-".
- On choosing a list action a third full-width field appears: "Select Contact Lists (0)" (multi-select) between the row and the message (seen under the open Action list; the action that triggers it was not selected).
- "Message *" (large textarea). Bottom toolbar inside it: "Click Tracking" with a toggle (on by default), an emoji icon button, and a "Keywords" button (briefcase icon, merge tags). Under it, right: "1 SMS" with an info icon and "0/160" counter.
- Toggle "Keyword Status" (on by default) with caption "This toggle will enable this Keyword to be shown in the list of keywords during SMS campaign creation process."
- Button "Save" (filled blue pill, bottom left). No Cancel; close is the ✕.
### "Invalid Response Message" → right drawer
Title "Invalid Response Message", ✕. Intro: "When customers respond with incorrect keyword or an error, this message will be shown to them. This will apply to all Keywords." "Message *" textarea with the same toolbar (Click Tracking toggle on, emoji, "Keywords") and "1 SMS" / "0/160". Divider, then section "Send Test Message": grey info strip "Please select which assigned number to use to send the Test message."; in a bordered box: select "From Number" (shows the account's sending number, `<phone>`), text input "Test Phone Number", disabled text button "Send Test". Then a filled "Save" button at the bottom (a loading spinner shows briefly on open).

## Odd things
- A spinner sits in the Save button for a moment after a drawer opens.
- Table header here is painted uppercase while buttons are not.

## Deviations
- Footer line "0-0 of 0" and Rows per page options come from CurTable (5/10/25/50/100).
- Message toolbar (Click Tracking, emoji, Keywords) sits in a row under the textarea, not inside it; Save is in the drawer footer.
- Table spinner in Save on open not drawn.
