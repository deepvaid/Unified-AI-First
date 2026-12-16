# Email Content › Drag-and-drop editor

- **Live path:** `/accounts/2002172/contents/drag_and_drop_beta/:id` (the row's name opens the content page `/accounts/2002172/contents/:id` first; its "EDIT" button opens the editor)
- **Reached from:** Email Content list › row name › content page › "EDIT"
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: email-content-editor.jpg (first screen), email-content-editor--content-page.jpg (the page before it), --rows-tab, --settings-tab, --settings-2, --row-properties, --html-properties, --footer-tab, --preview-tab, --advanced-tab, --custom-rows-tab, --content-palette (all `.jpg`)
- **Older record:** `docs/rebuild/email-content/AUDIT.md` (not compared in detail)
- **Generation:** new page shell around an embedded editor (the editor canvas and side panel are an iframe; its text is not in the page DOM)

## Top of page
- Breadcrumb: "My Email Contents" (link) › "Templates" (link) › `<content name>` followed by a link icon (plain text)
- Title: `<content name>` truncated with "…" and a pencil icon (rename)
- Actions, right: "BACK" (outlined, painted uppercase) · "SAVE" (outlined, disabled until a change) · "SAVE AND CLOSE" (filled near-black)

## Notices
none on load. A red toast "Connection not found." appeared top centre of the canvas after switching back to the Content tab (error tone, with ✕); noted, not caused by an edit.

## Tabs and filters
Five tabs under the title (painted uppercase, underline on the selected one): "CONTENT" (selected on open) · "FOOTER" · "PREVIEW" · "ADVANCED" · "CUSTOM ROW CATEGORIES".

## Main content
### CONTENT tab
- Dark bar (near-black) across the top of the editor: "Save as Template" (bold, white) · eye icon + "Show Structure".
- Canvas (left, about 870px): a device toggle at its top left (desktop selected blue, mobile), then the email drawn centred at 600px on a white page. Clicking a block shows a blue outline, a drag handle (circle with move arrows) on its right edge and a small trash and copy pair below.
- Side panel (right, about 375px) with three tabs, each icon + label, painted uppercase: "CONTENT" · "ROWS" · "SETTINGS".
  - CONTENT: 3-column grid of tiles (icon over label, bordered cards): TITLE, PARAGRAPH, LIST, IMAGE, BUTTON, DIVIDER, SPACER, SOCIAL, HTML, VIDEO, ICONS, MENU, TEXT (13 tiles, last row has one).
  - ROWS: a select at the top (value "Empty") then layout cards (grey placeholder bars: one full column, 1+2 columns, 2 columns, …) one per row.
  - SETTINGS ("DESIGN SETTINGS", collapsible): "Content area width" slider (600px) · "Content area alignment" segmented "LEFT" / "CENTER" (CENTER on) · "Background color" swatch + hex · "Content area background color" swatch ("transparent") · "Background image" toggle (off) · "Default font" select ("Arial") · "Link color" swatch + hex.
  - Selecting a row swaps the panel for "ROW PROPERTIES" (icons: save, trash, copy, close): BACKGROUNDS (Row background color, Content area background color, Row background image), BORDERS (Content area border "All sides" with stepper and colour, "More options"; Content area rounded corners "All corners" stepper), LAYOUT ("Vertical align" three icon buttons, "Stack on mobile" ON/OFF).
  - Selecting an HTML block shows "HTML PROPERTIES" (trash, copy, close): a code editor with line numbers, "EXPAND" link, note "HTML experts only: Using your own code may affect how the message is rendered. Make sure to use correct and responsive HTML.", then "BLOCK OPTIONS" with "Hide on" OFF / desktop / mobile.
### FOOTER tab
Left card "Footer Details" with a select (value "Default Footer"). Right card "Footer Preview" with button "EDIT FOOTER" (outlined) and a preview box. Helper under: "Footer content must have an address tag: {{campaign.address}} and an unsubscribe link tag using {{campaign.unsubscribe_link}} or {{campaign.unsubscribe_url}} or {{campaign.one_click_unsub_url}}."
### PREVIEW tab
Left card "Select User" with info icon: radios "Contact" (on) / "List", search field "Search by Email" with magnifier. Right card "Preview" with "RENDER PREVIEW" (filled near-black), empty until pressed.
### ADVANCED tab
Left card "Content Feeds": text "Choose a content feed if you want to use a reusable email template associated with a structured data file to provide specific content at send time." + link "Click here to read more about Content Feeds."; select "Content Feed" with eye icon; "Subject" and "Preheader" text fields with helpers "Use Liquid script to personalize the subject based on the content feed." / "...the Preheader...". Right card "Web Analytics Query Parameters": explanatory text + link, grey note listing utm_source: maropost, utm_medium: {{campaign.type}}, utm_campaign: {{campaign.name}}; "Default Parameters" with "EDIT FOR THIS CONTENT" button; "Custom Parameters" with "+ ADD PARAMETER" button. (Captured while loading; the right card is cut off.)
### CUSTOM ROW CATEGORIES tab
Left card "Custom Row Categories": field "Row Category Name *", button "CREATE" (disabled). Right: a table with select-all checkbox, "Name", "Created At", "Actions"; shows "Loading... Please wait" then footer "Rows per page: 10", range "–", prev/next arrows.

## Row actions
Canvas block: trash and copy icons, move handle. Not used.

## Footer and pagination
Only the Custom Row Categories table has one (above).

## Empty and loading
Footer and Advanced previews showed a spinner over grey while loading.

## What opens on this page
Nothing opened beyond the tabs and panel selections above. Selecting blocks was done by clicking the canvas only; nothing was typed, dragged or saved (SAVE stayed disabled).

## Odd things
- The page before the editor (content page, `email-content-editor--content-page.jpg`) has tabs "PREVIEW" / "STATISTICS", "Select User" and "Content Size & Score" cards (score chip "Excellent", size in KB), and buttons "EDIT" and "SEND CAMPAIGN".
- Breadcrumb says "Templates" for an email content, not "My Email Contents › Contents".
- The email body shows Liquid tags (`{% if ... %}`) as visible text, since this is a transactional template.

## Deviations

### Content page (`[contentId]/`)
- Breadcrumb: the link icon after the content name is left out (the page's breadcrumb takes no icon). The title shows in full (live: cut with "…").
- Statistics tab: not captured, so it keeps its look and does nothing (Preview stays on).
- Score chip "Excellent": `MpStatusChip` has no tone for it, so it is neutral (live: green). Size is a sample value; the green note's last words were below the capture, finished as "concise and efficient content."
- Send Campaign goes to `/campaigns/content/:id` (where the list's Create a Campaign goes live; Send Campaign itself was not followed). Render Preview does nothing (the preview is already drawn, as live).

### Editor (`drag_and_drop_beta/[contentId]/`)
- Breadcrumb's link icon left out; title in full. The pencil (rename), Save as Template and Show Structure were not used during capture: they keep their look and do nothing.
- Back and Save and Close return to the content page (live targets not captured). The "Save Changes?" prompt an older record saw on Back was not seen here, so there is none.
- The red "Connection not found." toast is left out (an error of the live environment, not of the page).
- Side panel tabs: label only (live: an icon beside each label; `MpFilterTabs` has none). Panel headings and tile labels in sentence case (live paints them uppercase; the iframe's text is not in the page).
- Tiles and row layouts are dragged live, so they do nothing. The Rows select offers only "Empty" and the layouts are eight approximations of live's grey bars.
- Settings: Content area width's slider sits beside its label (live: under it). Default font offers only Arial (other fonts not captured).
- Colour settings: the design system has no colour field, so each is a read-only text field with a swatch; no picker opens. Link color shows a sample value.
- Row properties: "Row background image" is drawn as a switch (its control is not legible in the capture); the border style select has no options (not captured); the rounded-corners thumbnail is left out (no design-system part). Save, trash, copy and More options do nothing; ✕ closes the panel.
- HTML properties: the code editor's line numbers are left out (no design-system code editor; a plain text area holds the code). Expand, trash and copy do nothing.
- Canvas: the email is a sample (one row of two HTML blocks, Liquid tags shortened). The move handle and the trash and copy under a selected block do nothing.
- Footer tab: live's preview was still loading; the replica shows the default footer. The select offers only "Default Footer"; Edit Footer does nothing.
- Advanced tab: live's right card was cut off while loading; the replica draws it whole. The Content Feed select has no options (not captured); the eye, Edit For This Content, Add Parameter and the two help links do nothing.
- Custom Row Categories: live showed "Loading... Please wait"; the replica shows the table's empty state "No data available". Create adds the category for this visit; an added row's Actions is a delete button (live's actions were not seen).

### Email Content list
- A Drag & Drop row's Edit Content opens this editor (`/contents/drag_and_drop_beta/:id`); other editor types are unchanged.
