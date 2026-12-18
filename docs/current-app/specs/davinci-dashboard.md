# DaVinci AI › Dashboard

- **Live path:** `/commerce/2002172/davinci/dashboard`
- **Reached from:** left menu › DaVinci AI › Dashboard
- **Captured:** 2026-12-16 · window 1728×831 (screenshot scaled to 1568×754) · screenshots: davinci-dashboard.jpg
- **Additional evidence:** 2026-12-18 · [D2, read-only](../december-journeys-davinci.md) · `/commerce/2000290/davinci/dashboard` showed Saved Analytics, New Analysis, line, bar, doughnut, pie and "No chart data available". The single bar below is the earlier `2002172` capture.
- **Older record:** none
- **Generation:** other: no eyebrow, large title only, uppercase button (DOM uppercase)

## Top of page
- No eyebrow, no breadcrumb.
- Title: "Saved Analytics" (large bold h1, set apart from the usual page title style)
- Actions, right: "NEW ANALYSIS" — filled blue pill with plus icon (DOM text "NEW ANALYSIS", uppercase in the DOM, not CSS). Not pressed; destination unknown.

## Notices
none

## Tabs and filters
none

## Main content
A grid of saved-analysis cards (one here, ~540 wide, left-aligned, others would wrap). Each card: title "Analytics Query" (small bold) at left; at right an outlined chip with a bar-chart icon and the chart type "bar" (lowercase); a muted line "ID: <n> • Saved: MMM DD, YYYY"; a divider; label "Chart:"; below it a bordered box holding a rendered bar chart (y axis title "Total Spend ($)", x axis title "Customer", rotated category labels, blue bars). The chart is cropped at the card's bottom edge.

## Row actions
Clicking the card did nothing. No menu.

## Footer and pagination
none

## Empty and loading
No empty dashboard was seen. The unavailable chart on `2000290` is a card state, not an empty dashboard.

## What opens on this page
none opened.

## Odd things
- Title and button casing differ from the rest of the app (no eyebrow, uppercase "NEW ANALYSIS").
- The chart is clipped by the card.
- Chart labels are customer names (not copied).

## Local review (D2)

Open `/current/commerce/2000290/davinci/dashboard` independently from the menu. The five sample cards show monthly revenue, customer spend, orders by channel, sales by category and an unavailable chart. `2002172` retains its single bar. Neither page reads the conversation history; there is no simulation of saving, pinning or navigating from an analysis.

## Deviations

- Title "Saved Analytics" uses the standard page title (`CurPage`), not live's larger one-off style.
- Chart: the dashboard bar widget (`DashboardChartWidget`), which colours each bar and names it in a legend, hides the vertical value scale (values are in the tooltip) and draws no axis titles: "Total Spend ($)" is the series name (tooltip) and "Customer" is not drawn.
- Chart shows 6 customers, not live's ~18: past the widget's six palette colours its legend dots turn black (a widget limitation, left for the design system).
- The chart is shown whole, not clipped by the card's bottom edge.
- New Analysis was not pressed live, so the replica keeps the label but disables the button.
- Grid columns follow the available width. The `2000290` titles, order, dates, IDs and datasets are examples, not a transcription. The unavailable card has no inferred chart type.
- The line and bar use `DashboardChartWidget`, the ring `DashboardDonutWidget`. `DashboardPieWidget` normally draws a ring too; a theme override scoped to that card closes the hole. `MpEmptyState` carries the observed unavailable wording.
