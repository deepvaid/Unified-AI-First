# eRFM Report

- **Live path:** `/accounts/2002172/erfm_report`
- **Reached from:** left menu › Analytics › eRFM Report
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: erfm-report.jpg, erfm-report--2.jpg (the Total row and the distribution chart), erfm-report--3.jpg (Group Change Over Time and Average Performance), erfm-report--groups.jpg, erfm-report--settings.jpg
- **Older record:** `docs/rebuild/erfm-report/AUDIT.md` (not compared in detail). The page loaded normally and read fine with the usual tools this time.
- **Generation:** other: a new-style card page in a plain content frame, with no eyebrow and no page-header component; the title is a span, not an h2

## Top of page
- No breadcrumb, no eyebrow.
- Title: "eRFM Report (Engagement, Recency, Frequency, and Monetary)" (28px, weight 600, left-aligned, about 40px in from the content edge)
- Actions, right side, in order: "GROUPS" — outlined pill with a list icon (DOM "GROUPS" caps as typed) → right drawer "Groups" · "SETTINGS" — outlined pill with a gear icon → right drawer "RFM Settings"
- Under the title, a row: "Compare RFM group as of" (16px, bold-ish) then date field "Base Date" (value as `YYYY-MM-DD`, calendar icon), "vs", date field "Comparison Date" (value `YYYY-MM-DD`, calendar icon). Defaults seen: base = 90 days before the comparison, comparison = yesterday.
- Under that, centred, info icon + "Use these specific dates to see the number of contacts in segment groups and compare changes."

## Notices
- A warning toast sits at the bottom right when the Settings drawer opens: warning icon, "eRFM Settings changes are not live v…" (text cut off behind the chat bubble; read it in the live app), with a ✕ below. 

## Tabs and filters
- Toggle "Revenue" (off) at the right of the first card's header.
- Select "Contacts" (outlined, chevron) at the right of the distribution card header.
- Toggle "Table Mode" (off) at the right of the Group Change Over Time card header.
- Tabs "BASE DATE" (selected, blue underline) and "COMPARISON DATE" in Average Performance (painted uppercase).

## Main content
All blocks sit in rounded white cards with a thin border, about 1200px wide.
1. **"RFM & Engagement Insights"** (16px bold, info icon). Left: a grid table. Column headers: blank corner, "Most Engaged", "Highly Engaged", "Engaged", "Lightly Engaged", "Not Engaged", "Total" (centred, bold, wrapped on two lines). Row headers: "Champions", "Loyal", "Recent", "Need Attention", "Inactive", "Total" (centred bold). Each body cell holds a count with a coloured triangle (green up, red down, none when zero) and under it the change in brackets, e.g. "(+100%)" or "(0.0%)"; the Total column and Total row cells have a grey fill. Count colour is green or red, not always matched to the triangle. Right, inside the same card: a panel "Create Segment" (info icon) with "Click a cell or select from the dropdowns below to create a segment.", select "Select RFM Attribute *", select "Select Engagement Attribute *", outlined button "RESET" and a disabled "CREATE" (DOM "reset" and "Create", painted uppercase). Clicking a table cell fills the selects.
2. **"Compare Distribution Of Contacts"** (info icon): select "Contacts"; a chart with rows "Champions", "Loyal", "Recent", "Need Attention", "Inactive" and ten empty vertical grid columns (drawn empty here, no bars).
3. **"Group Change Over Time"** (info icon): toggle "Table Mode"; empty text "No data available" centred.
4. **"Average Performance"** (info icon, no card border): tabs "BASE DATE" / "COMPARISON DATE", a table with headers "GROUP", "DAYS SINCE PURCHASE", "TOTAL ORDERS", "PLACED ORDER REVENUE", "ABANDONED CARTS", "SITE VISIT", "CLICK RATE" (each with a sort arrow), empty text "No records found".

## Row actions
Cell click selects an RFM/engagement pair for the Create Segment panel (not clicked). No kebab menus.

## Footer and pagination
none seen on Average Performance (no pager).

## Empty and loading
Empty texts: "No data available" (Group Change Over Time), "No records found" (Average Performance). The distribution chart is blank.

## What opens on this page
### GROUPS → right drawer
Title "Groups" (16px bold) with ✕. Text "Rename the groups here." Five rows, each a right-aligned label and a text field holding the same name: "Champions", "Loyal", "Recent", "Need Attention", "Inactive". Footer: "CANCEL" and "RESET" (outlined pills) and "SAVE" (disabled). Screenshot: erfm-report--groups.jpg.
### SETTINGS → right drawer "RFM Settings"
Title "RFM Settings" (28px, heavy) with ✕, sub-line "Configuration / setup the RFM module." Three collapsed accordion rows with chevrons: "Recency Definitions", "Frequency Definitions", "Monetary Definitions" (not expanded). Then an unchecked checkbox with the text "If you change the RFM definitions, the chart will be recalculated for the **current 90-day period** based on your updated definitions. Historical RFM data is stored with the definitions that was active at that time. Therefore, data saved under different criteria cannot be combined or viewed together in a single chart." Footer: "CANCEL" (outlined) and "APPLY" (disabled until the checkbox is ticked). Screenshot: erfm-report--settings.jpg.

## Odd things
- Page title is a 28px span with no eyebrow, unlike its Analytics siblings.
- Cell colours/triangles can disagree (a red count with a green change).
- The first card's Create Segment panel is cramped inside the card, sharing the card with the table.
- Drawer headings differ in size ("Groups" small, "RFM Settings" large).
- Grammar in the drawer text: "definitions that was active".

## Deviations
- Card heading info icons ("RFM & Engagement Insights", "Create Segment", the chart, Group Change Over Time, Average Performance): after the title → before it (MpSectionHeader's leading icon); they open nothing, as no tooltip was captured.
- Grid: live's filled triangles → Lucide `arrow-up` / `arrow-down`; cells are buttons (the selected pair is tinted); headers wear the design system's uppercase table style.
- Create Segment: CREATE (enabled once both selects are filled) goes nowhere; its destination (the next-gen segment builder) was not captured today.
- Revenue toggle, Table Mode toggle and the distribution select change only themselves: their effect was not captured, and live draws the chart and Group Change Over Time empty.
- Distribution chart: drawn empty with the design system's bar chart, which adds a 0–6 value axis under the rows and draws no vertical grid columns.
- Group Change Over Time and Average Performance empty texts use the design system's empty state (an icon over the sentence).
- Groups drawer: each group's name label sits above its field, not beside it; the validation messages are the ones the August record read from live.
- RFM Settings drawer: the three definition rows keep their chevrons but do not open (their contents were not captured); "RFM Settings" uses the drawer's standard title size.
- The warning toast that appears with the Settings drawer is left out: its text is cut off in the capture ("eRFM Settings changes are not live v…").
- Date fields: the outlined notched labels become static top labels; the date row is not sticky (`.mp-content-frame` clips sticky).
