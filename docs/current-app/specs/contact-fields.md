# Contact Fields (Fields)

- **Live path:** `/accounts/2002172/custom_fields` (tab state is not in the URL)
- **Reached from:** left menu › CDP › Fields (page title "Maropost - Fields")
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: contact-fields.jpg, contact-fields--add-dialog.jpg, contact-fields--default-tab.jpg, contact-fields--edit-default-dialog.jpg
- **Older record:** `docs/rebuild/custom-fields/AUDIT.md` (this page has since been moved to the new layout: blue pill buttons, dotted background, tabs)
- **Generation:** new layout (uppercase eyebrow, pill buttons, dotted canvas). It takes ~15 s to paint on first load: the content area is blank (dotted) until then.

## Top of page
- Eyebrow: "MY FIELDS" (DOM text uppercase; small grey, plain)
- Title: "Fields" (large bold h1, no count)
- Actions, top right: blue (primary #0071A8-like) pill button "Add Field" (DOM and painted as written, no uppercase) → opens Add Field dialog. On the Default fields tab the button becomes "Edit Default Field" → opens Edit Default Field dialog.
- Under the button, right aligned small text: "Note: Datetime fields are processed using Eastern Time (ET)"

## Notices
Only the note above (plain text, no box).

## Tabs and filters
Underlined tabs under the title row, left: "Custom fields" (selected by default, blue text + blue underline) · "Default fields". Sentence case, not uppercase. No search, no filters.

## Main content
### Custom fields tab
A rounded white card with a hairline border (larger radius than the old pages). Card header: "Fields" (bold) and under it a small uppercase meta "0 RECORDS" (count of rows). Table headers painted uppercase, small, bold grey (DOM "Field Name" etc. with text-transform uppercase):
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Field Name | FIELD NAME | text | not seen (empty) | left |
| 2 | Field Type | FIELD TYPE | text | not seen | left |
| 3 | Default Value | DEFAULT VALUE | text | not seen | left |
| 4 | Display Name | DISPLAY NAME | text | not seen | left |
| 5 | Actions | ACTIONS | row actions (not seen, no rows) | no | right |
Empty row text centred bold: "No records found".
### Default fields tab (contact-fields--default-tab.jpg)
Card without a header, headers NOT uppercase here (sentence case, grey): "Field Name" · "Field Type" · "Default Value". Rows: "First Name" / "string" and "Last Name" / "string" (type shown lowercase), empty default. No actions column, no footer. Slightly larger row text (about 16px) than the custom table.

## Row actions
none seen on the custom tab (empty); default rows are not clickable.

## Footer and pagination
Custom tab only: "Rows per page:" (10, chevron-down) · "0-0 of 0" · prev/next chevrons (disabled).

## Empty and loading
Empty custom state: "No records found" inside the table. Loading: blank dotted canvas with only the left nav.

## What opens on this page
### Add Field → dialog (contact-fields--add-dialog.jpg)
Centred modal about 500px wide, white, rounded, scrim. Title "Add Field". Fields, outlined with floating labels on the border: "Field Name*" (text, focused on open); "Field Type*" (select, default "String", helper "You cannot change Field Type once this custom field is created."; options in the legacy drawer were String, Integer, Boolean, Datetime, Text, Float); "Default Value" (text); "Display Name" (text, helper "This will be shown as the field's name"); "Description" (text); a switch row "Add to the Edit Profile Page" with an (i) icon (off by default) and helper "Enabling this feature will display this Custom Field data on the Edit Profile page, visible to your contacts." Footer right: "Cancel" (text button) and "Save" (blue pill), sentence case.
### Edit Default Field → dialog (contact-fields--edit-default-dialog.jpg)
Title "Edit Default Field"; two outlined text fields "First Name" and "Last Name" (both empty: they hold the display label); footer "Cancel" (text) and "Save" (blue pill). The screenshot shows a password-manager tooltip ("Unlock 1Password") from a browser extension, not part of the app.

## Odd things
- Different generation from the other CDP pages: sentence-case tabs, blue pills, rounded card with meta count "0 RECORDS".
- Table header casing differs between the tabs (uppercase on Custom, sentence case on Default).
- The same Add custom field form exists as a right drawer on New Contact (with an uppercase black Save); here it is a modal with a blue Save.
- The default field type is shown lowercase ("string") while the add form says "String".

## Deviations

- The Eastern Time note sits under the "Add Field" button in the actions slot, as live.
- Custom fields row actions are not drawn: live shows none (the table is empty).
