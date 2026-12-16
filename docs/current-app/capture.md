# Capturing a live screen for `/current`

`/current` is a replica of the **current live Maropost app** (uat.maropost.com) drawn in the
Marobase design system: same menu, same pages, same controls, wording and order, new skin only.
A capture records what one live screen has, so a builder can redraw it without opening UAT.

Write what is **there**, not what should be there. If a page is odd, record the oddity.

## Where things go

| What | Where |
|---|---|
| The spec | `docs/current-app/specs/<slug>.md` (committed: structure and wording only) |
| Screenshots | `output/current-app/before/<slug>.<ext>` (git-ignored: they show UAT data) |
| More screenshots | `<slug>--2.<ext>` after scrolling · `<slug>--<state>.<ext>` for a dialog, drawer, menu or tab (`<slug>--new-dialog.jpg`, `<slug>--row-menu.jpg`) |

A screenshot taken with `save_to_disk: true` reports where it was saved; copy that file into
`output/current-app/before/` under the name above, keeping its extension.

## Rules (no exceptions)

- **Read only.** Open, look, close. Never press Save, Send, Delete, Remove, Archive, Import, Export,
  Upload, Submit, Publish, Activate, Pause, Duplicate, Test or anything that changes data. Never type
  into a field. A "New …" button that opens a form, dialog, wizard or menu may be opened; in a wizard
  record step 1 only and never press Next or Continue. Close dialogs with Cancel, the ✕ or Escape.
- **Never open** API Keys, JSON Web Token, SFTP Access or SFTP Import and Export.
- **No customer data in the spec.** Never copy a name, email, phone, address or order value from a
  row. Describe cells by type and format with placeholders: `email (link)`, `date "MMM DD, YYYY at
  hh:mm AM"`, `money "$ 0.00"`, `status chip (Shipped / Returned …)`. Counts in titles are fine
  ("Contacts (750)"). Notification and activity text: replace names and emails with `<name>`, `<email>`.
- **Session lost** (the page shows Maropost Identity / keycloak sign-in): stop and report it. Never
  enter credentials.
- One tab of your own (`tabs_create_mcp`), closed when you finish. Check every screenshot shows your
  page (title and URL) and retake it if not.

## Getting around UAT quickly

- Base: `https://uat.maropost.com`, account `2002172`. A full load shows "Preparing an optimised
  workspace" for 5–15 s; wait it out, then screenshot.
- After the first load, navigate inside the app without a reload:
  `document.querySelector('#app').__vue_app__.config.globalProperties.$router.push('<path>')`
  then wait 3–5 s. If the page does not change, use a normal navigation.
- The page itself is often in a second Vue app (`#mfe-outlet-marketing`). `get_page_text`, `find` and
  `read_page` work on both. If a read tool hangs (a page that never goes idle), use `javascript_tool`.
- **Casing:** for every button, tab, header and title, read `el.textContent` *and*
  `getComputedStyle(el).textTransform`. Record the DOM text, and note `(painted uppercase)` when CSS
  uppercases it.
- Window size: record `innerWidth × innerHeight` once in the spec header.

## The spec template

Copy this, fill every heading, write "none" where a page has nothing. Keep labels verbatim (quote them).

```markdown
# <Screen name>

- **Live path:** `/accounts/2002172/…` (with any `?tab=`)
- **Reached from:** left menu › Marketing › Campaigns › Email Campaigns  (or: row click on …)
- **Captured:** 2026-12-15 · window <w>×<h> · screenshots: <slug>.jpg, <slug>--2.jpg, …
- **Older record:** `docs/rebuild/<x>/AUDIT.md` (if one exists; say what changed since)
- **Generation:** old layout (text breadcrumb, uppercase buttons) | new layout (eyebrow, pill buttons) | other: …

## Top of page
In order, left to right, top to bottom:
- Breadcrumb / eyebrow: "My Contacts" (plain text | link to …)
- Title: "Contacts (750)" — the count is (part of the title | separate)
- Next to the title: (icon button "…", notice "…", chip "…")
- Actions, right side, in order: "IMPORT" — outlined, painted uppercase, icon <name> → opens <what> · "NEW CONTACT" — filled black → opens <what>

## Notices
Each banner or alert: tone/colour, exact text, its link or button text, where it sits, dismissible?

## Tabs and filters
Tabs (exact labels, which is selected, counts shown?), selects (label, options in order), search
(placeholder), filter buttons (what opens), date pickers, toggles. Where each sits.

## Main content
For a table: is it in a card? card title/meta ("921 RECORDS")? select-all checkbox column?
| # | Header (verbatim) | Painted | Cell type and format | Sortable? | Align |
For cards, widgets, forms or grids: describe each block in order with its exact labels.

## Row actions
What a row click does. The kebab / row-menu items in order (verbatim). Inline icons.

## Footer and pagination
Exact wording ("Rows per page:", "1-10 of 750"), options, buttons under the table.

## Empty and loading
The empty text if shown (or the account has data so it was not seen).

## What opens on this page
For each dialog, drawer, menu, popover or tab that a control opens:
### <Control> → <dialog | drawer | menu | page>
Title, fields (label, type, placeholder, required mark, default), sections, buttons (verbatim, style,
order), screenshot name.

## Odd things
Anything a faithful redraw must keep that looks unusual (a button under the table, a notice squeezed
into the title row, mixed casing, inconsistent buttons…).
```
