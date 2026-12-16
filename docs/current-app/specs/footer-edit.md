# Footer Management › Edit Footer (footer editor)

- **Live path:** `/accounts/2002172/footers/:id/edit` (the name link goes elsewhere: `/accounts/2002172/footers/:id`, a details page)
- **Reached from:** Footer Management › name link (details page) › pencil beside the preview ("Edit" in the editor sense), or row kebab "Edit Footer". Opening `/footers/:id/edit` directly lands on the editor below. Not pressed: Save.
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: footer-edit.jpg (editor), footer-edit--rows.jpg, footer-edit--settings.jpg, footer-edit--detail.jpg (details page), footer-edit--inline.jpg (details page with its form open)
- **Older record:** none
- **Generation:** new layout title and pill buttons; the editor is the drag-and-drop email builder.

## Top of page (editor)
- Breadcrumb: "FOOTER MANAGEMENT · DEFAULT FOOTER" (painted uppercase; first part names the list)
- Title: "Default Footer" (the footer's name)
- Actions, right: "Back" (outlined pill) · "Save" (filled blue pill). Mixed case, not uppercase.
- Under the title, plain text with bold tags: "The footer content must have an address tag {{campaign.address}} and an unsubscribe link tag {{campaign.unsubscribe_link}} or {{campaign.unsubscribe_url}} or {{campaign.one_click_unsub_url}} to comply with anti-spam legislation."

## Notices
none beyond the sentence above.

## Tabs and filters
Dark navy bar across the builder: "PREVIEW" (selected look) and "SHOW STRUCTURE" with an eye icon (painted uppercase). A device toggle sits top left of the canvas: desktop (selected, blue) and phone.
Right panel tabs, icon + label: "CONTENT" · "ROWS" · "SETTINGS" (painted uppercase). A round blue "›" button on the panel's left edge collapses it.

## Main content
- Canvas (left, wide): the footer as it renders: a thin rule, "This email was sent to {{contact.email}} by {{campaign.from_email}}" (bold tags), "{{campaign.address}}", links "1-Click Unsubscribe" and "Report Spam".
- CONTENT tab: grid of 13 block tiles, 3 per row, icon over label (painted uppercase), in order: TITLE, PARAGRAPH, LIST, IMAGE, BUTTON, DIVIDER, SPACER, SOCIAL, HTML, VIDEO, ICONS, MENU, TEXT.
- ROWS tab: a select showing "Empty" above a stack of row-layout thumbnails (one full-width, 1+3 split, 1+2, 2 equal, 3 unequal...), scrolls.
- SETTINGS tab: heading "DESIGN SETTINGS" (collapsible). Rows: "Content area width" (slider, "750px"), "Content area alignment" (segmented "LEFT" / "CENTER", centre selected), "Background color" (swatch + "#ffffff"), "Content area background color" (swatch + "transparent"), "Background image" (toggle, off), "Default font" (select "Arial"), "Link color" (swatch + "#0068A5").

## Row actions
none on this page.

## Footer and pagination
none.

## Empty and loading
While opening, a spinner over a greyed page with the heading, tag sentence and dark bar already drawn (about 8 to 15 s).

## What opens on this page
### Details page (`/footers/:id`, reached by the list's name link)
Eyebrow "MY FOOTERS · DEFAULT FOOTER", title "Default Footer", top right device toggles (desktop selected, phone, tablet, open-in-new-window) and "Exit" (filled blue pill). Left card: footer name with a pencil icon, a green outlined chip "Drag and Drop", then labelled values: "1-Click Unsubscribe Page" Default, "Report Spam Page" Default, "Manage Subscriptions Page" Not Required, "Edit Profile Page" Not Required. Right card: laptop-frame preview of the footer, pencil icon top right.
The left card's pencil turns it into a form on the same URL: "Name *" field, selects "Select 1-Click Unsubscribe Page", "Select Report Spam Page", "Select Manage Subscription Page", "Select Edit Profile Page" each with an eye icon button (the last two dimmed when "Not Required"), buttons "Cancel" (outlined) and "Save" (filled). Not pressed.

## Odd things
- Three screens in one: name link = details page, its left pencil = inline form, right pencil / `/edit` = the builder.
- "Manage Subscriptions Page" (details) vs "Select Manage Subscription Page" (form): singular/plural differs.
- Builder buttons are mixed case ("Back", "Save") while its bar and tabs are uppercase.

## Deviations

### Details page (`footers/[footerId]/`)
- Preview: the laptop frame is left out (no design-system device frame); the footer sits in a plain bordered sheet that the device toggles narrow (tablet, phone).
- Device toggles: one segmented control (live: three separate round buttons). Open in a new window was not used during capture: it keeps its look and does nothing.
- Exit returns to Footer Management (its target was not captured). The preview's pencil opens the editor (`/footers/:id/edit`).
- "Drag and Drop" chip: `MpStatusChip` outlined, neutral (no tone for an editor type; live: green). Card title and values in the design system's type (live: larger).
- Inline form: the selects' lists were not opened, so the first two offer "Default" and the last two "Not Required" and "Default". The eye buttons do nothing (dimmed while "Not Required", as live). Save keeps the name and pages for this visit and closes the form; Cancel closes it unchanged.

### Editor (`footers/[footerId]/edit/`)
- Back returns to Footer Management (not captured); Save does nothing.
- Preview and Show Structure were not used during capture: they keep their look and do nothing. Preview is bold for its selected look.
- Canvas: the device toggle sits above the footer (live: over the canvas's top-left corner). The footer is the default footer, as on the details page.
- Side panel tabs: label only (live: an icon beside each label; `MpFilterTabs` has none). Tile labels and the Design settings heading in sentence case.
- The panel's round fold button is always shown (live showed it in two of the three captures); it folds the panel away and back.
- Tiles and row layouts are dragged live, so they do nothing. The Rows select offers only "Empty"; the layouts are the email editor's eight approximations of live's grey bars.
- Settings: Content area width's slider sits beside its label (live: under it). Default font offers only Arial. Colour settings are read-only fields with a swatch (no design-system colour field; no picker opens). The settings do not change the canvas.
- The opening spinner (8 to 15 s over a greyed page) is left out.

### Footer Management
- The name link opens the details page (`/footers/:id`); the kebab's Edit Footer still opens the editor.
