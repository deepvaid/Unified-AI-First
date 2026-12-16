# Gift Card detail

- **Live path:** `/commerce/2002172/gift-cards/<id>`
- **Reached from:** Gift Cards list › click the code (e.g. "<code>") in a row (clicking elsewhere in the row did nothing)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled) · screenshots: gift-card-detail.jpg, gift-card-detail--2.jpg, gift-card-detail--channels-dialog.jpg, gift-card-detail--expiry-dialog.jpg, gift-card-detail--status-menu.jpg, gift-card-detail--send-dialog.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "GIFT CARDS · CUSTOM GIFT CARD DETAILS" (plain text, painted uppercase)
- Title: "<code>" (the gift card code, large) with a status chip beside it: "Published" (outlined green)
- Actions, right: "Send Gift Card" — outlined pill, opens a dialog · "Save" — filled, disabled (grey) until something changes

## Notices
none

## Tabs and filters
none

## Main content
Two columns. Left (wide): Balance card, Transaction History card. Right (narrow): Gift Card Status, Sales Channels, Contact cards.

**Balance card** — title "Balance", pencil icon top right (opens the expiry dialog). Label/value pairs: "Current Balance" `money "$ 0.00"`, "Initial Balance" `money`, "Expires" ("Doesn't expire" or a date), "Gift Card Message" (text). A grey placeholder image tile sits at the right of the card (the card's image).

**Transaction History card** — title "Transaction History". A single-line input "Write Internal Notes" with a send-arrow icon at its end. Below, a divided list of entries newest first, each: round user icon, "System" (blue), relative time "1 day ago", then a sentence such as "Redeemed $<amount> on Order #<n>. Current balance is $<amount>." or "Refunded $<amount> from Order #<n>. Current balance is $<amount>." The order reference is a blue link.

**Gift Card Status card** — title, then a select showing "Published". Options: "Published", "Draft".

**Sales Channels card** — title, pencil icon; text "This gift card can be redeemed only on these sales channels."; list with a green dot: "POS".

**Contact card** — title; `email` and `name` as two plain lines (no link, no pencil).

## Row actions
Order links in the history open that order. No kebabs.

## Footer and pagination
none (history is one long list; page ends under the card).

## Empty and loading
Not seen.

## What opens on this page
### Pencil on Balance → dialog "Edit Expiration Date"
Left list of presets with a check on the chosen one: "No Expiration" (selected), "1 Year From Now", "3 Years From Now", "5 Years From Now". Right: field "Expires on" (placeholder "YYYY-MM-DD", calendar icon) and an inline month/year calendar (month and year drop-downs with prev/next arrows, today ringed). Footer: "Cancel" (text), "done" (filled pill, lowercase in the DOM). Screenshot: gift-card-detail--expiry-dialog.jpg.
### Pencil on Sales Channels → dialog "Select Sales Channels"
One multi-select "Sales Channels" showing a chip "POS" with a remove x. Footer "Cancel", "Save". Screenshot: gift-card-detail--channels-dialog.jpg.
### Gift Card Status select → menu
"Published", "Draft". Screenshot: gift-card-detail--status-menu.jpg.
### Send Gift Card → dialog "Send Gift Card" (tall, scrolls)
Two locked fields (lock icon): "To" (contact email) and "From" (`<store name> <email>`). Heading "Email preview", then a bordered preview: "Subject: Your gift_voucher email", a light-blue banner with a gift-card illustration, "A Gift Card For You!", "Use the gift card code online", masked code "●●●● <last 4>", "You've received a gift voucher from POS", more below. Footer "Cancel" (text), "Send" (filled). Not sent. Screenshot: gift-card-detail--send-dialog.jpg.

## Odd things
- Breadcrumb eyebrow says "CUSTOM GIFT CARD DETAILS" though the page title is the code.
- "Save" is on the page header but status select and notes seem to be what it saves; it stays disabled until a change.
- Confirm button in the expiry dialog is lowercase "done" while others are capitalised.
- Empty-name history avatars are generic user icons.

## Deviations
- Email preview: no gift-card illustration (no matching component); the light-blue banner carries the text only.
- Transaction History rows: "System · 1 day ago" is one muted line above the sentence, not a blue name; entries are drawn from the card's spent amount.
- Balance card: no grey image tile at the right.
- Save enables on a change but saves nothing; the notes field's send arrow does nothing.
