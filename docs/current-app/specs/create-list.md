# New List (create list form)

- **Live path:** `/accounts/2002172/create_list?folder_id=` (the folder id is empty when started from the root)
- **Reached from:** Contact Lists (`/lists`) › "New List" (a link, `/create_list?folder_id=`; page title "Maropost - Create List")
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: create-list.jpg, create-list--2.jpg, create-list--list-type.jpg, create-list--brand.jpg, create-list--tooltip.jpg
- **Older record:** `docs/rebuild/new-list/AUDIT.md`
- **Generation:** old layout (text breadcrumb, uppercase buttons, label-in-border fields)

## Top of page
- Breadcrumb: "Contact Lists" (link to `/lists`) > "New List" (plain text)
- Title: "New List" (large bold, left of a centred form column ~990px wide)
- Subtitle, muted: "Enter details for New List"
- Actions at top: none

## Notices
none

## Tabs and filters
none

## Main content
One long form, fields stacked, each a bordered outlined field with its label inside as a placeholder-style label (floats into the border on focus or when filled). Form column starts ~125px in from the content edge.
General block (no card, on the page background), in order:
1. "List Name *" — text, full width, counter "0 / 150" below at the right (max 150)
2. Row: "List Type" — select, default "Normal" (floating label shown) · "Add to Manage Subscription Page" — select, default "No", with an info icon at its right
3. "Brand" — select, empty, full width (no default)
4. "Display Name" — text, full width, info icon at the right
5. "Description" — text, full width, info icon at the right
6. "Post URL" — text, full width, info icon at the right
Card "Email Campaign Fields" (white card, 12px shadow, heading bold):
7. Row: "From Name" — text · "From Email" — text
8. Row: "Reply To" — text · "Language" — select, default "English"
9. "Address *" — text, full width
Card "Carts": text "Set up a Cart Integration to view relevant details. " + link "Click here" (blue, underlined) + " to set it up now." (no fields; this account has no cart integration)
Footer buttons, left-aligned under the cards: "Cancel" (outlined, dark border, painted uppercase; DOM "Cancel") then "Save" (painted uppercase, disabled grey until the form is valid). Order: Cancel, Save.

## Row actions
none

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### List Type → menu (create-list--list-type.jpg)
Options: "Normal", "Suppressed" (DOM lower case "normal", "suppressed" values; the menu shows capitalised).
### Add to Manage Subscription Page → menu
Options: "Yes", "No".
### Brand → menu (create-list--brand.jpg)
This account shows one grey row "No data available".
### Info icons → dark tooltip, to the right of the icon (create-list--tooltip.jpg)
- Add to Manage Subscription Page: "Manage Subscription allows the subscribers to customize their experience by selecting the lists they want to subscribe to or unsubscribe from."
- Display Name: "The name of the list that is shown on the Manage Subscription page."
- Description: "The description of the list as it appears in the Manage Subscription page."
- Post URL: "A web hook that will fire each time a contact's subscription …" (rest of the text cut off at the window edge)
### Language, from the Email Campaign Fields card → select (not opened; default "English")

## Odd things
- Required marks: only "List Name *" and "Address *" (trailing asterisk in the label).
- Save is greyed (disabled) until List Name and Address are filled.
- The info tooltip is a narrow dark column to the right of the form and can run off the window edge.
- The left menu stays expanded, Marketing is not highlighted (CDP area).

## Deviations
- Labels sit above the fields (the design system's static label), not floating in the border.
- The "Post URL" tooltip text is cut off in live's capture; it ends with an ellipsis here.
- Carts' "Click here" goes to the Integrations address (live's target not captured), which lands on "Not rebuilt yet".
- The general fields have no card, as live. Cancel and Save go back to Contact Lists; nothing is stored.
