# New Ticket

- **Live path:** `/service/2002172/tickets/create-new`
- **Reached from:** Tickets › "+ New" (menu: "New ticket", "New contact") › "New ticket"
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled) · screenshots: ticket-create--new-menu.jpg, ticket-create.jpg, ticket-create--2.jpg, ticket-create--channel-menu.jpg, ticket-create--cancel-dialog.jpg
- **Older record:** none
- **Generation:** new layout (eyebrow, pill buttons)

## Top of page
- Eyebrow: "ALL TICKETS · NEW TICKET" (painted uppercase)
- Title: "New Ticket"
- Actions, right, under the title: "+ Add New Contact" (filled pill; not opened)

## Notices
none

## Tabs and filters
none

## Main content
Form in two columns, full width, no card (all outlined fields with labels inside the box):
1. "Inbox *" (select) | "Contacts *" (select)
2. "Type" (select) | "Channel *" (select, default "Inbound Call"; options "Inbound Call", "Walk In")
3. "Status *" (select, default "New") | "Priority *" (select, default "Low"; options "Low", "Medium", "High")
4. "Agent" (select) | "Tags" (select)
5. "Order" (select, full width)
6. "Subject *" (text, full width)
7. "Description *" — heading above a rich text editor with toolbar: bold, italic, link, quote, undo, redo, bulleted list, numbered list, "Paragraph" select, increase indent, decrease indent.
8. Outlined pill "+ Attach File".
9. Divider, then "Cancel" (outlined pill) and "Create" (filled pill), left aligned.
Status option list was not read (Escape opened the cancel prompt, below).

## Row actions
none

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### Tickets › New → menu
Two items with icons: "New ticket", "New contact". Screenshot: ticket-create--new-menu.jpg.
### Escape or Cancel → dialog "Cancel Ticket"
Text "Are you sure you want to cancel the ticket ?" (space before the question mark). Footer "Cancel" (text) and "Yes" (red filled pill); close x at the top. "Cancel" here keeps the form. Screenshot: ticket-create--cancel-dialog.jpg.

## Odd things
- Labels carry " *" for required fields; "Description *" is a heading outside the box.
- Escape closes selects only sometimes; one press opened the Cancel Ticket prompt.
- Page title is "New Ticket" (title case) while the Tickets page menu says "New ticket".

## Deviations
- Selects show their labels above the box (design system's static top label), not inside it.
- Description uses `MpRichTextArea`: its toolbar has Bold, Italic, Underline, lists, Link and Quote; live's undo/redo, Paragraph select and indent buttons are not available.
- Cancel dialog is `MpConfirmDialog` (adds its warning icon); Escape does not open it.
- The Tickets New menu is shot on the Tickets page (`tickets--new-menu`), not here. Add New Contact and Attach File open nothing. Inbox, Contacts, Agent, Tags and Order have no sample options.
