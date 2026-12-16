# Reply templates

- **Live path:** `/service/2002172/settings/reply-templates`
- **Reached from:** Settings › Service › "Reply Templates"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-reply-templates.jpg, settings-reply-templates--2.jpg, settings-reply-templates--row-menu.jpg, settings-reply-templates--new-drawer.jpg, settings-reply-templates--ticket-tags.jpg, settings-reply-templates--contact-tags.jpg
- **Older record:** none
- **Generation:** new layout, but the Service module's version: the content is inset further from the left edge than the Commerce settings pages, the title is sentence case and the main button is painted uppercase.

## Top of page
- Breadcrumb: "Settings" (link) · "Reply Template" (current; singular in the breadcrumb), painted uppercase.
- Title: "Reply templates" (sentence case, bold, large).
- Actions, right side: "NEW REPLY TEMPLATE" — DOM text "New Reply Template", filled blue pill, painted uppercase, no icon → opens a right-hand drawer.

## Notices
none.

## Tabs and filters
none. No search, no filters, no card title or record count.

## Main content
A single rounded white card holding only the table (no card title).
| # | Header | Painted | Cell type and format | Sortable? | Align |
| 1 | Name | uppercase | plain text (template name, e.g. "Ticket Acknowledgement", "Agent Assigned", "Cc Ticket Created"; these twelve are the account's default set) | no | left |
| 2 | Actions | uppercase | kebab (⋮) icon button | no | right |
No checkbox column. Rows about 55 high with hairlines between; row hover turns light grey.

## Row actions
Row click does nothing visible. Kebab opens a small menu, bottom-right aligned, items in order: "Edit", "Delete". Neither pressed.

## Footer and pagination
"Rows per page:" select (10) · "1-10 of 12" · previous / next chevrons. Sits inside the card under the last row.

## Empty and loading
Account has data; empty not seen.

## What opens on this page
### "NEW REPLY TEMPLATE" → right drawer (about 480 wide, dimmed page behind)
- Title "New Reply Template" with a ✕ close at the right; no subtitle. A hairline under the header.
- Intro line: "Provide the following details to create a new reply template."
- "Template Name" — text input (floating label inside, no star).
- "Response Message *" — a label with star above a rich text editor: toolbar of Bold, Italic, Link, Block quote, Undo, Redo, Bulleted list, Numbered list, a "Paragraph" style select, Increase indent, Decrease indent; editing area about 110 high; a small "Powered by" badge at the editor's lower right.
- Under the editor, a strip "Insert Tag" (muted label) with two menu buttons:
  - "Ticket ⌄" → "Ticket number", "Subject", "Status", "Ticket Url Link", "Priority", "Agent name", "Agent email" (opens upward).
  - "Contact ⌄" → "First name", "Last name", "Full name", "Contact Phone number", "Contact Email" (opens downward).
- Section heading "Attachments" with an outlined pill button "Attach File" (opens a file picker; not pressed).
- Footer: "Cancel" (outlined pill) and "Save" (filled blue pill, disabled until valid). Right-aligned.
### Row kebab → menu
"Edit", "Delete" (see Row actions).

## Odd things
- Breadcrumb says "Reply Template" (singular) while the title says "Reply templates".
- Button is painted uppercase here, unlike the Commerce settings pages where buttons are mixed case.
- The Ticket tag menu opens upward and the Contact one downward.
- A table with no title or count, unlike the Commerce settings cards.

## Deviations
- Insert Tag: live has two menu buttons (Ticket, Contact) in a strip under the editor; the design system's `MpRichTextArea` has one Insert tag menu in its toolbar with both groups under subheaders. The Powered-by badge is left out.
- Editor toolbar is the design system's (adds Underline, has no Undo/Redo or indent buttons, no Paragraph select).
- Last two template names (page 2) were not captured; sample names.
