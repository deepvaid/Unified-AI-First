# Draft Orders

- **Live path:** `/commerce/2002172/orders/draft` (becomes `?page=1`)
- **Reached from:** left menu › Commerce › Draft Orders (also reachable from Sales Orders › "New Draft Order" → `/orders/draft/new`)
- **Captured:** 2026-12-15 · window 1728×887 (screenshots 1528×784) · screenshots: draft-orders.jpg, draft-orders--row-menu.jpg. For the "New Draft Order" page see sales-orders--new-draft-order-page.jpg and `sales-orders.md`.
- **Older record:** `docs/uat-parity/commerce-flow-specs.md`
- **Generation:** new layout (eyebrow, pill button)

## Top of page
- Eyebrow: "DRAFT ORDERS" (plain text, painted uppercase)
- Title: "Draft Orders" (no count)
- Actions, right: "New Draft Order" — filled blue pill, no icon → navigates to `/commerce/2002172/orders/draft/new`

## Notices
none

## Tabs and filters
none (no tabs, no search, no filter button)

## Main content
One rounded white card. Card title "All Draft Orders", meta "19 RECORDS" (painted uppercase). While loading the table shows a thin blue progress line under the header and the text "Loading items…", with "0 RECORDS".

| # | Header (verbatim DOM) | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | Draft | uppercase | draft number, blue link "#94" | no | start |
| 2 | Contact | uppercase | email, blue link | no | start |
| 3 | Sales Channel | uppercase | plain text ("POS") | no | start |
| 4 | Total | uppercase | money "$ 0.00" with thousands comma ("$ 2,319.20") | no | end |
| 5 | Date Added | uppercase | date "MMM DD, YYYY at hh:mm AM"; down arrow = sorted descending | yes | start |
| 6 | Actions | uppercase | vertical-dots (kebab) icon button | no | end |

Rows ~54px, one line each, hairline separators, hover = grey fill. No checkbox column.

## Row actions
Draft number and contact are links. Kebab menu (small popover to the left-below of the icon), items in order: "Edit" (pencil icon), "Delete" (trash icon; same colour as Edit, not red). Menu was opened and closed with Escape; neither pressed.

## Footer and pagination
"Rows per page:" select "10" with chevron, "1-10 of 19", "‹" "›" buttons.

## Empty and loading
Loading: "Loading items…" row. Empty text not seen (the account has 19 drafts).

## What opens on this page
- New Draft Order → page (documented in `sales-orders.md`).
- Row kebab → menu described above.

## Odd things
- Page load takes ~10–15 s before the rows replace "Loading items…"; the first screenshot shows the header and a blue line under the column headers.
- No search or filters despite the "All Draft Orders" card title.
- "Delete" is not styled as destructive.

## Deviations
- New Draft Order page and the draft editor (Edit, #number link) are not built; they link through cur().
