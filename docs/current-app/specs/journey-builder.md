# Journey Builder (canvas)

- **Live path:** `/accounts/2002172/journeys/:id/builder` (the brief expected `/journey-builder`; the live app uses `/builder`)
- **Reached from:** Journeys list › row kebab › "Edit Journey Builder" (the row's name link goes to the same path). The kebab holds: "Edit Journey Builder" · "Edit Journey Settings" · "Duplicate Journey" · "Delete Journey".
- **Captured:** 2026-12-16 · window 1728×887 (round 2: the empty draft) and 1318×879 (round 6: a journey with steps) · screenshots: journey-builder.jpg, journey-builder--palette-actions.jpg, journey-builder--palette-end.jpg, journey-builder--search.jpg (the empty draft); journey-builder-steps.jpg, journey-builder-steps--selected.jpg, journey-builder-steps--trigger.jpg, journey-builder-steps--send-email.jpg, journey-builder-steps--send-email-2.jpg, journey-builder-steps--end.jpg, journey-builder-steps--action-bar.png (a journey with steps; shot as slug `journey-builder-steps`)
- **Older record:** `docs/rebuild/journey-builder/AUDIT.md` (September, account 116000, a newer Vue Flow builder with a different palette and a side drawer; used here only for the settings of steps that could not be opened live, see "Steps not seen live")
- **Generation:** other: full-bleed canvas inside the app shell (left menu stays, no page header)
- Round 6 opened journey 3 ("Abandoned cart campaign created for the shop: …", 3 items). Nothing was dragged, added, connected, saved or cleared. The editor body is an embedded frame from another site, so everything below was read from screenshots.

## Top of page
No breadcrumb, eyebrow or header bar. The journey name is centred at the top of the canvas as a plain 20px-ish title: `<journey name>`.

## Notices
none on the canvas (the Send Email settings carry the DNS notice, below).

## Tabs and filters
none.

## Main content
- Left palette: white card about 155px wide, pinned to the left edge of the canvas, scrolls inside itself (thin scrollbar). Top right of the card: the word "Drag" with a small red toggle. Groups with centred small grey headings, each a stack of full-width flat rectangular buttons with white centred text:
  - "Triggers" (sky blue): "New Subscription", "Campaign Opened", "Link Clicked", "Product Purchased", "Total Revenue", "Form Event", "Api Event", "Segment Event", "Contact Field Updated", "Table Field Updated", "Subscription Changed", "Tag Event", "Web Page Event", "Abandoned Cart"
  - "Actions" (green): "Send Email", "Send Sms", "HTTP Post", "Trigger Journey", "Send to Facebook", "End Journey", "Change Contact Field", "Change Table Field", "Change Subscription", "Change Tags", "Add to Do Not Mail"
  - "Filters" (indigo): "Yes/No", "Case", "% Split", "A/B Split"
  - "Delay" (pink): "Delay", "Delay Until?"
  - "End" (red): "End"
- Canvas: light grey with a fine square grid. Top right: a dark grey square button with a magnifier; it opens a search field (placeholder "Email, Phone Number or Contact ID", white input with a blue square button beside it).
- **Steps on the canvas** (journey 3, left to right on one row, about 240px apart): a 60px square tile filled with its group's colour, a white icon in the middle, the step's label centred under the tile (13px):
  1. "Abandoned Cart": sky tile, shopping cart with an ✕
  2. "Email 1": green tile, envelope
  3. "End": red tile, power symbol inside a cog
- Connections: a thin black line with a filled arrowhead from the right edge of one tile to the left edge of the next; the line ends at a small grey circle on the target tile's left edge (its in-point).
- **Selected step** (single click): two tiny round dark icons appear on the tile's top corners: copy (top left) and ✕ remove (top right). Nothing else changes.
- Action bar, fixed bottom right, dark grey buttons with icon + label, sentence case: "Save as Draft" (floppy disk) · "Save" (floppy disk) · "Clear" (eraser) · "Exit" (exit arrow). The floating chat bubble sits over the right end of Exit until it is closed.

## Row actions
none (canvas).

## Footer and pagination
none.

## Empty and loading
An empty journey (journey "Test1", 0 items) shows the empty canvas, no placeholder text. While loading, the canvas is a grey sheet with a spinner.

## What opens on this page
**Double-clicking a step** opens its settings in a centred modal over a dark scrim (the whole canvas dims). The modal: a grey frame, a dark grey title bar with the step's name in white, the body, then a light grey footer strip with a large ✕ at its right that closes the modal. Buttons are small dark grey rectangles, white text.

1. **Abandoned Cart** (trigger; `journey-builder-steps--trigger.jpg`), about 520px wide:
   - Title bar: "Abandoned Cart", and at the far right of the bar a "0" (the contacts that entered through this trigger).
   - "The Abandoned Cart trigger is initiated when a customer leaves items in their cart but does not purchase them. The dropdown lets you choose which web store will trigger this Journey."
   - "Important: This trigger only works if you have connected your Marketing Cloud account with your website that sends Abandoned Cart triggers to Maropost."
   - "Learn more about " + underlined link "Abandoned Cart Triggers"
   - A select (about 200px wide) holding the web store's name.
   - Buttons: "Save" · "Detach" · "Remove"
2. **Send Email** (action; `journey-builder-steps--send-email.jpg`, `--send-email-2.jpg`), about 440px wide, taller than the window's middle, its body scrolls:
   - Title bar: "Send Email"
   - "The Send Email action enables you to send an email campaign."
   - A pink notice with red bold text: "You will not be able to send emails until DNS setup is verified. " + bold "Verify DNS"
   - Label-left rows (label in a 80px column, a ~165px input): "Name" (the step's campaign name), "Subject", "Preheader" (empty), "From name", "From email", "Reply to" (an address in each), "Brand" (a tiny empty select), "Content" (a wider select holding the content's name, an eye icon after it), "Preview link" (a checkbox, off), "Address" (a 4-line textarea holding "-"), "Language" (a select: "English")
   - A rule, then the bold heading "Send Test Email" and "Select contacts to send test email. You can send test email to a maximum 10 emails and a total of 20 contacts in the list(s) added."
   - "Email": an input, placeholder "Comma Seperated Emails" (live's spelling)
   - "Lists": an input, placeholder "Search list"
   - A bordered box listing the account's lists, each a checkbox and the list's name in 11px
   - Below the scrolling body, a button row: "Save" (greyed, disabled until something changes) · "Detach" · "Remove" · "Send Test", and "Report" at the far right.
3. **End** (`journey-builder-steps--end.jpg`), about 390px wide, **no title bar**:
   - Centred: "This ends the Journey. Your customers will exit the Journey now. Having multiple end points helps you know which branch each contact finished the Journey."
   - One button, centred: "Remove"

**Exit** opens the browser's own confirm box (from the embedded frame); its text could not be read. Save as Draft, Save, Clear, the modal buttons and dragging were not used.

## Steps not seen live
The account's journeys hold only Abandoned Cart, Send Email and End steps, and adding a step would edit a journey, so the other steps' settings were not opened. The September record (`docs/rebuild/journey-builder/AUDIT.md` §6) lists the settings of the newer builder for these; where its intro is cut off ("…"), only its fields are known:

| Step | Intro (only where the record has it whole) | Fields |
|---|---|---|
| New Subscription | — | Select List * |
| Product Purchased | — | tabs Product / Product categories; Select Products *; checkbox "Trigger for all products" |
| Api Event | — | "Use any of the following POST requests to trigger journey" and the sample request addresses |
| Segment Event | — | Segments * · Days * ("Everyday") · Hours * ("00") |
| Total Revenue | — | Total Revenue (0) |
| Form Event | — | Select SignUp * |
| Subscription Changed | — | Select List * |
| Contact Field Updated | — | Contact Fields * |
| Send Sms | — | tabs Message / Compliance; Name * · From Number * · SMS / MMS · Message * · "Enable click tracking" |
| Add to Do Not Mail | — | tabs General Do Not Mail List / Brand Do Not Mail List; checkbox "Add Contacts to General Do Not Mail List" |
| Change Contact Field | — | Contact Tags · a value |
| Change Table Field | — | Table Field · New Field Value |
| Yes/No | — | Segment * |
| % Split | — | Split Percentage (50) |
| Delay | "This delay can be set for any amount of time." | Months · Days · Hours · Minutes |

No record exists for "Campaign Opened", "Link Clicked", "Table Field Updated", "Tag Event", "Web Page Event", "HTTP Post", "Trigger Journey", "Send to Facebook", "End Journey", "Change Subscription", "Change Tags", "Case", "A/B Split" or "Delay Until?".

## Odd things
- Differences from the older record: no "Build your journey" heading, no "Drag & Drop" switch row, no collapsible panels (all groups are open stacked), no zoom controls or mini map, no node cards with bodies (only tiles), settings in a centred modal (not a side drawer), the bottom buttons are dark grey sentence case and "Clear" (not "DELETE ALL").
- "Comma Seperated Emails" is live's spelling.
- The End settings modal has no title bar; the others do.
- The page has no title bar or breadcrumb; the left menu stays.

## Deviations
- Start point: the live empty canvas shows none (spec: "no placeholder text"), so no start node is drawn.
- Group colours: live's indigo and pink are drawn with the design system's blue and violet tag pairs (Filters, Delay); sky, green and red as live. Palette buttons and step tiles are tinted (tag container + its foreground) rather than live's solid white-on-colour.
- Palette 192px wide (live 157) so labels such as "Contact Field Updated" fit.
- Step settings modal → `MpDialog`: the ✕ moves from live's footer strip to the dialog's header; the trigger's "0" sits at the header's right; the End settings get the title "End" (MpDialog needs a title). Label-left rows → static top labels.
- "Learn more about Abandoned Cart Triggers" is a link that goes nowhere (live opens the help site, outside `/current`).
- Steps added from the palette open their settings from the September record above; steps with no record open a modal saying their settings were not captured, with live's Save · Detach · Remove.
- Exit: live's browser confirm box (text unreadable) → `MpConfirmDialog` with the September record's wording ("Exit journey" / "Changes which are not saved will be lost. Do you wish to continue?" / Ok · Cancel).
- 18 Dec simulation: step Save, Detach, Remove, copy, drag, connect and Clear change a working graph. Canvas Save checks only that each tile sits on a path from a trigger to End. Save as Draft accepts incomplete graphs, turns the local switch off and keeps the journey under Draft. Both commit a copy for this account until reload. Exit → Ok discards subsequent edits. Clear borrows September's Delete All confirmation; validation and inline save feedback are local approximations. No delivery or activation. Send Test and Report are disabled; search opens the field only.
- Step glyphs: live's were seen only on Abandoned Cart (a cart with an ✕), Send Email (an envelope) and End (a power symbol in a cog); drawn with the nearest Lucide icons (`shopping-cart`, `mail`, `power`). Every other step's glyph is a Lucide icon chosen for its name.
- Step positions: the populated seeds start at the captured positions (96, 396 and 546 px from the canvas's left, 208 down). A saved copy keeps its positions. Unknown IDs return to the list. The canvas scrolls under a fixed title and above the actions; narrow screens scroll the palette horizontally.
- Selected marks: copy and ✕ are 24px round dark icon buttons (live's are smaller), the smallest target size WCAG allows.
- Out-point: not visible in the live captures; drawn as a small circle on the tile's right edge while the pointer is over the step, and dragged onto another step to connect them. End steps have none. A connection being drawn follows the pointer as the same line.
- Connections: an SVG line that runs straight along a row and curves when the steps are on different rows; the in-point circle is drawn only where a connection arrives (live shows none on the unconnected trigger).
- Copy: the copy goes to the step's right, or lower down where that place is taken (where live puts it was not seen).
- Drag's live effect was not captured. Local alternatives to dragging: with Drag on, select a step then click the grid to position it. Activate a palette button to add, arrows to move, activate the out-point then Space on a tile to connect, Enter for settings.
- Settings buttons sit in the dialog's footer, left-aligned (live: Abandoned Cart's at the end of the body, Send Email's in a row under the scrolling body); Send Email's Report sits at the footer's right, as live.
- Send Email settings: 640 wide (live 440) so Save · Detach · Remove · Send Test and Report share one row. "Send Test Email" and its line are an `MpFormSection` heading; the bordered list box is a card of checkboxes (the account's one list), and "Search list" filters it. What is typed in Send Test Email is not a setting, so it does not enable Save.
- Steps not seen live: their second tabs (Product categories, Compliance, Brand Do Not Mail List) say the settings were not captured. Select options: the account's lists and segments (the Lists and Segments pages' sample rows), the demo catalogue's products, the four default contact fields; sign-up forms and table fields have none. Api Event's sample requests are on a fictional host. Change Contact Field's value box has no visible label (the record names none). Every one of these modals ends with Save · Detach · Remove (the September record shows Api Event without Save).
