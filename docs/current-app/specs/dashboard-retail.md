# Dashboard › Retail

- **Live path:** `/accounts/2002172/dashboard?tab=retail`
- **Reached from:** left menu › Dashboard › "Retail" tab
- **Captured:** 2026-12-15 · window 1728×887 · screenshots: dashboard-retail.jpg, dashboard-retail--2.jpg, dashboard-retail--datepicker.jpg, dashboard-retail--location-select.jpg
- **Older record:** none
- **Generation:** new layout (rounded cards with soft gradient, pill controls, Inter-like type, uppercase micro labels).

## Top of page
- Tabs: "Marketing", "Service", "Commerce", "Retail" (selected).
- Title: "Retail" (bold, large) with grey line "<n> connected registers across all locations." (example "11 connected registers across all locations.").
- Right side controls, left to right: a pill outlined date button with calendar icon, `date "D Mon YYYY"` (example "15 Dec 2026") and a chevron; an outlined select with floating label "Location", value "All locations".

## Notices
none.

## Tabs and filters
- Date button → popover calendar (see below).
- Location select → options: "All Locations", then the location names, one per row (four here, city names).

## Main content
Four stat cards in a 2×2 grid (rounded 16, very light gradient, thin border). Each card: a coloured icon tile (rounded square) at the top left; at the top right an uppercase micro label (painted uppercase, grey bold) with a grey sub-line under it; a very large bold number or money bottom left; under it a green trend arrow icon and a green caption; at the bottom right a small filled sparkline area in the card's colour.
1. Icon: green bar-chart tile. Label "SALES TODAY" / "All locations". Value money "$ <n>" (format `$111.20`). Caption "<n> sales today". Green area sparkline.
2. Icon: blue cash-register tile. Label "TRANSACTIONS" / "Completed today". Value count. Caption "<n> returns". Blue sparkline.
3. Icon: orange basket tile. Label "AVERAGE BASKET" / "Per sale". Value money. Caption "$<n> avg refund per basket". Orange sparkline.
4. Icon: violet wifi tile. Label "CONNECTED REGISTERS" / "Across all locations". Value count. Caption "<n> linked locations". Violet sparkline.
Below: white rounded section "Quick actions" (bold) with grey line "Jump to common tasks" and one tile (half width): icon tile (blue list/doc), bold "View transactions", grey "Search and refund POS sales". The tile is a clickable block (no anchor; not opened).

## Row actions
none.

## Footer and pagination
none.

## Empty and loading
n/a (has data).

## What opens on this page
### Date button → popover calendar
Popover under the button (rounded white): header row with ‹ "Dec" ▾ › and ‹ "2026" ▾ ›, weekday row S M T W T F S, day grid (future days greyed and not clickable, selected day in a light grey disc), footer "Cancel" (text) and "Apply" (blue text). Screenshot dashboard-retail--datepicker.jpg.
### Location select → menu
Menu list under the field, first row "All Locations" highlighted light blue, then four city names. Screenshot dashboard-retail--location-select.jpg.

## Odd things
- "<n> sales today" grammar is not pluralised ("1 sales today").
- The sparkline is decorative and the same shape regardless of data.
- Select option "All Locations" (capital L) differs from the field value "All locations".

## Deviations

- Target look, at the product owner's ask (16 Dec 2026): the Dashboard is drawn as phase one of the live dashboard will be, not skin only. The tab row is gone: the dashboard is chosen from the left menu's Dashboard (Commerce, Marketing, Service, Retail, those the account subscribes to) or the switcher on the title, and the address keeps live's `?tab=`. The title, its line and any controls sit in a band in the card colour pinned at the top; the cards scroll under it.
- Title: "Retail"; the dashboard switch at the band's right (a segmented control of the account's dashboards, Commerce, Marketing, Service, Retail: all in view, one click each, in place of live's tab row; Commerce first, the default); the register line under it. The date button and Location sit in the band's filter row as pills; Location is a menu pill ("All locations") instead of a labelled select. The four cards sit four across on a wide window.
- Figures: from the demo business's in-store sales (five locations, 12 registers). The Location menu lists the demo business's store names. The date and Location controls change the cards and the line under "Retail", in the words UAT uses (read 30 Dec 2026): with one location chosen, "<n> connected registers at <location>.", the location's name on the sales card, "Assigned to this location" and "1 selected location"; on an earlier day, "Sales" and "<n> sales" without "today".
- Sparklines: left out. They are decorative live, and the design system has no sparkline part for MpKpiCard's slot.
- Card labels: written in sentence case ("Sales today") and painted uppercase by the design system's label style. The fourth card's caption is plain grey text, as live, without live's arrow. Counts of one are singular ("1 sale today").
- Date popover: Vuetify's date picker (month and year menus with arrows), with future days disabled, then Cancel and Apply.
- View transactions, Add register (added 28 Dec 2026, as UAT has it): MpOptionCards that go nowhere (live: not opened).
- Production on 30 Dec 2026 (account 1000) still shows the older Retail dashboard: Launch POS, POS Preview, Add staff, Upload inventory, Store checklist, Recent transactions and Register fleet, and no date or Location. RTL-408 takes most of it away, and UAT already has the new version, so this page follows UAT (the product owner's decision, 30 Dec 2026).
- Not done yet: UAT's date button now picks a range ("22 Dec – 30 Dec 2026"); here it picks one day.
