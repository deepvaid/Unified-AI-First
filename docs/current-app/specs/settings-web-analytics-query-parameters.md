# Web Analytics Query Parameters

- **Live path:** `/accounts/2002172/settings/web-analytics-query-parameters`
- **Reached from:** Settings › Campaigns › "Web Analytics Query Parameters"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-web-analytics-query-parameters.jpg, settings-web-analytics-query-parameters--add-parameter.jpg
- **Older record:** none
- **Generation:** new layout, narrow form column (about 1055 wide, starting 365 from the content edge).

## Top of page
- Eyebrow breadcrumb: "SETTINGS · WEB ANALYTICS QUERY PARAMETERS" (painted uppercase), left of the column.
- Title: "Web Analytics Query Parameters".
- Actions, right side: none when empty. After "Add Parameter" is pressed: "Cancel" (outlined pill) and "Save" (filled blue pill) appear at the right of the title row.
- Intro: "Each provided name and value pair will be appended as a query string parameter at the end of all website link URLs in the content. Click to read more about " + link "Web Analytics Query Parameters." (blue).

## Notices
Grey filled block (rounded, no icon, not dismissible), text: "Note: In order to see conversion events captured in Google Analytics to be attributed to Maropost, please ensure the following query parameters are present with the values indicated:" then three lines: "utm_source: maropost", "utm_medium: email", "utm_campaign: {{campaign.name}}".

## Tabs and filters
none.

## Main content
Empty state in a dashed-border box: "No query parameters configured" / "Click "Add Parameter" to get started" and an outlined pill button "Add Parameter" centered.

## Row actions
After Add: each parameter is a row with an inline trash icon at the right (delete).

## Footer and pagination
none.

## Empty and loading
Empty text as above (the account has no parameters). Blank grey panel with a spinner while loading.

## What opens on this page
### "Add Parameter" → in-page form (replaces the empty box)
Section heading "Default Parameters" (bold) with "Add Parameter" (outlined pill) at its right. Column labels "Name" and "Value" above a row of two text inputs (placeholders "Name" and "Value", outlined, Name about 520 wide, Value about 470) and a trash icon button at the row end. The "Cancel" and "Save" buttons appear in the title row. Cancel was pressed and the empty state returned. Screenshot: settings-web-analytics-query-parameters--add-parameter.jpg.

## Odd things
- The Add button swaps the empty box for the form and adds the title-row buttons; there is no separate dialog.
- Column labels sit above the inputs outside any table.

## Deviations
- Note block is an info MpAlert (blue), live is grey.
- Name/Value labels are field labels, not column labels above the row.
- Add Parameter in the empty state adds a first row; Save keeps rows, Cancel clears them.
- Add Parameter in the empty state is the filled button (MpEmptyState's action), live's is outlined.
