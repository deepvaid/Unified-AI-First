# QuickBooks Integration

- **Live path:** `/accounts/2002172/settings/quickbooks-integration` (the app adds `?page=1`)
- **Reached from:** Settings › Integrations › "QuickBooks Online"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-quickbooks.jpg
- **Older record:** none
- **Generation:** new layout, with an integration-style header (logo beside the title) and a black "Add Connection" button that differs from the blue pills elsewhere in Settings

## Top of page
- Breadcrumb: "Settings" (link) · "QuickBooks Integration" (current), painted uppercase. Sits tight above the title and is indented slightly less than the title block of other settings pages.
- Title block: round green QuickBooks "qb" logo at the left; title "QuickBooks Integration" (bold, large); subtitle under it "Integration with QuickBooks Online".
- Actions in the header: none.

## Notices
A flat light-grey text block (no icon, no border, no colour tone), not dismissible, under the title:
- Lead line (small, bold-ish): "Maropost will be able to:"
- Body: "Sync customers, products, invoices, payments, and refunds from this store to your QuickBooks Online company when orders are paid. Tax amounts from Maropost are sent to the tax codes you map—QuickBooks won't recalculate them." followed by a link "Learn More" (blue, underlined; opens an external help site in a new context).

## Tabs and filters
none.

## Main content
1. Button "Add Connection" — solid black pill, DOM case, no icon, left-aligned under the notice. It starts the sign-in with Intuit (an external sign-in), so it was NOT pressed.
2. Section heading "Integrations" (bold, outside the card).
3. Card (table) with no title. Columns:
   | # | Header | Painted | Cell | Sortable? | Align |
   | 1 | Company Name | uppercase | company name (`<company name>`; not seen) | no | left |
   | 2 | Actions | uppercase | row actions (not seen) | no | right |
   Empty state inside the card: centred muted text "No QuickBooks companies yet. Connect QuickBooks to send paid orders to your books." No footer or pagination shown when empty.

## Row actions
Not seen (no connected company).

## Footer and pagination
none shown (empty table).

## Empty and loading
Empty text as above, in muted grey.

## What opens on this page
### "Add Connection" → external Intuit sign-in (not opened)
Pressing it leaves the app to sign in on Intuit; not recorded.
### "Set up sync" dialog (read from the page's markup, not seen on screen)
The page holds a dialog that appears after returning from Intuit. Its text, in order: title "QuickBooks" then heading "Set up sync"; "Choose the store and start date for this QuickBooks company."; "One store per QuickBooks company. Stores linked elsewhere can't be selected."; field "Company" (read-only; helper "From QuickBooks. Chosen when you signed in on Intuit."); select "Select Store *"; date field "Sync start date *" (helper "Orders from this date onward will sync. Older dates take longer."); a checkbox or toggle "Sync historical data"; buttons "CANCEL" and "CONTINUE" (uppercase as written in the markup; button styling not seen). Layout, widths and the order of controls on screen were not captured.

## Odd things
- The only Settings page here with a brand logo beside the title and a black primary button.
- The notice has no alert styling, just grey text with a link.
- The "Set up sync" dialog is never visible without connecting, so a replica needs it built from the text above.

## Deviations

- QuickBooks logo beside the title: no design-system match, left out.
- "Set up sync" dialog not built: nothing opens it while Add Connection does nothing.
- Notice drawn as MpAlert tone info (live is plain grey text).
