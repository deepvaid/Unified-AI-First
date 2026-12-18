# Global Suppression Lists

- **Live path:** `/accounts/2002172/settings/global-suppression-lists` (a list's Manage opens `/accounts/2002172/account-&-billing/global-unsubscribes`)
- **Reached from:** Settings › Contacts › Global Suppression Lists
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: settings-global-suppression-lists.jpg, --row-menu, --import-dialog, --manage, --manage-add-dialog, --manage-row-menu
- **Older record:** none
- **Generation:** new layout (small uppercase breadcrumb, rounded card, pill buttons)

## Top of page
- Breadcrumb: "SETTINGS · MANAGE GLOBAL SUPPRESSION LISTS" (painted uppercase, plain text)
- Title: "Manage Global Suppression Lists" (bold, large, content column about 1030 wide, indented from the left)
- No actions, no notices.

## Notices
none.

## Tabs and filters
none.

## Main content
One white rounded card. Card title "Manage Global Suppression Lists", under it "3 RECORDS" (painted uppercase, muted). No select-all column.
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | text (3 rows: "Do Not Mail List", "Brands Do Not Mail List", "Do Not SMS List") | no | left |
| 2 | "Number of Contacts" | uppercase | integer | no | right |
| 3 | "Actions" | uppercase | kebab icon button | no | right |

## Row actions
Row click: nothing. Kebab menu items (icon + label, DOM case): "Import", "Export", "Encrypted Export", "Manage". (Export and Encrypted Export not pressed.)

## Footer and pagination
none.

## Empty and loading
Account has data; empty not seen.

## What opens on this page
### Import → dialog (`--import-dialog`)
Title "Import <list name>" (e.g. "Import Do Not Mail List") with ✕. Body text: "The maximum file size is 128 MB and the accepted file formats for upload are .txt, .csv, and .zip. The Zip file contain only one file which can only be of .txt or .csv type. The csv file must contain a column with email addresses and header 'email'". Full-width outlined pill button "Select File". Footer: text button "Cancel", filled blue pill "Import".
### Manage → page "<list name> (<count>)" (`--manage`)
"Back" link with arrow above the title. Title "Do Not Mail List (84)". Actions right: two icon buttons (import, export), outlined "ENCRYPTED EXPORT", outlined "POST URL", filled blue "ADD NEW" (all painted uppercase; DOM text of the three: "ENCRYPTED EXPORT", "POST URL", "ADD NEW" in capitals). Table in a card, no card title: "EMAIL" (`email`), "CREATED AT" (`date "MMM DD, YYYY at hh:mm AM"`), "ACTIONS" (kebab). Footer "Rows per page:" select (10) and "1-10 of 84". Row kebab: "Edit", "Delete".
### Manage › ADD NEW → dialog (`--manage-add-dialog`)
Title "Unsubscriber", ✕. One outlined field "Add User Email *". Footer "CANCEL" (text), "SAVE" (filled blue), painted uppercase.

## Odd things
- The Manage page is a different generation from the list page: breadcrumb replaced by a "Back" link, title carries a count, buttons are capital-letter outlined pills, and it lives under `account-&-billing`.
- Page title sits in a narrower indented column; the Manage page uses full width.
- The list page's menu uses "Manage" but the page it opens is titled with the list name.

## Deviations
- Manage page: its "Back" link sits above `CurPage` (the kit has no slot for it) and goes to the list page. Its shots are under slug `settings-global-suppression-lists--manage` (states `manage-add-dialog`, `manage-row-menu`).
- Export and Encrypted Export items do nothing. Manage page's import/export icons, Encrypted Export and Post URL do nothing.
