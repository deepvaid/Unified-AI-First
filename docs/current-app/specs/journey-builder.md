# Journey Builder (canvas)

- **Live path:** `/accounts/2002172/journeys/:id/builder` (the brief expected `/journey-builder`; the live app uses `/builder`)
- **Reached from:** Journeys list › row kebab › "Edit Journey Builder" (the row's name link goes to the same path). The kebab holds: "Edit Journey Builder" · "Edit Journey Settings" · "Duplicate Journey" · "Delete Journey".
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: journey-builder.jpg, journey-builder--palette-actions.jpg, journey-builder--palette-end.jpg, journey-builder--search.jpg
- **Older record:** `docs/rebuild/journey-builder/AUDIT.md` (Vue Flow; its palette and action bar description differs, see Odd things)
- **Generation:** other: full-bleed canvas inside the app shell (left menu stays, no page header)
- The first journey in the list is an empty draft (0 items), so the canvas has no nodes; node styles were not captured. Nothing was dragged or opened.

## Top of page
No breadcrumb, eyebrow or header bar. The journey name is centred at the top of the canvas as a plain 20px-ish title: `<journey name>`.

## Notices
none.

## Tabs and filters
none.

## Main content
- Left palette: white card about 155px wide, pinned to the left edge of the canvas, scrolls inside itself (thin scrollbar). Top right of the card: the word "Drag" with a small red toggle. Groups with centred small grey headings, each a stack of full-width flat rectangular buttons with white centred text:
  - "Triggers" (sky blue): "New Subscription", "Campaign Opened", "Link Clicked", "Product Purchased", "Total Revenue", "Form Event", "Api Event", "Segment Event", "Contact Field Updated", "Table Field Updated", "Subscription Changed", "Tag Event", "Web Page Event", "Abandoned Cart"
  - "Actions" (green): "Send Email", "Send Sms", "HTTP Post", "Trigger Journey", "Send to Facebook", "End Journey", "Change Contact Field", "Change Table Field", "Change Subscription", "Change Tags", "Add to Do Not Mail"
  - "Filters" (indigo): "Yes/No", "Case", "% Split", "A/B Split"
  - "Delay" (pink): "Delay", "Delay Until?"
  - "End" (red): "End"
- Canvas: light grey with a fine square grid, empty here. Top right: a dark grey square button with a magnifier; it opens a search field (placeholder "Email, Phone Number or Contact ID", white input with a blue square button beside it).
- Action bar, fixed bottom right, dark grey buttons with icon + label, sentence case: "Save as Draft" · "Save" · "Clear" · a fourth button with an exit icon, partly hidden behind the chat bubble (label not readable; the older record calls it EXIT).

## Row actions
none (canvas).

## Footer and pagination
none.

## Empty and loading
Empty canvas, no placeholder text.

## What opens on this page
Only the canvas search field was opened (`journey-builder--search.jpg`). Nodes, drawers, Save, Clear and Exit were not used. Node drawers could not be captured because the journey has no nodes and adding one would edit it.

## Odd things
- Differences from the older record: no "Build your journey" heading, no "Drag & Drop" switch row, no collapsible panels (all groups are open stacked), no zoom controls seen, no uppercase on the bottom buttons (dark grey, not outlined or white).
- The page has no title bar or breadcrumb; the left menu stays.
- The editor body is not in the page DOM (an embedded frame), so labels came from screenshots.

## Deviations
- Start point: the live empty canvas shows none (spec: "no placeholder text"), so no start node is drawn.
- Group colours: live's indigo and pink are drawn with the design system's blue and violet tag pairs (Filters, Delay); sky, green and red as live.
- Palette buttons are tinted pills (tag pairs) rather than live's solid white-on-colour rectangles; palette 192px wide (live 157) so labels such as "Contact Field Updated" fit.
- Exit button label was unreadable live: drawn icon-only (log-out, aria-label "Exit"), linking back to Journeys.
- "Drag" toggle and the search button only toggle/open the field; nothing is dragged, searched, saved or cleared. The Journeys list's "Edit Journey Builder" link now goes to `/journeys/:id/builder`.
