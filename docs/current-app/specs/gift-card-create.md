# Create Gift Card

- **Live path:** `/commerce/2002172/gift-cards/create`
- **Reached from:** Gift Cards › "Create gift card" (opened by URL in this capture; the button goes to the same path per gift-cards.md)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled) · screenshots: gift-card-create.jpg, gift-card-create--contact-dialog.jpg, gift-card-create--channels-dialog.jpg, gift-card-create--channels-options.jpg, gift-card-create--expiry-dialog.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "GIFT CARDS · CREATE" (painted uppercase)
- Title: "Create Gift Card"
- Actions, right: "Cancel" (plain text) · "Save" (filled pill)

## Notices
Inline red validation text under Sales Channels: "Select at least one sales channel" (shown on load).

## Tabs and filters
none

## Main content
Two columns of cards.

Left:
1. **General Information** — field "Initial Value*" (text, no prefix shown in the box; `$` appears in the page text), field "Gift Card Message".
2. **Contact** — search select with magnifier "Search existing contact" (chevron), the word "OR", and outlined pill "+ Create new contact".
3. **Expiration Date** — help text "Countries have different laws for gift card expiry dates. Check the laws for your country before changing this date."; read-only field "Expires on" showing "No expiration" with calendar icon (click opens the dialog).

Right:
1. **Gift Card Status** — select "Published" (default).
2. **Sales Channels *** — circled "+" button at the right of the title; text "Define which sales channels this gift card is applicable for redeem. This gift card will be applicable only for those sales channels."; red error as above.
3. **Image** — "Add image of your gift card."; dashed drop zone with upload icon, "Drag and drop image here", "or", filled button "Choose file" (upload icon), hint "JPG, PNG, GIF, WebP up to 20MB each".

## Row actions
none

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### Create new contact → dialog "Add New Contact"
Fields: "Email*", "First Name*", "Last Name", phone with country flag/code selector (default Australia +61) and "Phone", "Company". Footer "Cancel", "Save". Screenshot: gift-card-create--contact-dialog.jpg.
### "+" Sales Channels → dialog "Select Sales Channels"
Multi-select "Sales Channels"; options loaded after "Loading…": "Select All", "POS" (checkboxes). Footer "Cancel", "Save". Screenshots: gift-card-create--channels-dialog.jpg, gift-card-create--channels-options.jpg.
### Expires on → dialog "Add Expiration Date"
Same as the detail page's "Edit Expiration Date" (presets No Expiration / 1 Year From Now / 3 Years From Now / 5 Years From Now, "Expires on" field, calendar; footer "Cancel", "done"). Title differs: "Add Expiration Date". Screenshot: gift-card-create--expiry-dialog.jpg.

## Odd things
- Sales channel error appears before the user touches anything.
- Page loads blank for ~10 s after the optimiser screen.

## Deviations
- Sales Channels "+" wraps under the help text rather than sitting at the title's right (the section header wraps with a description).
- Contact search lists sample contacts; "Loading…" before the channel options is not shown.
- Phone country is a select ("Australia (+61)") without a flag.
- Save and Cancel go back to the Gift Cards list; nothing is created.
