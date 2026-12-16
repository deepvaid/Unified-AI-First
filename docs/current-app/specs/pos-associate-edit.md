# POS › Edit Associate (drawer)

- **Live path:** none of its own. It opens as a right drawer over `/commerce/2002172/pos/2/associates`; the address does not change (no `/associates/:id` page exists in the app's address bar).
- **Reached from:** Sales Channels › a POS channel › Associates tab › an associate's blue name link (rows with no name have no link; the row kebab has "Edit", see `sales-channel-edit.md`)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: pos-associate-edit.jpg, pos-associate-edit--role-menu.jpg
- **Older record:** none
- **Generation:** new layout

## Top of page
The Associates list stays behind a grey scrim. The drawer is on the right, about 450px wide, white, full height under the app bar, rounded left corners.
- Title: "Edit Associate" (bold, left) · close "x" icon at right, over a hairline.

## Notices
none

## Tabs and filters
none

## Main content
Fields, top to bottom, full width, outlined with floating labels:
1. "First Name*" (text, filled)
2. "Last Name*" (text, filled)
3. "PIN*" (password input, empty, label sits inside the box as a placeholder: the PIN is never shown)
4. "Role*" (select; value shown is the raw code `full_user`; options in order "Store Manager", "Sales Associate". The current value is not one of the options)
5. "Active" (select; value "Inactive" here; options Active / Inactive)
Buttons, right-aligned: "Cancel" (outlined pill) · "Save" (pill, greyed/disabled until something changes). Not pressed.

## Row actions
Escape closes the drawer with no prompt. Name link and kebab "Edit" open this same drawer.

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### Role → menu
Two options listed under the field: "Store Manager", "Sales Associate" (screenshot pos-associate-edit--role-menu.jpg).

## Odd things
- Not a page: no URL, so the replica's `/associates/:id` route should become a drawer on the list.
- Role value `full_user` is raw and matches no option, while the list's Role column shows "Sales Associate".
- Eyebrow and rail behind it are those of the Associates tab (`SALES CHANNELS · POS · ASSOCIATES`).
- DOM text of labels: "First Name*", "Last Name*", "PIN*", "Role*", "Active"; buttons "Cancel", "Save"; none painted uppercase.

## Deviations

- Role shows the raw code `full_user` as live does, an option matching none.
- The name link is an `<a>` that opens the drawer; no address change.
- Shares `AssociateDrawer.vue` with Create.
