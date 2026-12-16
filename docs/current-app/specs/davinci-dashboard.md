# DaVinci AI › Dashboard

- **Live path:** `/commerce/2002172/davinci/dashboard`
- **Reached from:** left menu › DaVinci AI › Dashboard
- **Captured:** 2026-12-16 · window 1728×831 (screenshot scaled to 1568×754) · screenshots: davinci-dashboard.jpg
- **Older record:** none
- **Generation:** other: no eyebrow, large title only, uppercase button (DOM uppercase)

## Top of page
- No eyebrow, no breadcrumb.
- Title: "Saved Analytics" (large bold h1, set apart from the usual page title style)
- Actions, right: "NEW ANALYSIS" — filled blue pill with plus icon (DOM text "NEW ANALYSIS", uppercase in the DOM, not CSS) → presumably opens Conversations; NOT pressed.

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
Account has one saved analysis, so the empty state was not seen.

## What opens on this page
none opened.

## Odd things
- Title and button casing differ from the rest of the app (no eyebrow, uppercase "NEW ANALYSIS").
- The chart is clipped by the card.
- Chart labels are customer names (not copied).

## Deviations

- Title "Saved Analytics" uses the standard page title (`CurPage`), not live's larger one-off style.
- Chart: the dashboard bar widget (`DashboardChartWidget`), which colours each bar and names it in a legend, hides the vertical value scale (values are in the tooltip) and draws no axis titles: "Total Spend ($)" is the series name (tooltip) and "Customer" is not drawn.
- Chart shows 6 customers, not live's ~18: past the widget's six palette colours its legend dots turn black (a widget limitation, left for the design system).
- The chart is shown whole, not clipped by the card's bottom edge.
- New Analysis was not pressed live, so it keeps its look and does nothing.
- Card grid: one card, half the content width from the md breakpoint (live ~540 wide); ID, date, names and figures are fictional.
