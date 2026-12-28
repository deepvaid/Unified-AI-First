# Custom Fields (Commerce)

- **Live path:** `/commerce/2002172/settings/custom-fields` (the app adds `?filters=…` for the level); New is a page at `/commerce/2002172/settings/custom-fields/new`
- **Reached from:** Settings › Others › "Custom Fields"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-custom-fields.jpg, settings-custom-fields--level-menu.jpg, settings-custom-fields--new.jpg, settings-custom-fields--new-type-menu.jpg, settings-custom-fields--new-status-menu.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow breadcrumb, pill buttons, rounded cards)

## Top of page
- Breadcrumb: "Settings" (link) · "Custom Fields" (current), painted uppercase.
- Title: "Custom Fields".
- Actions, right side, in order: select "Select Level" (outlined, floating label, shows "Product", chevron) · "New Custom Field" — filled blue pill, DOM case; an `<a>` that goes to the `/new` page.

## Notices
none.

## Tabs and filters
- "Select Level" select; options in order: "Product" (default), "Variants", "Collections", "Categories", "Orders". Changing it filters the table (it is a filter, not a tab).
- Inside the table card, under its title: a row "Filter by:" then a removable chip "Field type: Product" (a ⊗ icon) and a text button "Clear".

## Main content
One card titled "Custom Fields", meta "0 RECORDS" (painted uppercase), then the filter row, then the table. No select-all column.
| # | Header | Painted | Cell type and format | Sortable? | Align |
| 1 | Name | uppercase | field name text (cell not seen) | no | left |
| 2 | Level | uppercase | level text | no | centre |
| 3 | Type | uppercase | field type text | no | centre |
| 4 | Status | uppercase | status (Active / Inactive; style not seen) | no | centre |
| 5 | Updated At | uppercase | date (format not seen) | no | centre |
| 6 | Actions | uppercase | row actions (not seen) | no | right |

## Row actions
Not seen (0 rows at the Product level; the other levels were not opened).

## Footer and pagination
"Rows per page:" select (10) · "0-0 of 0" · previous / next chevrons (disabled).

## Empty and loading
Empty row text: "No records found".

## What opens on this page
### Select Level → menu
Floating list under the select with the five options above; the selected one is highlighted light blue.

### "New Custom Field" → page "Add Custom Fields" (nothing saved)
- Breadcrumb: "Settings" › "Custom Fields" › "New" (painted uppercase). Title "Add Custom Fields" (large, left).
- Header actions, right: "Cancel" (text button) then "Save" (filled blue pill). Both DOM case.
- Two columns. Left card, heading "Add New Specific":
  - "Name" — text input (floating label, no star)
  - "Description" — textarea, about 3 rows (floating label)
  - Row of two selects: "Level" (default "Product"; options as above) and "Field Type" (default "Short Text (80 char)"). Field Type options in order: "Short Text (80 char)", "Text (255 char)", "Text Area (Long)", "Date", "Integer Number", "Decimal Number", "True/False", "Single-Select Dropdown", "Multi-Select Dropdown", "HTML Enriched Text".
  - Grey rounded info box: "If you're currently importing a product file, newly created custom fields will not appear in the mapping step unless you restart the import process. To include this field in your import, please go back and start the import again after saving."
- Right column, two cards:
  - "Field Status" — select, default "Active"; options "Active", "Inactive".
  - "Availability" — shows a spinner, then "No records found" (a list of stores/channels the field applies to; empty on this account).
- Field-type-specific extra inputs (e.g. options for dropdowns) were not opened.

## Odd things
- The level is chosen on the list page and again in the form.
- "Add New Specific" is the card heading as written (sic), and the page title is plural, "Add Custom Fields".
- No required stars on Name.

## Deviations

- Select Level is the design system's round pill in the table's head (`kit/CurFilterSelect.vue`): it names the level, or "Level" with none chosen.
- Availability shows "No records found" without the spinner.
- Type-specific extra inputs not built (not captured). Save and Cancel return to the list.
