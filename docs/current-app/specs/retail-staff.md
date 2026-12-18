# Retail › Staff

- **Live path:** `/commerce/2002172/retail/associates?page=1` (detail: `/commerce/2002172/retail/associates/<id>?page=1`)
- **Reached from:** left menu › Retail › Staff
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled to 1568×754) · screenshots: retail-staff.jpg, retail-staff--active-2.jpg, retail-staff--add-drawer.jpg, retail-staff--detail.jpg
- **Older record:** none
- **Generation:** new layout

## Top of page
- Eyebrow: "RETAIL · STAFF" (painted uppercase)
- Title: "Staff"
- Sub: "Manage store staff, roles, location assignments, and POS access for POS."
- Actions, right: "Add Staff" — filled blue pill → opens a drawer

## Notices
none

## Tabs and filters
- Underline tabs with a mono-spaced count: "All 22" (default), "Active 9", "Inactive 13". Counts are part of the tab label.
- Search field right-aligned under the tabs, placeholder "Search staff" (magnifier icon, outlined, wide).

## Main content
One card, title "Staff", meta "22 RECORDS". Table:

| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Name | uppercase | blue bold link of full name with muted line "<email>" (or "<email> · <phone>"); rows with no name show the email as plain text, no link | no | start |
| 2 | Type | uppercase | grey filled chip "Full User" / "POS Only User" | no | start |
| 3 | Last Login | uppercase | relative time ("about 12 hours ago", "4 days ago", "3 months ago") or "—" | no | start |
| 4 | Active | uppercase | switch (on = blue); faded and disabled on the nameless rows | no | start |

## Row actions
Click on a name link opens the detail page. Nameless rows are not clickable. No kebab.

## Footer and pagination
"Rows per page:" "10", "1-10 of 22" (Active tab "1-9 of 9"), chevrons.

## Empty and loading
Account has data.

## What opens on this page
### Add Staff → drawer (right, ~640 wide, scrim)
Title "Create POS Only Staff", sub "Create a staff member with PIN access to the Point of Sale application.", ✕. Fields in a 2-column grid: "First Name*", "Last Name*", "Email", "Phone number", "PIN *" (eye toggle at right; hint "Required when status is Active."), text button "Generate PIN" beside it, select "Active*" (value "Active"). Footer: "Cancel" (text), "Create Staff" (filled blue, disabled until valid). Screenshot: retail-staff--add-drawer.jpg.

### Name link → page "Staff details"
Eyebrow "RETAIL · STAFF · STAFF DETAILS"; title is the person's name; sub "Review and edit POS settings for <name>."; actions right: "‹ Back" (text), "Delete staff" (outlined red, disabled when the person has transactions), "Save changes" (filled blue). Blue info notice (when disabled delete): "This staff member has processed transactions and cannot be deleted. Mark them Inactive to prevent access to the POS app." Two columns. Left card "Staff details" / "Update profile, PIN, and POS status.": fields "First Name*", "Last Name*", "Email", "Phone number", "PIN *" (masked, eye toggle, hint "Required when status is Active."), "Generate PIN" text button, select "Active*". Right card "Timeline" / "Tracks who created, updated, deactivated, or deleted this staff member.": entries each with a blue dot, bold event ("Associate updated", "Associate activated", "PIN released", "Associate deactivated", "Associate created"), date "Mon DD, hh:mm AM" at right, `<email>` line, optional detail line ("PIN:set -> set", "Reason: deactivated") and a small blue chip "POS". Screenshot: retail-staff--detail.jpg (PIN masked grey).

## Odd things
- Tab counts are in a different (monospace) font.
- Some staff rows have no name, only an email, and a disabled switch.
- Duplicate people appear (same email, different type).
- Sub copy "…POS access for POS."

## Deviations

- Staff detail is at `associates/[associateId]`; its PIN is a masked stand-in, Generate PIN fills a random sample value.
- Delete staff is disabled and the notice shown for people with transactions (sample: all active people); others get an enabled Delete.
- Timeline entries are the same sample set for every person.
