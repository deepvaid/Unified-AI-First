# Inboxes

- **Live path:** `/service/2002172/settings/inboxes`; Create inbox is a page at `/service/2002172/settings/inboxes/create`
- **Reached from:** Settings › Service › "Inboxes"
- **Captured:** 2026-12-16 · window 1728×831 · screenshots: settings-inboxes.jpg, settings-inboxes--columns-menu.jpg, settings-inboxes--create-step1.jpg, settings-inboxes--create-handling.jpg, settings-inboxes--create-workflow-rules.jpg, settings-inboxes--create-crm-menu.jpg, settings-inboxes--create-sla-menu.jpg
- **Older record:** none
- **Generation:** new layout, Service module version (newer than the other Service settings pages: has a description line, a column picker and search in the card, and a "+" button)

## Top of page
- Breadcrumb: "Settings" (link) · "Inboxes" (current), painted uppercase.
- Title: "Inboxes".
- Under the title, muted paragraph: "Each inbox collects tickets from its support email addresses and has its own assignment, SLA, acknowledgement and signature."
- Actions, right side: "+ Create inbox" — filled blue pill, DOM case "Create inbox", plus icon at left → goes to the Create inbox page.

## Notices
none.

## Tabs and filters
Inside the card's top row: meta "0 RECORDS" (painted uppercase) at the left; at the right an icon button (columns/table icon, round outlined) and a search field (pill, search icon, placeholder "Search inboxes or addresses").

## Main content
One rounded white card: top row as above, then the table. No checkbox column.
| # | Header | Painted | Cell type and format | Sortable? | Align |
| 1 | Inbox | uppercase | inbox name (text) | not seen | left |
| 2 | Support emails | uppercase | `<email>` addresses (cell not seen) | not seen | left |
| 3 | Status | uppercase | status (chip, not seen) | not seen | left |
| 4 | Workflows | uppercase | count/number (not seen) | not seen | left |
| 5 | Open tickets | uppercase | number (not seen) | not seen | left |
| 6 | (unlabelled) | uppercase | row actions (not seen) | no | right |

## Row actions
Not seen (the account has no inboxes).

## Footer and pagination
"Rows per page:" select (10) · "0-0 of 0" · previous / next chevrons (disabled).

## Empty and loading
Empty row text: "No records found" (centred in the table; no illustration).

## What opens on this page
### Columns icon button → menu
Small popover headed "Columns" (muted), four checkbox rows, all checked: "Support emails", "Status", "Workflows", "Open tickets". ("Inbox" is not togglable.)

### "+ Create inbox" → page "Create inbox" (two-step wizard; step 1 recorded, Next not pressed)
- Breadcrumb: "Settings" › "Inboxes" › "Create inbox" (painted uppercase). Title "Create inbox"; subtitle "Step 1 of 2 — Basics".
- Stepper: "1 Basics" (active, filled blue circle) — line — "2 Support email" (disabled, grey).
- White card (about 760 wide, left-aligned; right side of the page empty). Card heading "Basics"; helper: "Name it after what customers write about, so agents can tell at a glance where a ticket came from." Hairline.
  - "Inbox Name" — text input (floating label, no star)
  - "Description" — a heading, then a textarea (placeholder "Description"; about 3 rows). The only field with both a heading and a placeholder.
  - "Select CRM" — select (placeholder "Select CRM", chevron). Options on this account: "Default" and the account's sales channels (`<sales channel name>`).
  - Hairline, then a collapsible section row "Ticket handling" (ticket icon at left, subtitle "How tickets in this inbox are assigned, answered, and automated", chevron at right; collapsed by default). Expanded it holds two tabs, "Inbox settings" (selected, blue underline) and "Ticket workflow rules":
    - Inbox settings:
      - "Assignment strategy" — radio group: "Manual" (selected by default), "Round Robin" (with an info icon).
      - "Acknowledgement Settings" — heading with a toggle switch (off); muted text: "You can enable this after support email verification."
      - "SLA Settings" — muted text: "Agent will be notified roughly 1 hour before breach time." A row: text input "SLA Breach Time", select "SLA Timeframe" (options "Days", "Hours", "Minutes"; has a clear ⊗ once opened), and the text "from ticket creation".
      - "Signature" — muted text: "The signature supports text formatting, HTML and images." Rich text editor, toolbar: Bold, Italic, Link, Block quote, Undo, Redo, Bulleted list, Numbered list, "Paragraph" style select, alignment select, image upload icon; editing area about 100 high; a footer strip "Insert Tag" with a menu button "Agent Name ⌄".
    - Ticket workflow rules: a bordered empty block with a branch icon, bold "Ticket workflow rules", and "Save this inbox first. Rules are stored on the inbox, so they can be added from the edit screen after the inbox exists."
  - Below the card: "Cancel" (text button, left) and "Next →" (outlined pill with arrow, disabled until a name is typed), aligned to the card's edges.
- Step 2 (Support email) not opened.

## Odd things
- This page has a description line, in-card search and a column picker that the other Service settings pages (Reply templates, Ticket Types, Tags) do not have; its button has a plus icon and mixed case where theirs are painted uppercase.
- The Description field has both a heading above and a placeholder inside.
- The "Select CRM" label holds sales channels, not a CRM.
- Ticket workflow rules cannot be added while creating.

## Deviations
- "0 records" sits in the card's top row beside the columns button, as live (CurTable only shows its meta under a title).
- Create inbox card is as wide as the large dialog token (live about 760).
- Ticket handling uses `MpListRow` as the disclosure; the rich-text signature editor is `MpRichTextArea` (no alignment select or image-upload icon; its Insert tag menu is a toolbar button holding Agent Name).
- Select CRM options are sample sales channel names. Step 2 (Support email) was not captured: Next does nothing. Round Robin's info icon has no tooltip.
- Columns menu and search work on the empty table only; the table has no rows.
- The card's search field renders narrower than live's (placeholder cut off): the card header's action area shrink-wraps it and the kit is not mine to change.
