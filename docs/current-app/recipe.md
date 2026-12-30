# Rebuilding a live screen for `/current`

`/current` is the **current live Maropost app** (uat.maropost.com) drawn in the Marobase design
system, so leadership can see the new design system on the app as it is today. Same menu, same
pages, same controls, wording and order. **Skin only.** This file is the whole brief for building a
screen; read it, your spec, your screenshots and one exemplar, then build.

## The rule: skin only

- **Keep** every element, its region on the page, its order and its wording; every column, tab,
  menu item, field and button. A modal stays a modal, a drawer a drawer, a page a page. Odd things
  stay (Email Campaigns keeps "Change Content URL" under its table).
- **Never add** search, filter tabs, KPI cards, a select column, a bulk bar, sorting, columns,
  helper copy, confirmations, tooltips, or anything Da Vinci, that the live screen does not have.
  (The kit's back link and table head are the exception below.)
- **Never remove or reword** anything the live screen has, even when it looks wrong.
- **May change:** type, colour, radius, spacing, button shape and weight, icons (Lucide names), table
  styling, status text drawn as `MpStatusChip`, and casing where live's uppercase is only CSS.
- **No matching component** → a Transitional one (`MpBreadcrumb`, `MpAlertModal`, `MpTreeDropdown`,
  `MpGridTable`). If none fits, **stop and report it**; it goes in `gaps.md`. No hand-rolled part,
  no new token, no edit to a shared file.
- **Had to move or approximate something?** Add it to your spec under a `## Deviations` heading
  (one line each: "DNS notice: title row → own row").
- **The target look, where the product owner asked for it (16 Dec 2026).** The kit now draws three
  things the target app's way on every screen: the page head (the trail as the eyebrow, "Settings ·
  Tags", and a back link to the level above: `CurPage` `breadcrumb` or `backTo`), the table card's
  head (its title and record count: `CurTable` `title`) and folders (`kit/folders.ts` +
  `kit/CurFolders.vue`: the folder menu in the table head, Manage folders, Move to folder on a row,
  where live files the rows in folders). **Still nothing live lacks:** checked against UAT that day,
  so no search on a table unless live searches it (`CurTable` `searchable`), no column picker, no
  tabs, filters or bulk actions of the target's. Live moves a row into a folder by dragging it; the
  replica's Move to folder is the design system's way to the same move.
- **Service and ticketing** (`service/`) are the target app's own screens, mounted as they are
  (17 Dec 2026): each `page.vue` there only imports the target's view. Change them in the target
  (`src/views/Service/`, `src/views/Settings/pages/service/`), never here. No other folder may import
  a sandbox page.
- **Merchandising (Unified)** (`merchandise/stores/[storeId]/`) is the same: each page is the target
  app's own Merchandising screen under the first-wave menu (17 Dec 2026). Change it in
  `src/views/Merchandising/`; the store selection (`merchandise/stores/page.vue`) is still the replica's.
- **The plan screens** (`accounts/plans/`, `accounts/trial-ended/`, and `accounts/account-&-billing/` and
  `accounts/onboarding/` for an account someone signed up for) are the target's too (24 Dec 2026). Ask
  `useTrialAccount()` (`kit/trialAccount.ts`) whether such an account is on screen; it is null for
  `2002172`, which keeps its own pages. Links go through `kit/plgLinks.ts`.
- **Chatbots** (`accounts/chatbot/` and `davinci/chatbots/`) uses the target's list, creation
  drawer and builder on both accounts (18 Dec 2026). Change the shared screens in
  `src/views/Service/Chatbot*.vue`; `kit/chatbotLinks.ts` keeps navigation inside `/current`.
- **The Dashboard** (`accounts/dashboard/`) is drawn wholly in the target look, as phase one of the
  live dashboard will be (16 Dec 2026), and opens on Commerce. Its store picker lists the web stores
  of `kit/stores.ts` (the target app's demo stores), which Sales Channels lists too. Do not copy the
  rest of its look onto another screen.

- **Settings, a web store's pages, the theme builder and the campaign wizards** are in the target
  look too (17 Dec 2026). `routes.ts` gives a screen its frame by address (`meta.currentShell`):
  `shell/SettingsShell.vue` puts live's settings menu beside every settings page (an item is a line
  in `accounts/settings/data.ts`; `nav/settingsRail.ts` maps addresses to items),
  `shell/StoreShell.vue` a store's menu beside its pages, and the builder has the frame to itself.
  Write such a page as any other: `CurPage` sees the rail and drops the eyebrow and back link from a
  section's own page. A wizard is `MpWizardShell` + `MpWizardStepCard` with live's buttons in its foot
  (`accounts/campaigns/new/email/`); confirm a draft in its caption, since a toast covers the buttons.

- **Neto** (`neto/dashboard/`) is the Merchandising store selection with Neto's stores (30 Dec 2026): live's promo
  cards stay out (`specs/neto.md`).

- **The top bar has the new account menu** (28 Dec 2026), which live does not have yet: the "?" Help menu,
  and Settings in the user menu in place of the gear. You switch account in the user menu only. `specs/shell.md` › Deviations lists
  what moved and which rows have new names. The side menu is still live's.

## Your files

You own one folder and create files **only** there:

```
src/current/pages/<live path without the account id>/
  page.vue      the screen (required)
  data.ts       its sample rows, if any
  <Part>.vue    a dialog, drawer or block of this screen (ImportContactsDialog.vue)
  shots.json    what the screenshot script shoots (see below)
```

- Live `/accounts/2002172/lists` → `pages/accounts/lists/page.vue`. The account id follows `accounts`, `commerce`,
  `service` and `merchandise` (`/merchandise/2002172/stores` → `pages/merchandise/stores/page.vue`). Live `/commerce/2002172/orders/:id`
  → `pages/commerce/orders/[orderId]/page.vue`. Case matters (`pages/commerce/gift-cards/Purchasable/`).
- The file **is** the route: no router, menu or shared edit is needed. Never edit anything outside
  your folder: not the kit, the menu, a store, a design-system component, `CLAUDE.md`, notes.
- Do **not** run `vite build`, `vue-tsc -b` or `npm run build` (shared outputs; the integrator runs
  them). You may run `npx vue-tsc --noEmit -p tsconfig.app.json`, `npm run current:check`, and
  `npm run current:shots -- --base=<dev server> --only=<your slugs>` (the integrator gives you the
  dev server address), then Read your PNGs in `output/current-app/after/`.

## The kit (`src/current/kit/`)

| Part | Use |
|---|---|
| `CurPage` | Every screen's top. Props `title` (live title verbatim, count included: `` `Contacts (${rows.length})` ``), `subtitle?` (the line under the title, where live has one), `breadcrumb?` (the plain line above the title on older pages: a string, or `BreadcrumbItem[]` when its levels are links), `eyebrow?` (the small uppercase label on newer pages). Slots `#lead` (a control left of the title), `#above-title` (what live puts between the breadcrumb and the title, such as a step indicator), `#title-append`, `#actions`, `#tabs`, default (the page). It spaces its regions; add no margins. |
| `CurTable` | Every live table. Props `headers` (live headers verbatim, live order, `sortable: false` unless live sorts), `items`, `itemValue?` (`id`), `fixed: 'end'` on the last header to keep a row menu in view where the table scrolls sideways (Fulfillments), `title?` + `meta?` (a card header: "Sales Orders" / "921 records"), `emptyText?` (live's sentence: "No data available", "No records found"), `emptyDescription?` + `emptyIcon?` (`inbox`) where live's empty state has a second line or its own icon, `itemsPerPage?` (10). Slots `#actions` (controls at the card header's right: a folder menu, a search) and `#filters` (a row under the card header). `#item.<key>` / `#header.<key>` / `#expanded-row` templates and v-data-table props (`v-model:sort-by`, `@click:row`, `hide-default-footer`, `show-expand`) pass through: rows that open child rows use `show-expand` and `#expanded-row`. Footer reads "Rows per page:" 5/10/25/50/100 and "1-10 of 750". |
| `seed.ts` | Fictional data: `person(i)` / `people(n)` (names, `@example.com`, `+1 555 01xx`), `ago(days, minutes)`, `liveDateTime(d)` → "Dec 15, 2026 at 02:48 AM", `isoDate(d)` → "2026-12-15", `money(n)` → "$ 111.20", `SAMPLE_USER`, `SAMPLE_TODAY`. |
| `useStorePage.ts` | A web store's page: `{ store, admin, at }`, the store in the address, its content for the visit (`storeContent.ts`; themes in `storeThemes.ts`) and links beside it (`at('pages')`). |
| `paths.ts` | `cur('/accounts/2002172/…')` makes every address. Read the account as `String(route.params.accountId)`. |

## Live pattern → design system

| Live | Replica |
|---|---|
| Plain line above the title ("My Contacts") | `CurPage breadcrumb="My Contacts"` |
| Small uppercase label above the title (newer pages) | `CurPage eyebrow="Sales Orders"` |
| Title with a count | `title` verbatim, the count from your rows |
| Filled button (black or blue) | `<v-btn color="primary" variant="flat">` — one per screen, the main action |
| Outlined button | `<v-btn variant="outlined">`; `prepend-icon` only if live shows an icon |
| Text button, link button | `<v-btn variant="text">` / `<router-link class="mp-link">` |
| Filter button | `MpFilterButton` (`:count` = applied filters) in the table's own `#actions`, never in the page head, wherever live has it; Export, Import and New stay in the head |
| Button with a menu of actions | `MpSplitButton`, or a `v-menu` + `MpMenuItem`s when it is a plain icon button |
| Icon-only button | `<v-btn icon="<lucide>" variant="text|outlined" :aria-label="…">` |
| Table | `CurTable` |
| Kebab / row menu | `MpRowActionsMenu` + `MpMenuItem`, live items in live order; destructive = `danger`, last |
| Status text or chip | `MpStatusChip size="sm"` with the nearest `type`; `variant="outlined"` where live chips are outlined |
| Link in a cell | `<router-link class="mp-link" :to="cur(…)">` |
| Yellow / blue / red notice | `MpAlert tone="warning|info|error"`; static furniture `live="off"` |
| Page-wide strip | `MpBanner` |
| Select that filters a table | `CurFilterSelect` in the table's `#actions`: the round pill, naming what is chosen (`all-label="All statuses"` where live says "All"). A select with a box is for forms |
| Tabs | `MpFilterTabs` in `#tabs`; counts only if live shows them |
| Modal | `MpDialog` (`size` sm 440 / md 640 / lg 880; `#footer`: secondary then primary) |
| Confirm prompt | `MpConfirmDialog` (only where live has one) |
| Notice modal with one action | `MpAlertModal` |
| Side panel / drawer | `MpDrawerWrapper` (`size` sm/md/lg; `#footer`) |
| Form fields | bare Vuetify fields with `label` (live label verbatim, ` *` when required) in `MpFormGrid`; sections `MpFormSection`; radio/chip groups `MpFormField` |
| Tree select / editable grid | `MpTreeDropdown` / `MpGridTable` |
| Empty table | `CurTable`'s empty state with live's sentence |
| Settings-style link cards | `MpSectionHeader` + a grid of `MpOptionCard :to` |
| Number tiles | `MpKpiCard` |
| Charts and widgets | a `v-card flat border rounded="lg" class="mp-card-inset"` holding the existing `src/components/dashboards/widgets/` part closest to live |
| Card around a block | `v-card flat border rounded="lg" class="mp-card-inset"` |
| Label / value pairs | `<dl class="mp-label-value">` |
| Repeating rows in a panel | `MpListRow` |

**Casing:** write each label's DOM text (the spec gives it). Live's painted uppercase becomes the
design system's own casing. Where the DOM text itself is all caps ("NEW CONTACT"), write it the way
live writes those words elsewhere ("New Contact"), and keep acronyms.

## Behaviour

- Every control the spec says opens something opens it: dialogs, drawers, menus, tabs, selects.
- Links go where live goes, through `cur()`. A target not rebuilt yet lands on "Not rebuilt yet":
  that is fine, never invent a page for it.
- Save / Continue / Apply close what they are in (and apply a filter when the screen filters).
  Delete removes the sample row. Nothing persists; nothing calls a store action.
- Tabs and filters filter the sample rows as live does. A control the spec could not capture keeps
  its look and does nothing; note it under Deviations.

## Data

1. `src/business/` modules (the demo business) when their shape fits the live columns.
2. Else a local `data.ts` built with `seed.ts`: deterministic, fictional, enough rows to page.
3. Counts in titles and footers come from your rows; match live's count when the spec gives it
   (750 contacts, 921 orders) by generating that many.
- **Never** copy a name, email, phone, address or value from a live screenshot. Never import a
  sandbox page (`@/views/…`) or a future-Maropost part; never edit or call a store action.

## Traps

- Global table CSS already sizes headers, rows (48px floor) and the footer: never style `th`/`td`.
- Every `v-btn` is 40px tall at least; a small mark in a row is an icon `v-btn size="small"`.
- `.mp-content-frame` has `overflow: hidden`: `position: sticky` does not stick.
- Tokens only in `<style scoped>` (`var(--mp-space-16)`, `var(--mp-component-…)`); `1px`/`2px` lines
  are allowed. Utilities in templates (`d-flex ga-2 text-medium-emphasis`). No hex, no px, no `mdi-`.
- Never a raw `v-dialog` or `v-alert`. Cards are `flat border rounded="lg"`.
- `npm run current:check` must pass for your folder.
- Type-check traps (the integrator's `vue-tsc` fails on these even though the page works):
  - a component's own prop is written as declared: `ariaLabel="…"` / `:itemLabel="…"` on `MpRowActionsMenu`,
    `MpSegmentedControl`, `MpSearchBar` and your own parts, not `aria-label`;
  - an `as const` list given to a `v-select` / `v-autocomplete` whose model is `string`: spread it into a
    `string[]` first (`const ITEMS: string[] = [...LIST]`); an empty list is a typed `const NONE: string[] = []`,
    never `:items="[]"`;
  - indexing an array gives `T | undefined`: guard it or add `!` when the index is known to exist.
- A table whose rows link somewhere gets `@click:row`; `CurTable` shows the pointer itself. `CurTable` has no
  pinned header (the theme's breaks a table that scrolls sideways): never turn it back on.

## shots.json

```json
[{ "slug": "all-contacts", "path": "/current/accounts/2002172/contacts",
   "states": { "import-dialog": ["button:has-text('Import')"], "row-menu": ["button[aria-label^='Contact actions']"] } }]
```

`slug` is your spec's file name. Name each state after the spec's screenshot suffix where there is
one (`--import-dialog` → `"import-dialog"`), so the before/after sheet pairs them. A screen with a
parameter (`[orderId]`) gives a sample id in `path`. One page with several live screens (the
dashboard's four tabs) lists one shot per screen. A state's steps are clicks; write
`"dblclick:<selector>"` to double-click and `"fill:<selector>::<text>"` to type into a field.

## Exemplars (copy their shape)

| Exemplar | Shows |
|---|---|
| `src/current/pages/accounts/contacts/` | Older list: breadcrumb, title with count, Import dialog, row menu, row click |
| `src/current/pages/accounts/campaigns/` | Older list: `#lead` folder button and drawer, a notice in the title row, a status select, a dialog under the table |
| `src/current/pages/commerce/orders/` | Newer list: eyebrow, pill actions, saved-view tabs, Filters drawer, a popover, card title with record count, filter chips |

Round 1 left more to copy from, by kind: a report with a date range and column chooser
(`commerce/reports/sales-summary/`, `accounts/reports/`), a list with a folder menu in the card header
(`accounts/tags/`), a detail page with a side rail (`commerce/orders/[orderId]/`), a form page
(`accounts/contact/new/`), a page of link cards (`accounts/settings/`), widgets in cards
(`accounts/campaigns/[campaignId]/`; not the dashboard, which is in the target look), an inbox
(`service/tickets/`), a choose-a-type page (`accounts/journeys/new/`).

## Done means

- Everything in your spec is on the screen, in its order, with its wording; nothing else is.
- Every state in your spec opens; `shots.json` lists them.
- `npm run current:check` passes; no console error or Vue warning on your screen.
- Your spec has a `## Deviations` section (or "none").
