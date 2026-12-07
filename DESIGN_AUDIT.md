# DESIGN_AUDIT.md — Marobase / Maropost Design System

> Read-only Storybook consistency audit, 2026-08-27. Source of truth for design-system findings
> (per CLAUDE.md → "Token discipline"). Check items off as they are fixed. No code was modified
> during this audit.
>
> Method: Glob/Grep-first crawl over `src/components/**`, `src/stories/**`, `src/styles/**`,
> `src/design-tokens/**`, `src/plugins/**`, `.storybook/**`. node_modules/dist/lockfiles untouched.

---

## Section 1 — Component inventory

113 components / 123 story files (`MpListRow` added in Phase 3, `MpDialog` in Phase 4,
`SettingsSidebar` deleted in Phase 4). Every component has a co-located story **except
`DtRingDonut.vue`** (see finding P5-4). Check off each component as its findings are cleared.

### Top-level design system (`src/components/`)

- [x] ModuleLandingPage (story ✓ · `Patterns/ModuleLandingPage`)
- [x] MpBuilderPreviewDialog (story ✓)
- [ ] MpBuilderShell (story ✓)
- [x] MpComingSoonTiles (story ✓)
- [x] MpConfirmDialog (story ✓)
- [x] MpDaVinciBot (story ✓ · lone `AI/` category)
- [x] MpDataTableToolbar (story ✓)
- [ ] MpDateRangeSelect (story ✓)
- [x] MpDialog (story ✓ · **new in Phase 4** — the shared modal shell)
- [x] MpEmptyState (story ✓)
- [x] MpErrorState (story ✓)
- [x] MpFilterTabs (story ✓)
- [x] MpFloatingBulkBar (story ✓)
- [x] MpFolderSelect (story ✓)
- [x] MpFormDrawer (story ✓)
- [ ] MpIllustration (story ✓)
- [x] MpKpiCard (story ✓)
- [x] MpListRow (story ✓ · **new in Phase 3** — shared list-row primitive)
- [x] MpManageFoldersDrawer (story ✓)
- [x] MpMoveToFolderDialog (story ✓)
- [x] MpOptionCard (story ✓)
- [x] MpPageHeader (story ✓)
- [x] MpRowActionsMenu (story ✓)
- [x] MpSectionHeader (story ✓)
- [x] MpSectionRail (story ✓)
- [x] MpSourceCloudChip (story ✓)
- [x] MpStatusChip (story ✓)
- [ ] MpStatusToggle (story ✓)
- [x] MpTableSkeleton (story ✓)
- [ ] MpToastStack (story ✓)
- [ ] MpUsageMeter (story ✓)
- [x] MpWizardSteps (story ✓)

### Layout (`src/components/layout/`)

- [x] AppBar (story ✓)
- [x] AppSidebar (story ✓)

### Copilot (`src/components/copilot/` + `voice/`)

- [ ] DvCampaignCard · DvCampaignOnboardingCard · DvChartCard · DvContentCard · DvDocsAssistant
- [x] DvDraftPreview · DvExpandDialog · DvHistoryDrawer · DvInsightCard · DvKpiRow
- [x] DvLandingHero · DvOnboardingCardShell · DvRefineDialog · DvSegmentCard · DvSetupOnboardingCard
- [ ] DvToastStack · DvToolSteps · DvWidgetDraftCard (18 components, stories ✓)
- [x] voice/: DvIntentCardList · DvOrbCanvas · DvOrbitMicBar · DvOrbitOrb · DvOrbitStatusPill · DvOrbitVoiceSurface · DvOrbitWaveBars (7 components, stories ✓)

### Dashboards (`src/components/dashboards/` + `widgets/`, `wizard/`, `dotted/`)

- [x] DashboardFormDialog · DashboardGrid · DashboardSetupGuide · DashboardWidgetActionMenu · DashboardWidgetCard · WidgetWizardDrawer (stories ✓)
- [x] widgets/: Activity · Attention · BarList · Breakdown · Chart · Donut · Funnel · Gauge · Heatmap · Insights · Kpi · MetricExplorer · Palette · Pie · StackedBar · Table · Tabs (17 components, stories ✓)
- [x] wizard/: WidgetEditStep · WidgetLibraryStep (stories ✓)
- [ ] dotted/: DtDottedBar · DtGauge · DtLegendList (stories ✓) · **DtRingDonut (NO STORY)**

### Marketing (`src/components/marketing/` + `landing/`)

- [ ] JourneyAddStepMenu · JourneyFlowColumn · JourneyMiniPreview (stories ✓)
- [ ] landing/: LandingBlockPalette · LandingBlockSettings · LandingBlockView · LandingInsertionPoint · LandingLayersPanel · LandingPageStylePanel (stories ✓)

### Merchandising / Settings / PLG / RBAC / Sales Channels

- [x] MerchProductCard (story ✓)
- [ ] settings/: SettingsPlaceholder · SettingsSection (~~SettingsSidebar~~ — **deleted in Phase 4**, folded into `MpSectionRail`)
- [x] plg/: Plg3dsDialog · PlgTalkToSalesDialog · PlgTrialBanner · PlgTrialChip (stories ✓)
- [ ] rbac/: InviteUsersDrawer · PermissionMatrix · RolePicker · UserAccessDrawer (stories ✓)
- [x] saleschannels/: AddSectionDialog · MenuPreviewCard · StoreEditorSidebar · StorefrontPreview (exempt, P4-8) · ThemeDaVinciPanel (stories ✓)

### Non-component stories (`src/stories/`)

- [ ] Introduction · DataTablePattern · FormFields · Layering
- [ ] Foundation/: Buttons · Colors · Icons · RadiusShadows · Spacing · Tooltips · Typography

---

## Section 2 — Foundation findings

**Canonical scales — rebuilt in Phase 1, 2026-08-28** (`src/design-tokens/tokens.json` → `generated/`
as `--mp-*` / `$mp-*` / `mp_*`). Naming rule: **primitives are named by their value, roles by their job.**

- `space.*` — 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 64, 80 (4px grid ≥16px, 2px half-steps below)
- `radius.*` — 4, 8, 10, 12, 16, 20, full. **One scale** (was two); concentric: 16 outer / 12 nested / 10 controls / 8 chips
- `fontSize.*` — 10, 11, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 40, 48. **Body = 14px** (one canonical body size)
- `text.*` — named roles, every fontSize aliased into the ramp · `display.*` — separate hero ramp (32/44/60/80)
- `component.*` — role aliases: `control.height` 40 · `button.radius` full · `chip` 8 · `input` 10 · `menu` 12 · `card` 16 · `dialog` 16
- Shadows sm/md/lg (+ dark + `buttonInset`) · zIndex ladder · **`motion.*` is the one motion system** (`transition.*` deleted) · layout constants (sidebar 248, rail 72, appbar 60, drawer 480, content 1280)

<details><summary>Pre-Phase-1 state (kept for reference)</summary>

- Spacing (4px base, index-named): `spacing.1`=4 … `spacing.32`=128
- Radius: `borderRadius` sm=4 · md=12 · lg=14 · xl=28 · 2xl=36 · full · chip=8, **plus** a second scale `component.card.radius` sm=10 · md=12 · lg=16 · xl=20
- Type: xs=11 · sm=12 · body=14 · md=16 · lg=18 · xl=24 · 2xl=32 · 3xl=40, **plus** `typography.semantic.body`=13.5

</details>

**State of adoption:** only **5 of 112** components reference `--mp-spacing-*`; **93 of 112** components
contain raw px in style blocks — **1,252** hardcoded padding/margin/gap/radius/font-size declarations total.
The most-used off-scale values are 10px (144×), 6px (113×), 2px (72×), 14px (95×) — a de facto 2px sub-grid
the official scale doesn't include. Fractional font sizes 12.5px (49×), 11.5px (35×), 10.5px (16×) exist in
no scale. An alias layer (`src/styles/mp-theme-aliases.css`, 147 vars) and `global.scss` (64 `!important`s)
sit between tokens and components.

---

## Section 3 — Findings by phase

Format: `[ ] file:line — issue → fix (severity)`

### Phase 1 — Foundations (tokens, global styles, story decorators)

**Status: closed 2026-08-28** — 11 of 13 fixed, 2 scoped out with reasons (P1-8, P1-11).
See the Phase 1 changelog at the end of this file for every rename.

- [x] P1-1 `tokens.json` — two competing radius scales → merged into one value-named `radius.*`
  (4/8/10/12/16/20/full); `component.{button,chip,input,menu,card,dialog}.radius` are now pure
  aliases into it. Every existing reference kept its rendered value except `borderRadius.lg` (14→12,
  2 nested elements in LiveView) and `borderRadius.xl` (28→`full` on a ~56px pill bar — same render).
- [x] P1-2 `tokens.json` — **body is 14px.** `text.body.fontSize` now aliases `{fontSize.14}` instead
  of carrying a 13.5px literal; the 13.5px stop no longer exists anywhere in the system.
- [x] P1-3 `tokens.json` — `component.button.radius.{pill,medium,square}` deleted (all three resolved
  to 9999px, `square` unused); collapsed to a single `component.button.radius` → `{radius.full}`.
- [x] P1-4 unused tokens — **deleted:** `spacing.24`/`spacing.32` (96/128px), `borderRadius.2xl`,
  `zIndex.base`, `transition.*` (duplicated `motion.*`), `color.{light,dark}.daVinci.*`.
  **Kept deliberately:** colour ramp steps (`blue.300`, `neutral.500`, `chart.*.series1-9` — a ramp
  with holes isn't a ramp), `zIndex.dropdown`/`modal` (documentation-only by design), and `layout.*`
  (hardcoded in shell components today; P4-7 adopts them).
- [x] P1-5 **DECISION: 2px half-steps below 16px.** `space.*` gains 2, 6, 10, 14; strict 4px grid at
  16 and above. This legitimizes ~340 of the 455 off-scale declarations, so the Phase 2–4 migration
  is a mechanical rename with no visual change. Values still off even the sub-grid (3px ×21, 5px ×20,
  7px ×18, 9px ×8, 18px ×11, 22px ×9) snap to the nearest stop during those phases.
- [x] P1-6 **DECISION: no fractional font sizes.** `fontSize.*` gains the missing 10, 13, 15, 20, 28,
  48 stops. Phase 2–4 mapping: 10.5→10 · 11.5→11 or 12 · 12.5→12 or 13 · 13.5→13 or 14.
- [x] P1-7 `src/styles/mp-theme-aliases.css` — every alias resolves through tokens.json now:
  `--r-pill`→`--mp-radius-full`, `--r-chip`→`--mp-component-chip-radius`, and `--btn-flat-shadow`'s
  hardcoded `rgba(255,255,255,0.16)` sheen → the new `shadow.buttonInset` token. The one literal
  left (`0 1px 3px` lift geometry) is commented: its colour is the live accent preset, which
  tokens.json cannot express as a single shadow value.
- [ ] P1-8 `src/styles/global.scss` — **scoped out, reason recorded in-file.** All 5 radius overrides
  are now token-driven (`--mp-radius-12`, `--mp-component-chip-radius`, `--mp-component-card-radius`,
  `--mp-component-dialog-radius`, `--r-pill`), but the `!important`s stay: Vuetify emits its own
  `.rounded-*` utilities with `!important`, so specificity never wins, and `.mp-btn--icon` is beating
  an inline style. Retiring them means removing `rounded="lg"` from **631 template sites across 188
  components** — component internals, i.e. Phase 2–4 work, not a foundations pass. The Vuetify SASS
  `$rounded`-map route was rejected: it would retire at most 2 of the 5 while globally redefining
  `.rounded-*` for every element type.
- [x] P1-9 `CLAUDE.md` + `docs/design-system.md` — Key values, the Spacing table and the Border Radius
  table regenerated from tokens.json (radius was documented as 4/8/12/16 vs an actual 4/12/14/28;
  sidebar 260/appbar 56 vs an actual 248/60).
- [x] P1-10 `src/plugins/maropostTheme.ts` — new `component.control.height` (40px) is now shared by
  the VBtn default *and* `settings-form.scss:43`, which duplicated the literal; the off-scale
  `padding-inline: 14px` became `component.button.paddingInline` → `{space.14}` (on-grid under P1-5).
- [ ] P1-11 raw-px migration — **policy recorded, migration is Phases 2–4 by design.** The rule from
  now on: Vuetify utilities in templates, `var(--mp-*)` in CSS, never a raw px literal (documented in
  CLAUDE.md → Styling Rules). Phase 1 built the scale to migrate *onto*; this box closes when P2–P4 do.
- [x] P1-12 `.storybook/` — one decorator owns the canvas. Token padding (`--mp-space-32`), calm
  `--surface-canvas` background, content clamped to `--mp-layout-contentMaxWidth` and centred. The
  imperatively-injected `<style>` block and its magic `calc(100vh - 48px)` are gone, replaced by
  `.storybook/preview.css`. Per-story escape hatch `parameters: { canvas: 'full' }`; the 7 stories
  that redundantly restated the global `layout: 'fullscreen'` now use it.
- [x] P1-13 mechanism split — documented in `CLAUDE.md` → Styling Rules: utilities in templates,
  tokens in CSS, never both for the same property on the same element.

### Phase 2 — Atoms (chips, toggles, buttons, inputs)

**Status: closed 2026-08-28** — all 7 fixed. See the Phase 2 + 3 changelog at the end of this file.

- [x] P2-1 size vocabulary — **one ramp, `sm | md | lg`, default `md`**, across `MpStatusChip`
  and `MpSourceCloudChip`. `MpStatusChip` maps it onto Vuetify's own size names internally
  (`sm→x-small`, `md→small`, `lg→default`), so the public API never leaks Vuetify's vocabulary.
  Swept 50 call-site files; `MpSourceCloudChip` gained the missing `lg` stop.
- [x] P2-2 `MpStatusChip` — `font-size: 11.5px` → `--mp-fontSize-12`; weight and radius moved
  onto tokens at the same time.
- [x] P2-3 `MpSourceCloudChip` — `0 9px` inset → `--mp-component-chip-paddingInline` (8px),
  `10.5px` → `--mp-fontSize-11`, `gap: 5px` → `--mp-space-4`. Zero raw px left in the file.
- [x] P2-4 chip height ramp — new `component.chip.height.{sm,md,lg}` (20 / 24 / 32).
  `MpSourceCloudChip` (was 20/22), `MpStatusChip` (was Vuetify's implicit map) and
  `PlgTrialChip` (was 34) now all resolve to it. The ramp is asserted in each component's
  scoped CSS rather than inherited, so a Vuetify default change cannot silently break it.
- [x] P2-5 `PlgTrialChip` — `padding: 5px 12px` → `--mp-space-12` inline with the ramp height
  supplying the block axis; `13px` → `--mp-fontSize-13`; the popover's insets tokenized too.
- [x] P2-6 shape language — **confirmed intentional and documented**, not reduced. The four
  families are one concentric system: 16 outer surfaces / 12 nested / 10 controls / 8 chips
  and menu items / full pills for buttons. Written up in `CLAUDE.md` → Design Tokens and in
  `docs/design-system.md` → Border radius.
- [x] P2-7 emphasis vocabulary — **`emphasis: 'default' | 'prominent'` is now the one
  visual-weight prop system-wide.** `MpPageHeader.variant='display'` → `emphasis='prominent'`;
  `MpEmptyState.variant='expressive'` → `emphasis='prominent'`; `ModuleLandingPage`'s
  `PrimaryAction.variant` → `PrimaryAction.emphasis`. `variant` is now reserved for genuinely
  different *structures*, named after the structure — `MpEmptyState` became
  `variant: 'stack' | 'launcher'`. Full convention recorded in `CLAUDE.md` → Coding Conventions.

### Phase 3 — Molecules (cards, headers, states, list items)

**Status: closed 2026-08-28** — all 6 fixed, plus the tier-wide inset standard they depend on.

> **Correction to the findings below.** This audit was written 2026-08-27; P1-5 added the 2px
> half-steps (`space.{2,6,10,14}`) on 2026-08-28. So `10px` and `14px` — called out as
> off-scale in P3-1, P3-3 and P3-4 — became legal stops before these fixes ran. Those items
> were therefore literal→token swaps with **no visual change**, not re-spacing. Do not re-open
> them as violations.

- [x] P3-1 `MpEmptyState` — `32px` / `48px` / `gap: 10px` → `component.state.*`. The component
  was rebuilt on a `state` token group (`padding`, `paddingProminent`, `gap`, `minHeight`,
  `minHeightProminent`, `measure`, `measureWide`, `iconDisc`) that `MpErrorState` now shares.
  Also dropped `font-weight: 750` (not on the 5-stop weight scale) and stopped mixing an
  `mt-5` utility with token CSS on the same element (P1-13).
- [x] P3-2 `ModuleLandingPage` — all three `translateY(-1px)` hover nudges and the
  `margin-top: 1px` optical nudge **deleted**. The label/description pair now separates on
  `line-height: 1.4`, so it aligns at any font size; hover reads through the border-colour
  change alone, which is calmer and costs no pixel.
- [x] P3-3 `ModuleLandingPage` — 86 raw-px declarations → 0. Off-scale outliers snapped:
  `11.5px`→`fontSize.12`, `19px`→`fontSize.20`, `12.5px`→`fontSize.13`, `13.5px`→`fontSize.14`,
  `9px 16px`→`space.8`/`space.16`. The magic `min-height: 110px` on `.child-card` was deleted
  outright — grid rows already stretch to equal height, so it was doing nothing.
- [x] P3-4 `MpTableSkeleton` — `14px` row padding → `--mp-space-14`. On-scale since P1-5, so
  this is a literal→token swap and the skeleton still matches the real table row it stands in for.
- [x] P3-5 `MpPageHeader` — raw `4px` margins → `--mp-space-4`; the back-button box, its radius
  and its transition moved onto tokens in the same pass.
- [x] P3-6 `MerchProductCard` + `DvDraftPreview` — both aligned to the new card inset standard
  (below). `MerchProductCard`'s body took `card.paddingCompact` (replacing a `pa-3` utility) and
  its root radius moved 12 → `component.card.radius` (16) to join every other card in the tier.
  `DvDraftPreview` lost its `11.5px` / `22px` / `3px 7px 3px 5px` outliers.

**The card inset standard (the thing P4-1 should inherit).** `component.card` gained
`padding` (20), `paddingCompact` (12), `paddingSpacious` (32), `gap` (16) and `gapCompact` (8).
20px was chosen because it is what `MpKpiCard` and the Phase-4 widget family already use, so
P4-1 adopts this rather than contradicting it. Applied across the tier, replacing the ad-hoc
`pa-1 … pa-8` utilities that previously covered every step of the ramp.

**Two new shared primitives.** Molecules were re-implementing atoms, so:

- **`MpListRow`** (new, `src/components/MpListRow.vue`) — one row geometry for every list.
  Replaces three hand-rolled rows in `ModuleLandingPage` (`.activity-row`, `.davinci-list__item`,
  `.setup-list__item`, at three different heights) and is available to the fourth in
  `DvDraftPreview`. `minHeight` reuses `component.control.height`, so a list row, a button and
  a form field share one 40px baseline. It also resolves its own tag from whichever target prop
  is set, which removes the three-branch link workaround the old code needed.
- **`MpErrorState` now composes `MpEmptyState`** instead of duplicating its centred shape at a
  different inset and type scale. It contributes only what is actually different: `role="alert"`,
  the error tone, and retry-flavoured defaults.

**Corrections to the plan, found while doing the work:**

- `SettingsPlaceholder` was expected to be a third copy of the centred-state shape. It is not —
  it is a left-aligned inline notice, and composing it onto `MpEmptyState` would have been a
  regression. Tokenized in place instead, and the reason is recorded in its story.
- `ModuleLandingPage`'s per-tile accent tints, count pills and focus rings all survived the
  recompose onto `v-card` / `MpListRow` / `v-btn`; verified in Storybook at light and dark.
- `vue-tsc -b --noEmit` passes on a template that does not parse. A missing `</v-card>` in the
  recompose type-checked clean and only surfaced in the Vite/Storybook render. Type-check is
  not a sufficient gate for template work.

### Phase 4 — Complex (tables, dialogs, nav, dashboards/data-viz)

**Status: closed 2026-08-28** — all 9 fixed. See the Phase 4 changelog at the end of this file.
The brief also covered table cell padding / row heights / header alignment, modal header-body-footer
rhythm, and nav item heights / active states; those are recorded under P4-4, P4-6 and P4-7
respectively rather than as new finding numbers.

- [x] P4-1 widget family — one inset across all 17 widgets, **inherited from `component.card.*`**
  rather than a second widget-only pair (per the Phase 3 follow-up). Header
  `card.padding card.padding card.gapCompact`, body `0 card.padding card.padding`; the three
  bespoke-header widgets state the same role token directly. `DashboardKpiWidget` is the
  deliberately dense member and takes a uniform `card.paddingCompact` (12) — from the scale's
  compact tier, not an ad-hoc `14px 16px 12px`.
- [x] P4-2 `DashboardWidgetCard` — the `76px` / `60px` clearances are now `calc()`ed from the
  overlay's own `component.widget.{actionInset,actionSize,actionGap}`, so moving the buttons or
  their gap moves the clearance with them.
- [x] P4-3 `DashboardKpiWidget` — `gap: 3px` → `space.4`, `padding: 0 7px` →
  `chip.paddingInline`, `22px`/`26px` → `fontSize.24`/`28`. Its hand-rolled "Da Vinci" chip and
  the second copy in `DashboardWidgetCard` both moved onto the shared `component.chip.*` ramp
  (they were 18/10px/`0 7px` and 20/10.5px/`0 8px`).
- [x] P4-4 `MpDataTableToolbar` — every control in the row resolves to
  `component.control.height`; the `min-height: 38px` that landed on 40 only by arithmetic is
  gone. Extended to the table itself: `global.scss`'s cell padding, row heights and header
  alignment now come from a new `component.table.*` group, and `MpTableSkeleton` is pinned to
  the same tokens so a table does not shift between loading and loaded.
- [x] P4-5 `MpDataTableToolbar` — new `component.toolbar.minHeight`; table toolbars are no
  longer coupled to `layout.appbarHeight`.
- [x] P4-6 `AddSectionDialog` — five micro-insets down to two. Every repeating row is an
  `MpListRow` (so the row inset is `component.listItem.*`), the frame is the new `MpDialog`,
  and only the variant thumbnail's compact card inset remains. The schematic mini-mocks are
  marked in-file as illustration geometry, out of the spacing system.
- [x] P4-7 `AppBar` (204 raw px) + `AppSidebar` (86) — tokenized. Both adopt `layout.*`, which
  P1-4 had deferred to this phase: the tokens documented 248 / 72 while the component rendered
  240 / 64. Nav rows across `AppSidebar`, `MpSectionRail`, `AppBar`'s menus and
  `MpRowActionsMenu` all sit on `component.listItem.*` now (they ran at 10 / 8 / 7px block
  padding). `SettingsSidebar.vue` was deleted — it was a near-verbatim copy of `MpSectionRail`.
- [x] P4-8 `StorefrontPreview` — **decided: exempt, and documented.** It draws a simulated
  *merchant* storefront, not Marobase chrome, so its raw px values are the thing being previewed
  rather than system drift. Recorded in a file-header comment and in the changelog below; the
  builder chrome around it is fully tokenized.
- [x] P4-9 `MpDaVinciBot` (78 raw px) + `DvOrbitVoiceSurface` (63) + `MpSectionRail` (54) —
  tokenized. Orb canvas geometry stays exempt on the same grounds as the chart canvases, marked
  in-file.

### Phase 5 — Storybook shell (hierarchy, docs, intro)

**Status: 5 of 7 fixed 2026-08-28** — P5-2 half-closed (docs half done, story-shape half open),
P5-4 flagged not resolved, P5-5 partially closed, P5-7 untouched. See the Phase 5 changelog at the
end of this file.

- [x] P5-1 hierarchy — 16 top-level categories collapsed to **five**: `Foundations / Atoms /
  Molecules / Patterns / Product`. All 123 story `title:`s rewritten and `storySort`
  (`.storybook/preview.ts`) reordered in one pass. The fifth bucket is a deliberate amendment to
  the four-bucket rule, recorded in `CLAUDE.md` → Story hierarchy and in the changelog below.
- [~] P5-2 story template — **docs half closed, story-shape half open.** Every one of the 123 story
  files now carries `tags: ['autodocs']`, a `docs.description.component` and `argTypes` in which
  **every prop has a description** (84 filled this phase; 12 components got their first `argTypes`
  block; the 7 store-driven components got an explicit "no props, here is what drives it" Controls
  note instead of fabricated arg types). The `Default / Variants / Sizes / States` **export shape**
  still exists only where Phases 2–4 applied it — the untouched Product tier does not have it.
- [x] P5-3 dark-mode duplication — **72 `DarkMode*` clone exports deleted across 65 files**, plus
  their 61 now-unused `darkModeGlobals` imports and `src/stories/storybookTheme.ts` itself (its
  `lightModeGlobals` / `accentGlobals` exports had zero consumers). 831 story exports → 756. Four
  dark-named stories were **kept deliberately**: `Foundations/Colors` `DarkTheme` and
  `LightDarkSurfaceComparison` (the dark palette *is* that page's content), and `AppSidebar/SkinDark`
  + `AppBar/SeamDarkSkin` (the `data-sidebar` skin axis, not the theme axis).
- [ ] P5-4 `src/components/dashboards/dotted/DtRingDonut.vue` — **flagged, not resolved.** Still the
  only component without a story, and it now has **no consumer at all** — the sole reference in the
  repo is a comment in `src/plugins/chartPalette.ts:171`. It is dead code; deleting it is a call for
  the repo owner, so Phase 5 left it in place per instruction.
- [~] P5-5 ad-hoc decorators — **partially closed.** New `src/stories/decorators.ts` supplies the
  shared presets (`measure` scale, `constrain`, `surfaceFrame`, `railFrame`, `sidebarSkin`), and all
  6 files that carried local decorators now compose it — which also retired two off-scale
  `border-radius: 18px` widget frames onto `component.card.radius`. 11 per-story
  `layout: 'fullscreen'` parameters that merely restated the global were removed (8) or converted to
  the `canvas: 'full'` escape hatch they actually meant (3). **Still open:** 43 story files carry
  inline `max-width` clamps at 30 distinct pixel values; only the exact-match ones have a named
  preset to move to, and snapping the other 26 measures would change specimen widths, so they were
  left rather than churned.
- [x] P5-6 `AI/MpDaVinciBot` — the lone one-entry `AI/` category is gone. `MpDaVinciBot` and all 25
  `Dv*` surfaces (18 copilot + 7 voice) now sit together under `Product/Da Vinci/`.
- [ ] P5-7 viewport coverage — untouched. `mobile375` stories exist on 7 files
  (`ModuleLandingPage`, `MpWizardSteps`, `MpBuilderPreviewDialog`, `MpFormDrawer`,
  `MpComingSoonTiles`, `AppBar`, `AppSidebar`) and there is still no policy for which components
  need one.

### Phase 5.5 — Colour contrast and dark-surface text visibility

**Status: closed 2026-08-28** — 14 of 15 fixed. P5.5-12 was flagged, then fixed on the design
owner's instruction; that fix surfaced P5.5-15 (outlined buttons), which is the one open item.
See the Phase 5.5 changelog at the end of this file.

**The diagnosis (Step 1).** The system had *partial* semantic pairing. Status colours, containers,
accents and the ink panel were all correctly paired (`primary`/`onPrimary`,
`*Container`/`on*Container`, `inkPanel.bg`/`fg`). But **all 12 `--surface-*` aliases had no
foreground counterpart**, so anything painting a surface reached for the unrelated `--text-*`
family or fell through to Vuetify's `--v-theme-on-surface`. That is the root cause, and it is why
the offender list below is long. Three independent failures compounded it.

- [x] P5.5-1 **root cause — surface ladder unpaired.** `color.{light,dark}.onSurface` /
  `onSurfaceMuted` added as the declared ink for the whole ladder, plus `--on-surface` /
  `--on-surface-muted` aliases. Convention: **Material-style `on<Surface>`**, which the file
  already used — no third vocabulary invented.
- [x] P5.5-2 **light/dark asymmetry.** The dark theme defined `textSecondary`, `textDisabled`,
  `iconPrimary/Secondary/Disabled`, `surfaceRaised/Sunken` and `interactive*`; the light theme
  defined none of them, so `mp-theme-aliases.css` papered over the gap — which made **disabled and
  muted text identical in light mode**. All 11 roles now exist in both themes and the alias layer
  is a 1:1 map.
- [x] P5.5-3 **`scripts/check-contrast.mjs` + `npm run contrast:check`.** Zero-dep; resolves
  aliases, composites translucent values over their host, computes WCAG 2.1 ratios for every pair
  in the new `$contrastPairs` manifest (241 pairs). Exit 1 on failure. `$`-prefixed keys are
  skipped by `build.mjs` and the Tokens Studio exporter, so the manifest never reaches generated
  output or Figma.
- [x] P5.5-4 **Storybook decorator — the dark-canvas root cause.** The decorator rendered
  `v-app` (always `maropostLight`) → nested `v-theme-provider` → canvas. `global.scss:252`
  (`.v-application { color: rgb(var(--v-theme-on-background)) }`) resolved at the *light* v-app and
  **inherited dark ink into the dark canvas**; `preview.css` set the canvas background but never its
  colour. `<v-app :theme>` now puts the theme class on `.v-application` itself. Verified: v-app's
  computed colour is `#ececec` in dark, was `#1a1814`.
- [x] P5.5-5 `DashboardHeatmapWidget` — `tintHex()` mixes toward white in **both** themes, so every
  cell fill is light; the ink was `var(--text-primary)`, which flips near-white in dark →
  light-on-light for every cell below the ramp threshold. Ink now comes from `readableInkOn(fill)`
  (new, `chartPalette.ts`), chosen by the fill's own luminance, so it holds for every palette preset
  rather than only the default.
- [x] P5.5-6 `AppBar` on the dark sidebar skin — `.appbar-mobile-search-btn` and
  `.appbar-create-kbd` were missing from the `[data-sidebar="dark"]` override block, leaving a dark
  icon and a near-white ⌘K chip on the dark bar. Verified fixed: `#ececec` on `#1F2226`.
- [x] P5.5-7 `retail-widgets.scss` — the warning variant hardcoded `#f59e0b`/`#b45309` with **zero
  theme scoping** while every sibling used tokens. Root cause: the semantic trio was incomplete —
  `--pos`/`--neg` existed, `--warn` did not. Added `--warn`/`--warn-soft`/`--warn-ink`/`--on-warn`.
- [x] P5.5-8 `DvToastStack` — an inverse slab built from `on-surface`/`surface`, whose action link
  used brand cyan; in dark theme that is cyan on a near-white slab (~2.5:1). Recomposed onto the
  `--ink-panel-*` family, which exists for exactly this branded inverted surface. Its `opacity: 0.75`
  subtitle became `--ink-panel-muted-fg`.
- [x] P5.5-9 fills with no ink — `.dv-composer__send` (gradient, `--dv-on-accent` existed and was
  simply not applied), the `--neg` notification badge, `.dv-docs__orb`, and six
  `<v-icon color="white">` sites on `primary`/category avatars (now `on-primary` and a new
  `categoryOnColor` map in `flowTheme.ts`).
- [x] P5.5-10 desyncing fallbacks — `DvHistoryDrawer` / `DvRefineDialog` used
  `rgb(var(--v-theme-primary-container, var(--v-theme-primary)))` paired with an independently
  falling-back ink. CSS resolves the two separately, so a theme defining one but not the other
  paints a container fill with on-primary ink. Both themes define the pair; the fallbacks only
  added a way to desync.
- [x] P5.5-11 **three off-pipeline palettes migrated** (~160 values) — `dv-tokens.css` (84),
  `source-cloud-colors.css` (28) and `sidebar-white/gray.css` + `shell-variants.css` (~50) defined
  colour outside `tokens.json`. All now live under `color.{light,dark}.{dv,cloud}` /
  `navSurfaceGray` / `navIconStudio`, and those files are alias layers. **Migrating the Orbit
  palette surfaced 6 contrast failures that had been invisible** (P5.5-13). Also fixed
  `source-cloud-colors.css`'s dark selector, which was `.v-application.v-theme--maropostDark` — a
  form that can never match in Storybook.
- [x] P5.5-12 **`outline` as a control boundary — FIXED 2026-08-28** (was flagged; the design owner
  said fix it). `color.light.outline` `#d4d4d4` → **`#8a8a8a`**, `color.dark.borderStrong`
  `#4D535B` → **`#7C848F`** — the *lightest* values clearing 3:1 on the backgrounds outlined fields
  actually sit on (light 3.45:1 surface / 3.19:1 canvas; dark 4.22:1 surface / **3.17:1
  surfaceOverlay**, the drawer-and-dialog case the original A11Y-001 finding never measured and
  which the manifest was missing — two pairs added). This **reverses a recorded accepted-risk
  decision** (A11Y-001, "the lighter Flowbite look"), whose stated mitigation — focus and error draw
  a 2px border — was rejected on review: 1.4.11 governs whether a field can be *found* at rest, and
  a focus affordance only helps once it already has been.
  **The blast radius was smaller than this item originally claimed.** It said "every field and card
  edge"; verified, `outline`/`borderStrong` drives only the outlined-field border,
  `.dv-composer__pill:hover` and the journey flow arrowhead. Cards, dividers and outlined *buttons*
  use `outlineVariant` / `border` / `borderSubtle` / `--mp-border-subtle` and did not move, so the
  "fewer borders, calm" bar is intact. `controlBoundary` is now an **enforced** level rather than a
  reported one, so this cannot regress silently; the `FLAGGED` set in `check-contrast.mjs` is empty.
  Stale accepted-risk comments updated in `settings-form.scss`, `global.scss`,
  `MpDataTableToolbar.vue` and `docs/ui-system-audit/03-accessibility-audit.md`.
- [ ] P5.5-15 **NEW, flagged — outlined *buttons* (A11Y-002).** `.v-btn--variant-outlined`
  (`global.scss:274`) and the toolbar search that is deliberately pinned to match it both sit at
  `--mp-border-subtle`, ~1.23:1. Fixing P5.5-12 did not touch them, and the toolbar row is still
  internally consistent (both compute `#e2e8f0` — verified). But an outlined button's border is its
  only affordance as a button, so 1.4.11 arguably applies. Moving it darkens **every outlined button
  app-wide**, which is a deliberate visual decision and was not bundled into P5.5-12.
- [x] P5.5-13 six latent Orbit failures, found only once the palette was in the manifest:
  `dv.orbit.mist` (2.73:1 — it colours 12–13px hint/message/echo text), `dv.orbit.muted`
  light + dark (the orb's dim/error state mark), and `dv.orbit.blue` (2.76:1 — it fills the typing
  caret and the chip hover border, both 1.4.11 indicators). All adjusted at the token level with the
  hue preserved.
- [x] P5.5-14 Storybook layer — `.mp-story-canvas` states its ink; `surfaceFrame`/`railFrame`
  decorators pair their backgrounds; `sidebarSkin` restores `data-sidebar` on unmount (it only ever
  *set* it, so a `dark`-skin story leaked dark chrome into every story after it, despite its JSDoc
  claiming otherwise); `FormFields.stories.ts` no longer nests a second canvas in 16 stories;
  **`@storybook/addon-a11y` configured** — it was installed and registered but had zero
  `parameters.a11y`, so no rules ran. Now `test: 'todo'` with `color-contrast` enabled and the three
  document-level rules that always fire on a story iframe disabled.

### Phase 6 — Modal and form layout consistency

**Status: closed 2026-08-28** — all 16 fixed. See the Phase 6 changelog at the end of this file.
The brief also covered required marks, textarea heights, leading-icon alignment and footer button
sizing; those are recorded under P6-13, P6-12 and P6-15 rather than as new finding numbers.

- [x] P6-1 one overlay header — `component.dialog.headerGap` split out of `footerGap` (they were
  both 8, but one is a header rhythm and the other an action-row rhythm), and a new
  `headerMinHeight` (88) floor. The band measured **72 / 87 / 109px** depending on which optional
  lines were present, so no two modals in a flow started their body at the same place. The header
  is now a **grid**: eyebrow, title and subtitle each own a row and the lead and trailing controls
  are placed on the *title's* row, so the close button sits on the title's optical centre by
  construction rather than drifting ~10px below it whenever a subtitle appeared. Measured after:
  88 / 88 / 100 (the third grows for a real eyebrow row — a floor, not a cap), close-to-title
  delta **0** in all three. `MpFormDrawer` title 18 → 16, so the system has **one** overlay title
  size instead of three (16 dialog / 18 drawer / 15 raw `v-card-title`).
- [x] P6-2 scroll affordance — new `useScrollEdges` composable (scroll listener + ResizeObserver,
  because content that grows past the fold never fires a scroll event) and a `shadow.scrollUp`
  token. The header and footer cast an edge shadow only while content is hidden beneath them. The
  dividers are structure and never changed, so a long body previously gave no signal at all that
  it continued.
- [x] P6-3 shell literals tokenized — `line-height: 1.3 / 1.4` → `lineHeight.snug / compact`,
  `letter-spacing: -0.01em / 0.08em` → `letterSpacing.snug / eyebrow`, and the hardcoded `640px`
  media queries → `layout.breakpointCompact` consumed as the generated Sass variable (media
  queries cannot read CSS custom properties, so both shells moved to `lang="scss"`).
- [x] P6-4 drawer size ramp — `MpFormDrawer`'s free-form `width: number` had reached **eight**
  values between 420 and 680. Replaced by `size: 'sm' | 'md' | 'lg'` on a new
  `component.drawer.width` group (440 / 480 / 640, default md). Snapped 420,460→sm · 480,520→md ·
  560,600,640,680→lg across 63 openings, so every previously-unset drawer is pixel-identical.
  `layout.drawerWidth` was an orphan token — it is now an alias for the md stop.
- [x] P6-5 guarded parity + `#footerStart` — `MpDialog` adopts the drawer's `guarded` / `close`
  contract, so the two shells have one vocabulary for "the host confirms before discarding".
  Both gained a `#footerStart` slot for a left-aligned Back / Clear-all, which deleted **five**
  hand-rolled `<div class="w-100 d-flex justify-end">` wrappers that each re-derived the footer
  layout the shell already had.
- [x] P6-6 `flush` body — a `flush` prop replaces the two `:deep(.mp-dialog__body){padding:0}`
  overrides that reached into the shell's internals (`AddSectionDialog`, `MpBuilderPreviewDialog`).
  Expressing it as a prop is the difference between a supported variation and a shell-piercing hack.
- [x] P6-7 raw `v-dialog` eliminated — **13 openings in 10 files** converted to `MpDialog` /
  `MpConfirmDialog`. They ran to eight off-ramp widths (340 · 360 · 440 · 480 · 520 · 560 · 820 ·
  1040 · 1120), five card insets, three hand-rolled `border-bottom`s instead of `v-divider`, four
  with no close button at all, and footers aligned right / centre / space-between by file. The
  byte-identical 1120px expanded-widget dialog in `DashboardView` and `DashboardGradientView`
  became one `MpDialog size="lg" flush` in each. `global.scss`'s third title size (the 15px
  `.v-dialog .v-card-title` block) is deleted. `AppBar.vue:782`'s mobile full-screen search stays
  the **one** recorded exemption — its header *is* the search field, so the shell's header
  contract does not fit; its in-file comment (which wrongly claimed every other dialog already
  composed `MpDialog`) is corrected.
- [x] P6-8 `MpFormGrid` — the one form layout container. 1 or 2 columns gapped on
  `component.field.groupGap`, with `mp-form-grid__full` and `mp-form-grid__trailing` replacing the
  **six** different techniques in use for a field-plus-delete-button row (CSS grid, four flex
  variants at three different gaps, and `v-row`/`v-col`). The trailing action gets its own fixed
  `control.height` track, so the button lands on the form's right edge and the inputs above and
  below it share one left *and* right edge. Two follow-on defects were found and fixed while
  proving it: grid's default `align-items: stretch` was letting a persistent hint under one column
  inflate the control beside it (52 and 62 where both should be 44), and the action was rendering
  at Vuetify's 28px rather than filling its 40px track.
- [x] P6-9 `MpFormSection` — the one in-form section heading. **Seven** hand-rolled patterns across
  ~260 sites (`text-subtitle-2 font-weight-bold mb-3 text-uppercase text-medium-emphasis`,
  `text-caption … font-weight-bold text-uppercase mb-2`, `text-subtitle-2 font-weight-bold mb-2`
  with no uppercase, `.mp-meta-label`, and four bespoke scoped classes) collapsed into one
  component that owns its own space via a new `component.field.sectionGap` (24), expressed as the
  delta over the ambient field gap so it stays correct if either token moves.
- [x] P6-10 `MpFormField` — label, hint/error and aria wiring for **composite** controls only
  (chip groups, radio groups, tile pickers). It renders nothing when there is no message, so it
  never reserves empty height. A Vuetify input is deliberately never wrapped: it already owns its
  label and aria, and the floating label is the one label language. The dead `.mp-field-label`
  class in `settings-form.scss` — zero consumers in its whole lifetime — is deleted; this is the
  job it described, done properly.
- [x] P6-11 margin sweep — **592 field-level `mb-*` / `mt-*` utilities deleted** (471 in
  `src/views`, 121 in `src/components`). 117 of them sat inside an overlay body that already
  applied a 16px gap, so the rendered distance between two fields was 24 / 28 / 32 / 36 / 40px
  depending on which utility the author reached for. **This is a deliberate rhythm change** — see
  the changelog.
- [x] P6-12 field affix alignment — the "select rendered at 3× height with the chevron floating in
  empty space" defect. Cause: `multiple` + `chips` wraps the input onto several rows while
  Vuetify's `center-affix` (the default for outlined fields) parks the chevron halfway down the
  resulting box. The affix is now pinned to a box exactly one input row tall, offset by the field's
  own outline padding, so it lands on the first chip row *by construction*. Verified at a wrapped
  select: field 74px over two chip rows, chevron-to-first-chip delta **0**, where centre-affix put
  it 15px below. An unwrapped select is pixel-identical to before (icon-to-field-centre delta 0).
  The app-level rule this replaced was a byte-for-byte restatement of Vuetify's own default that
  changed nothing on a normal field while collapsing `v-number-input`'s stacked stepper.
- [x] P6-13 one control height — every control at the default density now renders a **44px** box
  (`control.height` 40 plus the field's own `boxPadding` top and bottom, which is itself a new
  token replacing a raw `2px`). Four separate causes were found and fixed: a chip standing in for a
  selected value rendered at Vuetify's 26px instead of the 24px chip ramp (select 46 vs 44); a
  prefix or suffix was padded from a different variable than the input (52 vs 44); a stacked
  number-input's two steppers each inherited the theme's `VBtn min-height: 40`, stacking to 81; and
  the grid stretch above. Textarea height is `rows` (3 normal, 5 long-form), never CSS.
- [x] P6-14 selection controls — `VCheckbox`, `VRadio`, `VRadioGroup`, `VSwitch`, `VSlider`,
  `VNumberInput`, `VBtnToggle` and `VChipGroup` had **no theme defaults at all**, so they fell
  through to raw Vuetify (`hideDetails: false`, `density: 'default'`) — which is why a checkbox
  group and the fields above it sat on different rhythms, and why 417 call sites had each written
  `hide-details` by hand. All eight now carry the same behavioural defaults as the text fields.
  `v-btn-toggle`'s three competing conventions collapse to one; amount-preset chip rows (three
  different heights, no keyboard model) become `MpFormField` + `v-chip-group filter`.
- [x] P6-15 footer actions and disabled contrast — one pattern everywhere: secondary then primary,
  right-aligned on `footerGap`, with `#footerStart` for anything that belongs at the other end.
  Vuetify styles disabled buttons with **hardcoded alphas** rather than theme colours
  (`opacity: .26`, and for flat an `rgba(on-surface, .26)` label over a 46%-opacity overlay), so no
  token could reach them and a disabled primary in a modal footer measured ~2.1:1 against the
  surface it sat on. New `buttonDisabled` / `onButtonDisabled` pair, machine-checked at 3:1 against
  both the button fill and `surfaceOverlay` in both themes.
- [x] P6-16 stories — `MpDialog` and `MpFormDrawer` gained per-size, short-form,
  long-scrolling-form (which is how the scroll shadows are checked), error-states and
  two-column-with-trailing-row stories, plus **`SideBySideRegression`**: three shells rendered at
  once so header heights and left/right edges can be compared without opening anything. New
  stories for the three primitives; `Patterns/Form Fields` rewritten with the spacing, label,
  required-mark and `hide-details` rules, and its own off-scale `gap: 14px` story markup — which
  contradicted the text right beside it — replaced with `MpFormGrid`.

---

## Summary

| Phase | Findings | high | med | low |
|---|---|---|---|---|
| Phase 1 — Foundations | 13 ✅ 11 fixed, 2 scoped out | 4 | 6 | 3 |
| Phase 2 — Atoms | 7 ✅ all fixed | 2 | 3 | 2 |
| Phase 3 — Molecules | 6 ✅ all fixed | 0 | 4 | 2 |
| Phase 4 — Complex | 9 ✅ all fixed | 1 | 5 | 3 |
| Phase 5 — Storybook shell | 7 ✅ 3 fixed, 2 partial, 2 open | 2 | 4 | 1 |
| Phase 5.5 — Colour contrast | 15 ✅ 14 fixed, 1 flagged | 5 | 8 | 2 |
| Phase 6 — Modals and forms | 16 ✅ all fixed | 6 | 8 | 2 |
| **Total** | **73 — 66 closed, 2 partial, 5 open** | **20** | **38** | **15** |

**Remaining after Phase 6** (5 items, unchanged — none is a modal or form finding, and none
blocks a shared build):

1. **P5-2 (half)** — the `Default / Variants / Sizes / States` export shape across the Product tier.
2. **P5-4** — `DtRingDonut.vue`: dead component, no story, no consumer. Flagged for a delete decision.
3. **P5-5 (half)** — 43 story files with inline `max-width` clamps at 26 measures with no named preset.
4. **P5-7** — the responsive-story policy (which components need a `mobile375` story) and its gaps.
5. **P5.5-15** — outlined *buttons* (`.v-btn--variant-outlined`) and the toolbar search pinned to
   match them sit at ~1.23:1. Raising them darkens every outlined button app-wide, so it is a
   design decision rather than a token bug. Supersedes P5.5-12, which is now fixed.

Two Phase 1 items also remain scoped out with reasons recorded in-file: **P1-8** (the 5 `!important`
radius overrides in `global.scss`, which need `rounded="lg"` removed from 631 template sites) and
**P1-11** (the raw-px migration policy, which closed with Phases 2–4 for every tier those phases
touched).

Cross-cutting stats at the original audit: 1,252 raw px declarations across 93/112 components,
5/112 consuming spacing tokens. After Phases 1–3 the molecule tier is clean — `ModuleLandingPage`
86→0, `DvDraftPreview` 61→0 spacing declarations. Phase 4 cleared the complex tier: `AppBar`
204→0, `AppSidebar` 86→0, `MpDaVinciBot` 78→0, `DvOrbitVoiceSurface` 63→0,
`DashboardWidgetCard` 61→0, `MpSectionRail` 54→0, `AddSectionDialog` 45→0, plus ~290
declarations across the 17 widgets. Four categories stay off the scale **by decision**, each
marked in-file: chart and orb canvas geometry, 1px hairlines / 2px focus rings, panel and
popover *measures* (a menu's 280px width sizes a surface to its content — it is not a step on
the spacing rhythm), and `StorefrontPreview` in full (P4-8).

---

## Phase 1 changelog — 2026-08-28

Per CLAUDE.md → "Log every rename or breaking change in the session changelog". Marobase has zero
consumers, so these are renames, not deprecations — no compatibility aliases were kept.

### Token renames

| Was | Now | Note |
|---|---|---|
| `spacing.1 … spacing.20` | `space.4 … space.80` | index-named → value-named; `space.{2,6,10,14}` added |
| `spacing.24`, `spacing.32` | — | deleted (96/128px, zero references) |
| `borderRadius.{sm,md,full}` | `radius.{4,12,full}` | same values |
| `borderRadius.lg` (14px) | `radius.12` | **2px change** on 2 nested elements (`LiveView.vue`) |
| `borderRadius.xl` (28px) | `radius.full` | `.mp-floating-bulk-bar`; 28px *was* the pill radius at that height |
| `borderRadius.2xl` | — | deleted (zero references) |
| `borderRadius.chip` | `component.chip.radius` → `{radius.8}` | promoted to a role token |
| `component.card.radius.{sm,md,xl}` | `radius.{10,12,20}` | second scale absorbed |
| `component.card.radius.lg` | `component.card.radius` → `{radius.16}` | |
| `component.{input,dialog}.radius.default` | `component.{input,dialog}.radius` | leaf, not a group |
| `component.button.radius.{pill,medium,square,default}` | `component.button.radius` | 4 → 1 (P1-3) |
| `typography.fontSize.{xs,sm,body,md,lg,xl,2xl,3xl}` | `fontSize.{11,12,14,16,18,24,32,40}` | flattened + value-named; `{10,13,15,20,28,48}` added |
| `typography.{fontFamily,fontWeight,lineHeight,letterSpacing,display}` | top-level `fontFamily`, `fontWeight`, `lineHeight`, `letterSpacing`, `display` | flattened |
| `typography.semantic.*` | `text.*` | every `fontSize` now aliases the ramp; `body` 13.5px → `{fontSize.14}` |
| `transition.{fast,base}` | — | deleted; `motion.*` is the one motion system |
| `zIndex.base` | — | deleted (0 = "no explicit layering", nothing to reference) |
| `color.dark.blue50 … blue900` | `color.dark.blue.{50…900}` | matches `color.blue.*` ramp shape |
| `color.dark.neutral100/200` | `color.dark.neutral.{100,200}` | matches `color.neutral.*` |
| `color.{light,dark}.daVinci.*` | — | deleted (6 tokens, zero references) |

### Tokens added

`space.{2,6,10,14}` · `radius.{4,8,10,12,16,20,full}` (as one scale) ·
`fontSize.{10,13,15,20,28,48}` · `component.control.height` (40px) ·
`component.button.paddingInline` → `{space.14}` · `component.{chip,menu}.radius` ·
`shadow.buttonInset`

### Behaviour changes (deliberate, 6 declarations total)

- `LiveView.vue:705,761` — nested funnel step + map radius 14px → 12px.
- `AcquisitionForms.vue:514,615,630` — `$mp-transition-base` (`0.2s ease`) →
  `var(--mp-motion-duration-base) var(--mp-motion-easing-standard)`; same 200ms, system easing curve.
- Storybook canvas padding 24px → 32px (`--mp-space-32`), per the CLAUDE.md aesthetic bar.

Everything else kept its rendered value: the radius merge was designed so each old name maps to a
new name of identical pixel value.

### Follow-ups this opens

- `design-kit/figma-export/tokens-studio.json` is only rewritten under `npm run tokens:build --push-figma`.
  The next push renames the Figma variables (`spacing.6` → `space.24`, etc.), which will orphan the
  existing bindings in the Maropost Design Kit file. Worth a deliberate re-link session.
- `--r-pill` / `--r-chip` / `--r-card` / `--r-section` (82 uses) now resolve through tokens but are
  still an extra hop. Collapsing the `--r-*` alias layer into direct token use is a Phase 5 candidate.

---

## Phase 2 + 3 changelog — 2026-08-28

Per CLAUDE.md → "Log every rename or breaking change in the session changelog". Marobase has zero
external consumers, so these are renames, not deprecations — no compatibility aliases were kept.
In-repo call sites were swept in the same pass and `npm run build` passes.

### Tokens added

All under `component.*` in `tokens.json`, because a role token is a design decision and these
were previously decided ad hoc in 30+ component files.

| Group | Tokens | Resolves to |
|---|---|---|
| `component.card` | `padding` · `paddingCompact` · `paddingSpacious` · `gap` · `gapCompact` | 20 · 12 · 32 · 16 · 8 |
| `component.listItem` | `minHeight` · `paddingBlock` · `paddingInline` · `gap` | `{component.control.height}` (40) · 8 · 12 · 12 |
| `component.field` | `labelGap` · `groupGap` · `hintGap` | 6 · 16 · 4 |
| `component.state` | `padding` · `paddingProminent` · `gap` · `minHeight` · `minHeightProminent` · `measure` · `measureWide` · `iconDisc` | 32 · 48 · 8 · 240 · 320 · 420 · 480 · `{space.80}` |
| `component.chip` | `height.{sm,md,lg}` · `paddingInline` | 20 / 24 / 32 · 8 |

**Why `card.padding` is 20px:** the existing set was 12(×5) / 16(×6) / 20(×2) / 24 / 32. 16 was
the raw mode, but CLAUDE.md's aesthetic bar says pick the more generous of two paddings, and 20 is
already what `MpKpiCard` and the Phase-4 widget family use — so P4-1 inherits this standard rather
than contradicting it.

### API renames

| Component | Was | Now |
|---|---|---|
| `MpStatusChip` | `size: 'x-small' \| 'small' \| 'default'` | `size: 'sm' \| 'md' \| 'lg'` (default `md`) |
| `MpSourceCloudChip` | `size: 'sm' \| 'md'` | `size: 'sm' \| 'md' \| 'lg'` |
| `MpPageHeader` | `variant: 'default' \| 'display'` | `emphasis: 'default' \| 'prominent'` |
| `MpEmptyState` | `variant: 'default' \| 'expressive' \| 'launcher'` | `variant: 'stack' \| 'launcher'` **+** `emphasis: 'default' \| 'prominent'` |
| `MpEmptyState` | — | new `tone: 'neutral' \| 'error'` (what `MpErrorState` composes) |
| `ModuleLandingPage` | `PrimaryAction.variant: 'primary' \| 'secondary'` | `PrimaryAction.emphasis: 'default' \| 'prominent'` |

**The convention these settle on:** `emphasis` is the one visual-weight prop; `variant` is
reserved for genuinely different structures and is named after the structure; `size` is always
`sm | md | lg`. Recorded in `CLAUDE.md` → Coding Conventions.

### Components added

- **`MpListRow`** — the one list-row geometry. Replaces four hand-rolled rows at four different
  heights. Renders as `div` / `RouterLink` / `a` / `button` depending on which target prop is set.

### Components restructured

- **`MpErrorState`** now composes `MpEmptyState` (was a near-duplicate at a different inset and
  type scale). Its public API is unchanged.
- **`ModuleLandingPage`** recomposed onto real atoms: `.quick-action`, `.child-card` and
  `.side-card` → `v-card`; `.activity-row`, `.davinci-list__item`, `.setup-list__item` →
  `MpListRow`; `.ink-cta` → `v-btn`. Roughly 200 lines of re-implemented atom CSS deleted.

### Deliberate visual changes

Everything else kept its rendered value. These did not:

| Where | Change | Why |
|---|---|---|
| Card insets across the tier | `pa-3/4/5/6/8` → `card.padding` (20) or `paddingCompact` (12) | the point of the standard; per-card values were ad hoc |
| `MerchProductCard` root radius | 12 → 16 | joins the one card radius (concentric: 16 outer / 8 chips) |
| `PlgTrialChip` height | 34 → 32 | joins `chip.height.lg` |
| `MpSourceCloudChip` md height | 22 → 24 | joins `chip.height.md` |
| `MpWizardSteps` step dot | 22 → 20 | joins `chip.height.sm` |
| `MpComingSoonTiles` icon disc | 56 → 48 | 56 is not a scale stop; nearest is 48 |
| `MpKpiCard` sparkline | 96 → 80 | 96 is not a scale stop; nearest is 80 |
| `MpPageHeader` level-2 weight | 650 → 700 | 650 is not on the 5-stop weight scale |
| `MpEmptyState` prominent title | 22 → 24, weight 750 → 700 | 22 and 750 are on no scale |
| `ModuleLandingPage` hover | `translateY(-1px)` removed | P3-2 |
| `ModuleLandingPage` `.child-card` | `min-height: 110px` deleted | grid rows already stretch to equal height |

**Fractional-font mapping.** P1-6 offered a choice for most stops; Phase 2/3 applies one uniform
rule — **round up** — so 10.5→11, 11.5→12, 12.5→13, 13.5→14. This refines P1-6's `10.5→10`
suggestion in favour of a single rule and better legibility. Applied everywhere in one pass.

### Deliberate exemptions (recorded so they are not ambiguous)

- **Chart canvas geometry** in `DvDraftPreview` (svg heights and widths) stays off the spacing
  scale — it is plotting-area size driven by the data, not a spacing decision. Marked in-file.
- **`letter-spacing`** values are a typographic axis with no scale in `tokens.json`; untouched.
- **1px hairlines, 2px underlines and focus-ring spreads** are geometry, not spacing; untouched.

### Stories

Every touched component's stories were rewritten to the template — `Default` → `Variants` →
`Sizes` → `States` → scenarios → `DarkMode` — with existing scenario stories and per-story dark
clones kept, per the brief. `Sizes` is omitted where a component genuinely has no size axis
(e.g. `MpEmptyState` fills its container); each such story says so rather than being left absent
without explanation. A shared `src/stories/storyTemplate.ts` provides the grid render helper so
~30 files do not paste the same wrapper — this overlaps P5-5 (shared decorators) and closes part
of it early.

**Story gap found and fixed:** `ModuleLandingPage`'s `InkDaVinciCard` story had no `ctaTo` in its
fixture, so the ink panel's CTA button had never rendered in any screenshot of that story. The
fixture now carries `headline`, `ctaLabel` and `ctaTo`.

### Follow-ups this opens

- **P4-1 should adopt `component.card.*`** rather than defining a second widget inset pair. The
  20px value was chosen to match what the widget family already uses.
- `.gap-2` / `.gap-3` shims in `global.scss:389` duplicate Vuetify's `ga-*` utilities — 352 uses
  of `gap-N` against 182 of `ga-N`. Two mechanisms for one property; on no phase list. The
  molecules touched here were moved to `ga-*`, but the shim and its other consumers remain.
- `component.field.*` is applied in `settings-form.scss` and consumed by the settings `.stack`.
  Drawer and dialog form bodies (`MpFormDrawer`) still space their fields ad hoc — Phase 4.

---

## Phase 4 changelog — 2026-08-28

Per CLAUDE.md → "Log every rename or breaking change in the session changelog". Marobase has
zero consumers, so these are renames and deletions, not deprecations — no compatibility aliases
were kept. In-repo call sites were swept in the same pass; `npm run build` and
`npm run build-storybook` both pass.

### Tokens added

All under `component.*` / `layout.*` in `tokens.json`, because each one is a design decision
that was previously being made ad hoc in component files.

| Group | Tokens | Resolves to |
|---|---|---|
| `component.table` | `rowMinHeight` · `headerMinHeight` · `cellPaddingBlock` · `cellPaddingInline` · `cellPaddingInlineCompact` · `headerPaddingBlock` | 48 · `{component.control.height}` (40) · 14 · 16 · 8 · 8 |
| `component.dialog` | `padding` · `paddingCompact` · `gap` · `footerGap` · `width.{sm,md,lg}` | 20 · 16 · 16 · 8 · 440 / 640 / 880 |
| `component.toolbar` | `minHeight` · `searchWidth` · `searchMinWidth` | 64 · 300px · 240px |
| `component.nav` | `itemRadius` · `groupGap` · `activeBarInset` | `{radius.8}` · 16 · 6 |
| `component.widget` | `actionSize` · `actionGap` · `actionInset` | 32 · 2 · 12 |
| `layout` | `sectionRailWidth` | 260px |

**Why `component.table.headerMinHeight` is 40 and not 48.** The header's height was never
decided — it fell out of Vuetify's own `--v-table-header-height`. Putting it on
`component.control.height` makes a table header, a button, a form field, a list row and a nav
item share one baseline, and gives a table a label band that is tighter than its data rows.

**Why there is no `component.widget` inset pair.** P4-1 asked for one, but the Phase 3
follow-up asked P4-1 to adopt `component.card.*` instead — 20px was chosen there *because* this
family already used it. Defining a widget pair would have re-created the second scale Phase 1
spent its effort merging. `component.widget.*` therefore holds only the action-overlay geometry
that P4-2's magic numbers were hand-derived from.

**Why `component.nav` is only three tokens.** Nav item height, block/inline padding and gap all
come from the existing `component.listItem.*`. `nav` adds only what a row primitive has no
opinion about: the item's corner, the gap between groups, and how far the active accent bar is
held off the row's ends.

### Components added

- **`MpDialog`** (`src/components/MpDialog.vue`) — the one modal shell, and the dialog analogue
  of `MpFormDrawer`. Eight components built dialogs from a raw `v-dialog` +
  `v-card-title/text/actions` at five different rhythms, while CLAUDE.md already said "never raw
  `v-dialog`" — there was simply nothing to compose. Props `title` · `subtitle?` · `eyebrow?` ·
  `icon?` · `tone?` · `size?` · `fullscreen?` · `persistent?`; slots default / `#lead` /
  `#headerActions` / `#footer`. `eyebrow` and `#lead` deliberately reuse `MpPageHeader`'s and
  `MpListRow`'s existing names rather than inventing a third vocabulary.

### Components deleted

- **`SettingsSidebar.vue`** (+ its story) — a near-verbatim reimplementation of `MpSectionRail`:
  same 260px width, same title + search + grouped `router-link`s, same active accent bar, same
  900/640px breakpoints, differing only in item height (7px block padding vs 8). The rail
  already carried `title` and `searchable` for exactly this "Settings flavor", and Retail and
  Merchandising were already using it. `SettingsLayout.vue` (its one consumer) now composes the
  rail via a new `settingsRailGroups()` adapter in `settingsMenu.ts`.

### Components restructured

- **Nine dialogs now compose `MpDialog`**: `MpConfirmDialog`, `MpMoveToFolderDialog`,
  `DashboardFormDialog`, `AddSectionDialog`, `PlgTalkToSalesDialog`, `Plg3dsDialog`,
  `DvExpandDialog`, `DvRefineDialog` and `MpBuilderPreviewDialog` (fullscreen). Each lost its
  hand-rolled header/body/footer CSS.
- **`AddSectionDialog`** — its two repeating row types became `MpListRow` (P4-6).
- **`MpFormDrawer`** — joined the same `component.dialog.*` rhythm; its body is now a flex
  column on `component.dialog.gap`, which closes the Phase 3 follow-up "drawer and dialog form
  bodies still space their fields ad hoc". `MpManageFoldersDrawer` inherits this for free.

### Deliberate visual changes

Everything else kept its rendered value. These did not:

| Where | Change | Why |
|---|---|---|
| App-bar controls (search, create, utilities, assistant pill, user avatar, theme track) | 36 → 40 | 36 is on no scale stop; every control in the bar is `component.control.height` now, which also makes the app-bar search and the table-toolbar search the same height for the first time |
| App-bar theme segment | 36 track / 30 thumbs → 40 / 32 | 40 = 32 + 4 padding either side; all three on scale stops |
| App-bar menu panels | radius 14 → 12 | 14 is on no scale; menus are `component.menu.radius` |
| `AppSidebar` / `App.vue` widths | 240 / 64 → 248 / 72 | adopts `layout.sidebarWidth` / `sidebarRailWidth`, which P1-4 deferred to P4-7; the tokens and CLAUDE.md already documented 248 / 72 while nothing rendered them |
| Nav item block padding | 10 (`AppSidebar`) / 7 (`SettingsSidebar`) → 8 | one `component.listItem.paddingBlock` across every rail |
| `MpSectionRail` item radius | 6 → 8 | joins the chips-and-menu-items step of the concentric scale |
| `MpSectionRail` / rail search height | 34 → 40 | a search field is a control |
| Table header row (no select column) | 48 → 40 | see "Why headerMinHeight is 40" above |
| Table header padding-block | `5px !important` → 8 | 5 is on no scale stop |
| Table `td:first-child` weight | 550 → `medium` (500) | 550 is on no stop of the 5-step scale; matched to `MpListRow`'s title weight so a table's identity cell and a list row's title read the same |
| `MpTableSkeleton` inline inset | 20 (card) → 16 (table) | it now matches the table it stands in for; it was 4px wider |
| `MpFormDrawer` footer | `py-4` (16) → 20 | one inset on all three bands |
| `MpFormDrawer` title | 17 → 18 | 17 is on no scale stop (round-up rule) |
| `DashboardKpiWidget` inset | `14px 16px 12px` → 12 uniform | the dense tier, stated once from the scale |
| `DashboardKpiWidget` Da Vinci chip | h18 / 10px / `0 7px` → h20 / 11px / `0 8px` | joins the shared chip ramp, matching the copy in `DashboardWidgetCard` |
| `DashboardWidgetCard` empty-state disc | 44 → 40 | 44 is on no scale stop |
| Active nav weight (`AppSidebar`) | 650 → `semibold` (600) | 650 is on no stop; 600 is what `MpSectionRail`'s active row already used |

### Deliberate exemptions (recorded so they are not ambiguous)

Extending the Phase 2/3 list, and each marked in the file it applies to:

- **`StorefrontPreview.vue` in full (P4-8)** — it draws a simulated *merchant's* storefront, not
  Marobase chrome. Its px values are the thing being previewed; forcing the Marobase scale onto
  them would make the preview less honest, not more consistent. The builder chrome around it
  (`StoreEditorSidebar`, `AddSectionDialog`, `ThemeDaVinciPanel`) is fully tokenized — the line
  is drawn at the preview frame.
- **Orb canvas geometry** in `DvOrbitVoiceSurface` — wave-bar dimensions, the 2.5px stroke,
  glyph baseline nudges. Same grounds as the chart canvases.
- **`AddSectionDialog`'s schematic mini-mocks** — miniature illustrations of storefront layouts,
  not spacing.
- **Panel and popover *measures*** — a menu card's 280px width, a scroll cap of 380px, a
  truncation measure of 160px. These size a surface to its content; they are not steps on the
  spacing rhythm, and the same distinction already licensed `component.state.measure`.
- **The app bar's mobile full-screen search** is the one `v-dialog` that does **not** compose
  `MpDialog`: its header *is* the search field rather than a title bar, so the shell's header
  contract does not fit it. Recorded in the file.

### Stories

Every Phase 4 component's stories were brought to the template — `Default` → `Variants` →
`Sizes` → `States` → **one realistic composed example** → existing scenarios → `DarkMode` — with
existing scenario stories and per-story dark clones kept, per the brief. Where an axis genuinely
does not exist the story says so and explains what stands in for it, rather than being absent
without explanation (e.g. most of these components have no `size` prop, and their `Sizes` story
demonstrates the token that governs their one sizing decision instead).

**New `src/stories/fixtures.ts`** — shared realistic rows (orders, campaigns, activity, folders)
for the composed examples, so ~45 story files do not each invent a different-looking product.
Same rationale as `storyTemplate.ts`; it overlaps P5-5 and closes part of it early.

Notable composed examples: `MpDataTableToolbar/InContextSalesOrdersTable` (the full documented
Data Table Pattern on real orders), `MpTableSkeleton/InContextLoadingAnOrdersTable` (the
skeleton directly above the table it stands in for, so the alignment fix is checkable),
`MpSectionRail/InContextSettingsWorkspace` (the flavor that replaced `SettingsSidebar`), and
`AppBar` / `AppSidebar` `InContextAppShell`.

`src/stories/DataTablePattern.stories.ts` documents the new `component.table.*` geometry,
including that the height tokens are **floors, not caps** — a row whose tallest cell holds a
real control still grows past them.

### Corrections to the plan, found while doing the work

- **The table header was not ~22px.** The plan predicted the header row would go from ~22px to
  40. Measured, it was already 48 (Vuetify's own `--v-table-header-height`), because the header
  content element carries its own height — the `5px` padding was never what set the row. The
  real change is 48 → 40 on tables without a selection column, and no change (~52) on tables
  with one, where the checkbox drives the row past the floor. Corrected in `global.scss` and in
  the pattern story rather than left overstated.
- **`AppSidebar`'s nav-item `padding-inline` was silently losing** to Vuetify's
  `.v-list-item--density-compact…{padding-inline:16px}` — a (0,3,0) tie decided by source order,
  exactly the trap `global.scss`'s table-padding comment documents. It is stated on a two-class
  descendant now so it wins deterministically. It stays at **16**, not `listItem.paddingInline`
  (12), and that is deliberate: this drawer insets its scroller by 8 and the section rail insets
  its own by 12, so 8 + 16 and 12 + 12 both put the label 24px from the panel edge. Matching the
  raw number would have misaligned them by 4px.
- **`MpOptionCard` was not used for `AddSectionDialog`'s variant tiles**, though the plan
  considered it. Its inset is `card.padding` (20), designed for a full-width wizard tile; in a
  120px thumbnail that leaves ~80px of content. Adding a `density` axis to `MpOptionCard` would
  have meant reopening a component Phase 2 closed, so the tiles were tokenized in place and the
  reason recorded in the file.
- **Storybook's indexer caches partial reads.** Writing ~45 story files in quick succession left
  the running dev server reporting "Could not parse import/exports with acorn" on files that
  `esbuild` and `vue-tsc` both parse cleanly. A restart cleared it; `npm run build-storybook`
  indexes all 953 entries without error. Worth knowing before chasing a phantom syntax error.

### Follow-ups this opens

- **`MpBuilderShell`** (17 builders) was not in any Phase 4 finding and still carries its own
  chrome geometry. It is the last large untokenized shell component.
- The `--r-*` alias layer (`--r-pill`, `--r-chip`, `--r-card`, `--r-section`) is still an extra
  hop in front of the radius tokens; several Phase 4 files now use the `--mp-*` token directly
  while their neighbours use the alias. Collapsing the layer remains a Phase 5 candidate.
- `component.dialog.width.*` currently has three stops. `MpBuilderPreviewDialog` bypasses them
  via `fullscreen`; if a fourth measure appears, that is a signal the ramp is wrong rather than
  a reason to add a stop.

---

## Phase 5 changelog — 2026-08-28

Per CLAUDE.md → "Log every rename or breaking change in the session changelog". Marobase has zero
consumers, so these are renames and deletions, not deprecations. `npm run build-storybook` indexes
all entries cleanly and `npm run build` passes.

### The hierarchy decision

The stated rule was four buckets — `Foundations / Atoms / Molecules / Patterns`. **A fifth,
`Product/`, was added.** 77 of the 123 stories are feature surfaces (Da Vinci 26, Dashboards 28,
Marketing 9, Sales Channels 5, RBAC 4, PLG 4, Merchandising 1) that are not reusable design-system
patterns; filing them under `Patterns/` would have buried the 10 that are, and calling them patterns
would have been untrue. `Product/` reads as "reference, not API". Recorded in `CLAUDE.md` → Story
hierarchy, which now also states the tiering rule the mapping was derived from.

The rule, applied to the real import graph (`MpErrorState → MpEmptyState → MpIllustration`;
`MpConfirmDialog` / `MpMoveToFolderDialog` / `MpBuilderPreviewDialog → MpDialog`;
`MpManageFoldersDrawer → MpFormDrawer + MpConfirmDialog`; `MpDataTableToolbar → MpFormDrawer`):

> **Atom** — a single control or mark: no internal regions, no `Mp*` dependency.
> **Molecule** — has internal regions, or composes another `Mp*`.
> **Pattern** — a reusable multi-component composition or app shell.
> **Product** — a surface specific to one Maropost feature area.

### Story title renames

All 123 story `title:`s were rewritten; 113 changed. The 10 unchanged are `Introduction`, the seven
`Foundations/*` pages, `Patterns/Data Table` and `Patterns/Layering`.

| Was | Now | Count |
|---|---|---|
| `Data Display/{MpStatusChip, MpSourceCloudChip, MpListRow, MpUsageMeter}` | `Atoms/…` | 4 |
| `Forms/MpStatusToggle` · `Feedback/{MpIllustration, MpTableSkeleton}` | `Atoms/…` | 3 |
| `Navigation/{MpFilterTabs, MpWizardSteps}` · `Layout/MpSectionHeader` | `Atoms/…` | 3 |
| `Layout/MpPageHeader` · `Data Display/{MpKpiCard, MpFolderSelect, MpDateRangeSelect, MpDataTableToolbar}` | `Molecules/…` | 5 |
| `Feedback/{MpEmptyState, MpErrorState, MpComingSoonTiles, MpFloatingBulkBar, MpToastStack}` | `Molecules/…` | 5 |
| `Forms/{MpOptionCard, MpMoveToFolderDialog, MpManageFoldersDrawer}` | `Molecules/…` | 3 |
| `Overlays/{MpDialog, MpConfirmDialog, MpFormDrawer, MpRowActionsMenu}` · `Navigation/MpSectionRail` | `Molecules/…` | 5 |
| `Forms/Form Fields` | `Patterns/Form Fields` | 1 |
| `Patterns/ModuleLandingPage` | `Patterns/Module Landing Page` | 1 |
| `Layout/{AppBar, AppSidebar}` | `Patterns/App Shell/…` | 2 |
| `Layout/MpBuilderShell` · `Overlays/MpBuilderPreviewDialog` | `Patterns/Builder Shell/…` | 2 |
| `Settings/{SettingsSection, SettingsPlaceholder}` | `Patterns/Settings/…` | 2 |
| **`AI/MpDaVinciBot`** + `Copilot/*` + `Copilot/Voice/*` | `Product/Da Vinci/…` (+ `/Voice/…`) | 26 |
| `Dashboards/*` (+ `Widgets/`, `Wizard/`, `Dotted/`) | `Product/Dashboards/…` | 28 |
| `Marketing/Journey*` | `Product/Marketing/Journeys/…` | 3 |
| `Marketing/Landing*` | `Product/Marketing/Landing Pages/…` | 6 |
| `Merchandising/*` · `PLG/*` · `RBAC/*` · `Sales Channels/*` | `Product/…` (shape unchanged) | 14 |

`Patterns/Settings/SettingsSection` and `…/SettingsPlaceholder` stayed out of `Product/`
deliberately: they are page-composition scaffolding used across many settings screens, not a
feature surface.

### Files added

- **`src/stories/Introduction.mdx`** — replaces `Introduction.stories.ts`, whose entire body was one
  `docs.description.component` string. Covers what Marobase is in three sentences, the sidebar map,
  the token scale at a glance, local setup, the conventions this Storybook assumes, and a
  **placeholder** Figma library link (with the warning that the first `tokens:push-figma` will orphan
  the existing Design Kit bindings — a Phase 1 follow-up that is still open).
- **`src/stories/Foundation/Overview.mdx`** — the single at-a-glance foundations page. Spacing bars,
  radius specimens and colour swatches, all rendered from `tokensByPrefix()` against
  `design-tokens/generated/tokens.ts`, so a bar's width and a swatch's fill **are** the token values.
  It reuses the existing `foundationTokens.ts` helper rather than duplicating the seven deep pages.
- **`src/stories/decorators.ts`** — shared story frames, sibling to `storyTemplate.ts` and
  `fixtures.ts`. Exports a named `measure` scale (`narrow` · `compact` · `drawer` · `dialog` ·
  `section` · `wide`, resolving to tokens where one exists), plus `constrain()`, `surfaceFrame()`,
  `railFrame()` and `sidebarSkin`.
- **`.storybook/main.ts`** now globs `../src/**/*.mdx`. No new dependencies — `@mdx-js/react`,
  `react`, `react-dom` and `@storybook/react-dom-shim` were already installed.

### Files deleted

- **`src/stories/Introduction.stories.ts`** — superseded by the MDX page.
- **`src/stories/storybookTheme.ts`** — `darkModeGlobals` lost all 61 consumers with P5-3, and
  `lightModeGlobals` / `accentGlobals` had never had any.

### Story exports removed

**72 `DarkMode*` clones across 65 files** (831 exports → 756). Every one was a globals clone —
`globals: darkModeGlobals` or `globals: { theme: 'dark' }` spread over an existing story — so no
scenario coverage was lost, only sidebar duplication. The global Theme toolbar renders any story in
either theme.

### Docs coverage

| | Before | After |
|---|---|---|
| Files with `tags: ['autodocs']` | 122 / 123 | **123 / 123** |
| Files with `docs.description.component` | 123 | 123 |
| Components with `argTypes` | 93 (19 real components had none) | **105** — every component that has props |
| `argTypes` props with a `description` | ~215 of 299 | **all of them** (84 written this phase) |

`MenuPreviewCard` was the one story file with no `autodocs` tag, so it had never produced a Docs
page at all. Now tagged.

**The seven propless components** — `MpToastStack`, `DvToastStack`, `DvDocsAssistant`,
`WidgetLibraryStep`, `AppBar`, `PlgTrialBanner`, `PlgTrialChip` — take no props; they read a store or
composable. Rather than fabricate `argTypes` for them, each Docs page now carries a **Controls**
section naming exactly what drives it (`useToast()`, `useDaVinciToasts()`,
`useDesignSystemKnowledge()`, the emit pair, the seven app-bar stores, `usePlgStore()`), so an empty
Controls panel reads as a decision rather than an omission.

### Deliberate visual changes

Everything else kept its rendered value. These did not:

| Where | Change | Why |
|---|---|---|
| `DashboardTabsWidget` / `DashboardMetricExplorerWidget` story frames | `border-radius: 18px` → `component.card.radius` (16) | 18 is on no stop of the 4/8/10/12/16/20 scale |
| `MpSectionRail` story frame | radius 8 → 16 | it frames an outer surface, not a chip |
| `ThemeDaVinciPanel` story frame | radius 12 → 16, `outline-variant` → `--border-subtle` | same, and it now uses the same border token as every other frame |
| `DashboardGrid` (3 stories) | `layout: 'fullscreen'` → `canvas: 'full'` | the parameter they wanted; `layout` merely restated the global and did nothing |

### Corrections to the plan, found while doing the work

- **A naive `` `,\n `` regex is not a safe anchor for the end of a `docs.description.component`
  template literal.** These descriptions contain escaped backticks in inline code spans, and a
  non-greedy match stops at the first `` \`, `` at end of line — inside a code span — splicing text
  into the middle of the description. It corrupted `DvToastStack` and `PlgTrialChip` before it was
  caught. Walk forward to the first backtick **not preceded by a backslash** instead.
- **`esbuild.transformSync` over every story file is a much cheaper gate than `build-storybook`**
  for the bulk-edit passes — it catches every syntax error in about a second, and both files above
  failed it immediately. Reserve the full build for the final check.
- **The 43 inline `max-width` clamps were not a mechanical swap.** They run to 30 distinct pixel
  values (220 · 240 · 300 · 320 · 340 · 360 · 380 · 420 · 460 · 480 · 520 · 560 · 600 · 620 · 640 ·
  700 · 720 · 880 · 900 · 960 · 1180 · 1240 …). Only four coincide with a named measure; snapping
  the rest would have resized carefully-sized specimens for tidiness. Left in place, and P5-5 is
  recorded as partially closed rather than claimed.
- **`AppBar` and `AppSidebar` carried a `SidebarSkin` type each** used only by their local
  decorators. Both are gone with the move to the shared `sidebarSkin` decorator; the skin is read
  from `parameters.sidebarSkin` as a plain string.

### Components flagged as too rough to show

Not deleted, not excluded from the build — listed so the call can be made deliberately. Ranked by
raw-px declarations in `<style>` blocks (the metric Phases 1–4 used), excluding the four categories
already exempt by recorded decision (`StorefrontPreview` in full per P4-8, `AddSectionDialog`'s
schematic mini-mocks, chart and orb canvas geometry, hairlines and focus rings).

| Component | Raw px | Note |
|---|---|---|
| `marketing/landing/LandingBlockView.vue` | 29 | Largest untokenized component outside the exempt set |
| `rbac/RolePicker.vue` | 20 | |
| `rbac/PermissionMatrix.vue` | 13 | |
| `rbac/UserAccessDrawer.vue` | 11 | |
| `marketing/JourneyFlowColumn.vue` | 11 | |
| `copilot/DvToastStack.vue` | 10 | |
| `marketing/landing/LandingBlockSettings.vue` | 7 | |
| `marketing/landing/LandingLayersPanel.vue` | 6 | |
| `copilot/DvDocsAssistant.vue` | 6 | |
| `marketing/JourneyMiniPreview.vue` | 5 | |
| `rbac/InviteUsersDrawer.vue` | 4 | |
| `MpToastStack.vue` | 4 | Design-system tier — the only `Mp*` on this list besides the shell |
| `MpBuilderShell.vue` | 4 | The last large untokenized shell; already a Phase 4 follow-up |
| `dashboards/dotted/DtRingDonut.vue` | 2 | **Dead**: no story, no consumer (P5-4) |

The whole `Product/Marketing` and `Product/RBAC` groups are the weak spots — every Landing Pages and
RBAC component is on this list. They were never in a Phase 1–4 finding, so they have not had a
tokenization pass.

### Follow-ups this opens

- The `Product/` bucket is a **hierarchy** decision, not a quality one. Nothing in it has been
  through a Phase 1–4 sweep, and the flagged list above is drawn almost entirely from it. A "Phase 6
  — Product tier" would be the honest next pass.
- `src/stories/decorators.ts` exists but is consumed by only 6 files. The `measure` scale needs
  either adoption across the 43 clamp sites or a decision that story-canvas widths stay ad hoc.
- The `--r-*` alias layer (`--r-pill`, `--r-chip`, `--r-card`, `--r-section`) is still an extra hop
  in front of the radius tokens — carried over unresolved from the Phase 4 follow-ups.

---

## Phase 5.5 changelog — 2026-08-28

Per CLAUDE.md → "Log every rename or breaking change in the session changelog". Marobase has zero
consumers, so these are changes, not deprecations. `npm run build`, `npm run type-check`,
`npm run build-storybook` and `npm run contrast:check` all pass.

### The naming convention this settles

**`on<Surface>`** — Material-style, and the convention `tokens.json` already used
(`onPrimary`, `onSurfaceVariant`, `on*Container`, `accent.*.onAccent`). Phase 5.5 extends it to the
surface ladder rather than inventing a second vocabulary such as `text-on-*`. Every token that
*hosts* text, an icon or a border now has a declared partner, and the partnership is machine-checked.

### Tokens added

| Group | Tokens | Why |
|---|---|---|
| `color.{light,dark}` | `onSurface` · `onSurfaceMuted` | the declared ink for the whole surface ladder |
| `color.light` | `textSecondary` · `textDisabled` · `iconPrimary` · `iconSecondary` · `iconDisabled` · `surfaceRaised` · `surfaceSunken` · `interactiveDefault` · `interactiveHover` · `interactiveActive` · `interactiveDisabled` | mirrors the dark set so the alias layer is a 1:1 map |
| `color.light` | `navSurfaceGray` · `navIconStudio` | from `shell-variants.css` / `sidebar-gray.css` |
| `color.{light,dark}.cloud.*` | 6 clouds × `accent`/`text` (+ retail `link`/`linkHover`) | from `source-cloud-colors.css` |
| `color.{light,dark}.dv.*` | accent/ink/gradient/orb/ring + a 22-value `orbit.*` sub-palette + `fogTint` | from `dv-tokens.css` / `dv-diffusion.css` |
| `color.chart` | `heatmapInk` · `heatmapInkStrong` | theme-independent, because the fill they sit on is |
| `shadow` | `dvOrbitMic` · `dvOrbitInput` (+ `shadow.dark.*`) | from `dv-tokens.css` |
| `$contrastPairs` | 241-entry manifest | the pairing contract, read by `check-contrast.mjs` |

### Aliases added (`mp-theme-aliases.css`, both themes)

`--on-surface` · `--on-surface-muted` · `--on-pos` · `--on-neg` · `--warn` · `--warn-soft` ·
`--warn-ink` · `--on-warn`. The `--warn` trio's absence is why `retail-widgets.scss` hardcoded its
amber: `--pos` and `--neg` existed and warning did not.

### Deliberate value changes

Everything else kept its rendered value. These did not — each is a contrast fix, and each keeps its
hue:

| Token | Was → Now | Why |
|---|---|---|
| `light.aiAccent.gradientTo` | `#0E8FA8` → `#0B7E95` | its own `$description` claimed 4.6:1 with `onAccent`; measured 3.81:1. Now 4.74:1 |
| `chart.light.axisLabel` | `α 0.55` → `α 0.65` | axis labels are text: 3.95:1 → 5.49:1 |
| `light.moduleTile.amber.accent` | `#f59e0b` → `#d97706` | icon glyph at 2.15:1 → 3.19:1 |
| `sidebar.textMuted` | `#737373` → `#5f5f5f` | 4.16:1 → 5.60:1 |
| `sidebar.textFaint` | `rgba(115,115,115,0.62)` → `#6b6b6b` | 2.23:1 → 4.68:1; "faint" is still text |
| `light.dv.orbit.mist` | `#8499AF` → `#5F7285` | colours 12–13px hint/message/echo text: 2.73:1 → 4.62:1 |
| `light.dv.orbit.muted` | `#94A3B8` → `#78899F` | orb dim/error mark: 2.34:1 → 3.26:1 |
| `dark.dv.orbit.muted` | `#64748B` → `#71829A` | same, dark: 2.90:1 → 3.53:1 |
| `light.dv.orbit.blue` | `#1B9FE0` → `#1A96D3` | typing caret + chip hover border: 2.76:1 → 3.08:1 |
| `light.outline` | `#d4d4d4` → `#8a8a8a` | P5.5-12: outlined-field boundary, 1.37:1 → 3.19:1 on canvas |
| `dark.borderStrong` | `#4D535B` → `#7C848F` | P5.5-12: same, 1.54:1 → 3.17:1 on surfaceOverlay |

### What the checker deliberately does not enforce

Recorded so the exemptions are not ambiguous, extending the Phase 2–4 exemption list:

- **`decorative`** — hairlines and dividers (`border`, `borderSubtle`, `outlineVariant`,
  `tooltipBorder`, `inkPanel.border`, `aiAccent.border`, `sidebar.border`). WCAG 1.4.11 scopes
  non-text contrast to what is *required to identify a component or state* and to *essential*
  graphics; a separator repeating structure that layout and spacing already convey is neither.
  Measured and printed, never failed.
- **`disabled`** — 1.4.3 exempts disabled controls.
- **`controlBoundary`** — **enforced** (3:1). It was introduced as a report-only FLAG level for
  `outline`; once the design owner approved raising it (P5.5-12) the level was promoted to enforced
  so the fix cannot regress, and the `FLAGGED` set in `check-contrast.mjs` is now empty. Re-add a
  level there only for a pair that is genuinely a pending design decision.
- **Chart series ramps, brand gradients, orb canvas colour** — data-viz and brand colour, not text
  or essential UI. The Da Vinci gradient is checked at 3:1 rather than 4.5:1 because its verified
  consumers host an icon and the orb mark, never body text. Chart axis/legend/tooltip pairs *are*
  checked: they carry text.
- **Mask-image `#000` stops** (`dv-diffusion.css`, `DvOrbitOrb`) — in a mask, black is opacity, not
  colour. Marked in-file.
- **Merchant brand fixtures** in `StorefrontPreview`, `LandingPageStylePanel` and
  `LandingBlockSettings` stories — the merchant's own colours are the *content* being previewed.
  Same line Phase 4 drew for `StorefrontPreview` (P4-8); now annotated in each story file.
- **`.storybook/theme.ts`** — 16 hex values for the Storybook *manager* chrome (sidebar, toolbar).
  Not product UI, and Storybook's manager takes a static theme object, not CSS vars. It stays light
  even when the canvas is dark; cosmetic, and noted rather than changed.

### Corrections to the plan, found while doing the work

- **The Storybook fix was one line, not a stylesheet.** The plan expected to pair colours on
  `.mp-story-canvas`. That helps, but the actual root cause was structural: `<v-app>` sat *outside*
  the `<v-theme-provider>`, so `global.scss`'s `.v-application { color: … }` resolved against the
  light theme and inherited downward. `<v-app :theme>` fixes it at the source and additionally makes
  `.v-application.v-theme--maropostDark`-qualified selectors match in Storybook the way they do in
  the app — which `source-cloud-colors.css` had been silently relying on the `[data-theme]` half of
  its selector to survive.
- **The heatmap needed a luminance function, not a token swap.** The plan proposed theme-scoped ink
  tokens. But `tintHex()` mixes toward white in *both* themes, so the fill is light regardless of
  theme and any theme-following ink is wrong by construction. Choosing the ink from the fill's own
  luminance (`readableInkOn`) is the only form that holds across the palette presets a user can
  switch to with `?chart=`.
- **Migrating a palette is a contrast audit.** Moving the Orbit values into `$contrastPairs` exposed
  6 failures (P5.5-13) that no amount of reading the CSS would have surfaced, because nothing had
  ever computed a ratio for them. The migration was scoped as bookkeeping and paid for itself.
- **`--warn` was the real bug behind `retail-widgets.scss`.** The hardcoded amber looked like
  laziness; it was a missing token. `--pos` and `--neg` existed, warning did not, so the one variant
  that needed it had nowhere to go.
- **`color.sidebar.*` has no light-theme consumer.** `--mp-color-sidebar-*` is defined only in the
  dark block of `mp-theme-aliases.css`; in light theme `AppSidebar` falls through to its
  `var(…, --surface-primary)` defaults and the skins own the appearance. Its two text failures were
  fixed anyway — the group is live the moment anything binds it — but nothing rendered them today.

### Follow-ups this opens

- **`src/views/**` was out of scope and holds ~420 colour literals**, 187 of them in
  `PosPreview.vue` alone. `src/components` and `src/styles` are now clean (the 22 remaining matches
  are prose in comments plus the 7 documented mask stops). A views pass is the honest next step and
  pairs naturally with the "Phase 6 — Product tier" already proposed.
- **`npm run contrast:check` is not wired into anything.** The repo has no test runner and no CI, so
  the checker and `addon-a11y`'s `test: 'todo'` are both manual gates today.
- **`scripts/ui-visibility-audit.mjs` still does not scan `src/stories` or `.storybook`**, and its
  `contrast:hardcoded-color` rule counts hex values inside comments — which is why its "remaining"
  number reads higher than the real one.

---

## Phase 6 changelog — 2026-08-28

Per CLAUDE.md → "Log every rename or breaking change in the session changelog". Marobase has zero
consumers, so these are renames and deletions, not deprecations — no compatibility aliases were
kept. In-repo call sites were swept in the same pass. `npm run build`, `npm run type-check`,
`npm run build-storybook` and `npm run contrast:check` all pass.

### Tokens added

| Group | Tokens | Resolves to |
|---|---|---|
| `component.dialog` | `headerGap` · `headerMinHeight` | `{space.8}` · 88px |
| `component.drawer` | `width.{sm,md,lg}` | 440 / 480 / 640 |
| `component.field` | `sectionGap` · `boxPadding` | `{space.24}` · `{space.2}` |
| `lineHeight` | `snug` · `compact` | 1.3 · 1.4 |
| `shadow` | `scrollUp` (+ `shadow.dark.scrollUp`) | `shadow.sm` mirrored upward |
| `layout` | `breakpointCompact` | 640px |
| `color.{light,dark}` | `buttonDisabled` · `onButtonDisabled` | `{interactiveDisabled}` · `#828282` / `#8A9199` |
| `$contrastPairs` | 4 entries | disabled button fill and overlay surface, both themes, at `ui` (3:1) |

`layout.drawerWidth` was an orphan (declared 480, consumed by nothing — `MpFormDrawer` hardcoded
the number). It is now an alias for `component.drawer.width.md`.

**Why `headerMinHeight` is 88 and not a scale stop.** It is a measure, like the dialog widths and
`state.minHeight`, not a step on the spacing rhythm: it is the height a title-plus-subtitle header
actually needs (20 padding × 2 + a 20.8px title + 2 + an 18.2px subtitle), rounded up to the 4px
grid. Confirmed by measurement in `SideBySideRegression` before anything downstream depended on it.

**Why `field.boxPadding` exists.** `component.control.height` says 40, but every field paints a
44px box, because `settings-form.scss` adds 2px of padding inside the outline. That 2px was a raw
literal, and it is the exact offset anything aligning to a field's box needs — the trailing action
button in `MpFormGrid` derives its vertical offset from it rather than hardcoding 2.

### API renames

| Component | Was | Now |
|---|---|---|
| `MpFormDrawer` | `width: number` (default 480) | `size: 'sm' \| 'md' \| 'lg'` (default `md`) — **breaking** |
| `MpDialog` | — | new `flush`, `guarded` props · new `close` emit · new `#footerStart` slot |
| `MpFormDrawer` | — | new `#footerStart` slot |

### Components added

- **`MpFormGrid`** — the one form layout container. `cols: 1 | 2`, plus the `mp-form-grid__full`
  and `mp-form-grid__trailing` child classes.
- **`MpFormSection`** — the one in-form section heading.
- **`MpFormField`** — label / hint / error / aria for composite controls only.
- **`useScrollEdges`** (`src/composables/`) — the scroll-edge state both shells read.

### Components deleted

None. The dead `.mp-field-label` **class** in `settings-form.scss` was deleted (zero consumers
since it was written; `MpFormField` is the job it described).

### Deliberate visual changes

Everything else kept its rendered value. These did not:

| Where | Change | Why |
|---|---|---|
| **Field rhythm, everywhere** | field-level `mb-*` deleted; the container's gap is the whole distance | 592 margins were stacking on top of a shell or grid gap, rendering 24–40px where 16 was intended. **This is the point of the phase** — the tighter spacing is correct, not a regression to undo |
| Overlay header height | 72 / 87 / 109 → 88 / 88 / grows | one floor, so a confirm and a form modal start their body in the same place. 103 `MpConfirmDialog` call sites get a ~16px taller header |
| `MpFormDrawer` title | 18 → 16 | one overlay title size |
| Raw-dialog titles | 15 → 16 | same, via the shell |
| Eyebrow tracking | `0.08em` → `letterSpacing.eyebrow` (0.06em) | joins the one eyebrow spec |
| Drawer widths | 8 values (420–680) → 440 / 480 / 640 | 560/600 and 680 move to 640; every unset drawer is unchanged |
| `SalesChannelDetail` preview dialog | 1040 → 880 (`lg`) | joins the ramp |
| Expanded-widget dialog (×2) | 1120 → 880 (`lg`, `flush`) | same, and the two files stop being byte-identical copies |
| `RolesPermissionsPage` upsell footer | centred → right-aligned | one footer pattern |
| Multi-chip select chevron | centred in the box → pinned to the first chip row | the reported defect; 25 sites |
| In-field chips | 26 → 24 (`chip.height.md`) | a select with chips is now the same height as one without |
| Prefixed / suffixed fields | 52 → 44 | the affix was padded from a different variable than the input |
| Stacked number input | 81 → 44 | its two steppers were each inheriting the theme's `VBtn min-height: 40` |
| Two-column rows | a hint under one column no longer grows the control beside it | grid `align-items: start` |
| Trailing action buttons | 28px, short of the edge → 40px, on the form's right edge | fills its own track; also a proper tap target |
| Disabled buttons | Vuetify's hardcoded 26% alphas → the `buttonDisabled` token pair | ~2.1:1 → ≥3:1 against the modal surface |
| Selection controls | raw Vuetify defaults → the field defaults | a checkbox group and the fields above it now share one rhythm |

### Deliberate exemptions (recorded so they are not ambiguous)

- **`AppBar.vue:782`'s mobile full-screen search** stays a raw `v-dialog`. Its header *is* the
  search field rather than a title bar, so the shell's header contract does not fit. It is the only
  one, and the grep gate is written to allow exactly it.
- **Toolbar searches, table-cell editors and chat composers** keep `placeholder` + `aria-label`
  instead of a floating label, and keep their deliberate `hide-details`. A floating label would
  break the pill geometry `MpDataTableToolbar` pins, and a details row would grow every table row.
  Each site carries a one-line comment saying it is chrome, not a form field.
- **`MpFormDrawer` did not gain `eyebrow` / `icon` / `lead` / `tone` / `headerActions`.** No drawer
  consumer needs them; adding them "for parity" would be speculative API.
- **The disabled *fill* is not raised to 3:1**, only the label. A disabled button whose fill cleared
  3:1 against the surface would read heavier than an enabled secondary button.
- **Demo and presentation canvases** (`Deck/`, `Showcase/`, `Reel/`, `ChartLab/`, `EvilDashboard/`,
  `ShadcnDashboard/`, `DesignSystem/`) were not swept. Their raw Vuetify fields are the *subject* of
  before/after comparisons.
- **`PosPreview.vue`'s two dialogs were converted; the rest of the file was not.** It simulates a
  merchant POS UI, which is the same line P4-8 drew for `StorefrontPreview` — but a dialog is
  Marobase chrome even inside a simulation. Worth a formal exemption note like P4-8's.
- **The 736 remaining `mb-*` / `mt-*` utilities** are card, dashboard and page-shell internals, not
  form fields. A final attribute-aware audit found 9 field-level margins left, all of them chrome
  (a tab strip, a preview-panel select) or in demo canvases.

### Corrections to the plan, found while doing the work

- **`vue-tsc` does not catch a removed prop.** The plan assumed deleting `MpFormDrawer.width` would
  make the codemod compile-forced. It does not: an unknown attribute on a component is a legal
  fall-through attr in Vue, so all 27 `:width="520"` call sites type-checked clean. The sweep had to
  be grep-driven and grep-verified. Same lesson as the Phase 3 note about templates, one level up.
- **`MpConfirmDialog` could not take `Fulfillments.vue`'s confirm.** The old audit listed it as a
  raw confirm to convert, but its body carries a tracking-number field, and `MpConfirmDialog` has no
  body slot — converting it would have silently dropped the field. It is `MpDialog size="sm"` with
  the same two-button footer instead.
- **The Tickets affix hand-patch was not the one this phase deletes.** It looks identical to the
  outlined-affix override that P6-12 removed, but it is on a `variant="plain"` control, which
  Vuetify top-aligns by design and which no app-level outlined rule ever touched. It stays,
  tokenized, with a comment saying why.
- **Chips inside a field are not on the chip ramp by inheritance.** Phase 2 asserted the ramp in
  each chip component's own scoped CSS, so a bare `v-chip` — which is what a select renders for a
  selected value — still gets Vuetify's 26px. Field chrome has to pin it.
- **`!important` is unavoidable for the stacked stepper.** `maropostTheme` applies the `VBtn` ramp
  as an inline `style` attribute, which no stylesheet rule can outrank. Recorded in-file so it does
  not read as sloppiness.
- **A subagent over-reached on `StoreNavigationMenuEditor` and it was reverted.** It had replaced a
  row's three inline actions with a kebab menu because three buttons do not fit
  `mp-form-grid__trailing`'s single track — an interaction change the brief forbade. The bordered
  row, its animation and its three one-click buttons were restored; the Phase 6 fixes landed around
  them, and a comment records why the trailing class is not used there.

### Follow-ups this opens

- **`.settings-grid` / `.settings-field` are now unused by any view** — the settings pages moved to
  `MpFormGrid`. The rules survive only because `FormFields.stories.ts` still demonstrates them.
  Deleting them, and the `.settings-page .stack` rule beside them, is a small clean-up.
- **`docs/overlay-audit/01-overlay-component-audit.md` is stale in a dozen specifics** (it predates
  `MpDialog` and still describes nine components as raw `v-dialog`s). It is a Phase-1 audit
  document, so the honest fix is a dated note at its head rather than a rewrite.
- **`component.dialog.width` and `component.drawer.width` are two ramps at three stops each.** They
  differ only at md and lg. If a fourth stop is ever proposed for either, that is a signal the two
  should merge rather than grow.
- **The 736 non-field margins** are the next spacing pass, and they are concentrated in the Da Vinci
  display cards and `ModuleLandingPage` — the same Product tier the Phase 5 changelog already
  flagged as never having had a tokenization sweep.

---

## Toolbar quick filter — 2026-08-29

### Fixed

- **`MpDataTableToolbar` search text sat ~8px above optical centre.** P4-4 zeroed the input's
  `min-height` and `padding-block` to land the painted box on the 40px control token, but Vuetify's
  `.v-field__field` is `align-items: flex-start` — with no padding left to fake centring, the input
  pinned to the top of the content box while the `center-affix` search icon stayed centred. Fixed by
  stating `align-items: center` on the existing scoped rule rather than restoring padding that would
  only be correct by arithmetic. Measured after: input centre, field centre and icon centre all
  coincide, in both themes.

### API added

- **`MpDataTableToolbar` `quickFilter` + `v-model:quickFilterValue`.** One promoted filter renders
  as a checkbox-menu pill immediately left of search — the position `MpFolderSelect` already
  occupies on foldered lists. The pill reads as the selected option at one selection and as the
  group label with a count badge beyond that. The toolbar owns the menu and its Clear button; the
  consumer owns filtering, the matching `activeFilters` entry and clearing the model, which is the
  contract `activeFilters` already had. First consumer: `AllContacts.vue`, where Status moved out of
  the drawer and became multi-select — one field, one control.
- The **Filter** button now badges `activeFilters` **minus the quick filter's key**. Badging a
  promoted filter there would send people into a drawer that no longer holds it.

### Renames

- Scoped `.mp-column-checkbox` → **`.mp-panel-checkbox`** in `MpDataTableToolbar` — it now styles
  both menus' checkboxes, not just the column list.

### Deliberate visual changes

- **The toolbar menu panels are 12, not 16.** Both panels dropped `rounded="lg"` (which
  `global.scss` forces to `--mp-component-card-radius` with `!important`) for
  `border-radius: var(--mp-component-menu-radius)` on `.mp-toolbar-panel` — the P2-6 menu stop, and
  the same move `MpFolderSelect` already documents. This corrects the existing column menu as well
  as the new one; leaving it would have made the two siblings disagree.

### Follow-ups this opens

- **Contacts search matches nothing by name or email.** `AllContacts.vue` passes `:search` to
  `v-data-table`, which matches against header keys, but the name/email column's key is `contact`
  and no such field exists on `Contact` — so "james" returns no rows. Pre-existing, unrelated to the
  alignment fix, and worth a `customFilter` or a real key.
- **The toolbar's `max-width: 959px` rule never took effect.** It sets
  `justify-content: flex-start` on the control cluster, but the cluster carries Vuetify's
  `justify-end` utility, which is `!important`. Harmless today (right-aligned controls above a
  full-width search read fine), but the rule is dead as written.
### Rollout — 2026-08-29 (same session)

- **The pill leads the control cluster.** It was first placed left of search, where
  `MpFolderSelect` sits; it now sits *before* the Filter button, because it is the cut people
  reach for first. Row order is now pill → Filter → columns → `#actions` → search.
- **Promoted on nine tables.** Contacts → All Contacts (Status) · Commerce → Sales Orders (Order
  Status), Draft Orders (Status), Fulfillments (Location), Coupons (Discount Method), Custom Gift
  Cards (Status), Purchasable Gift Cards (Status) · Products → Inventory (Status), Product
  Recommendations (Source).
- **Two tables lost their drawer entirely.** Draft Orders and Custom Gift Cards each had exactly
  one filter; once promoted, `#filter-content` had nothing left, so the slot and the Filter button
  are gone. This is the intended end state, not an oversight.
- **Fulfillments promoted Location, not Status** — it already has stage summary chips as its status
  affordance, and a Status pill would have duplicated them. Its options are derived from live data,
  so its `quickFilter` is a `computed`, not a literal — the pattern to copy for data-driven options.
- **Product Recommendations' Templates "Show" control stayed a select.** Active vs archived is a
  mode toggle with no "all" state, so a multi-select checkbox list would be wrong; it was given the
  row's control height instead, which is what it was actually missing.

### Follow-ups this opens

- ~~**~24 further tables remain candidates.**~~ **Done — see the second rollout below.**
- **The record count never singularises.** `MpDataTableToolbar` renders `{{ totalCount }} records`,
  so a one-row result reads "1 records". Pre-existing, visible on every table page, and a one-line
  fix whenever the copy is next touched.

### Rollout part 2 — 2026-08-29 (same session)

The remaining 24 candidates now carry a quick filter, so **all 33 tables with a promotable filter
have one**. The other 42 toolbar consumers have no filters at all and correctly get nothing.

- **Analytics reports (11)** — Campaign, A/B Campaign, Recurring Campaign, Test Campaign,
  Transactional, Journey, Orders, Dispatched Orders, Website, Log Inspector and Custom Reports.
  Each had exactly one drawer filter, so all eleven **lost their drawer** along with the Filter
  button: Status, Winning Variant, Frequency, Provider, Type, Status, Status, Courier, Category,
  Log Level and Report type respectively.
- **Products (5)** — Products List (Product status), Collections (Status), Price Lists (Status),
  Tax Categories (Type, drawer removed), Reservations (Location, replacing the 44px inline select).
- **Marketing (3)** — Landing Pages (Domain), Preference Pages (Page Type), Acquisition Forms
  (Status; its toolbar only renders in list view).
- **Merchandising (3)** — Synonyms (Status), Smart Collections (Type, drawer removed),
  Recommendation Engines (Type).
- **Settings (2)** — Audit Log (Action), Users & Permissions (Role).

Three things worth recording, because they are the traps in this shape of change:

- **Products List keeps `publishStatus` inside its `filters` object** and bridges it to the toolbar
  with a *writable computed*. Saved views persist and restore that whole object
  (`ProductsList.vue`), so lifting the key out would have silently stopped saved views from
  restoring a status filter. Any page with persisted filter state should copy this bridge rather
  than owning a second ref.
- **A config whose options come from a `computed` must itself be a `computed`, declared after its
  source.** A plain object literal reads `.value` once at setup and then never updates; placing it
  above the source is a temporal-dead-zone crash. Hit on Fulfillments, four Analytics reports and
  Recommendation Engines.
- **Deleting a promoted drawer select can leave the drawer empty**, which renders a Filter button
  that opens nothing. Merchandising → Smart Collections needed its now-empty `#filter-content`
  removed by hand after the sweep.

### Deliberate exemptions (recorded so they are not ambiguous)

- **Fulfillments promoted Location, not Status** — stage summary chips already do the status job.
- **Product Recommendations' Templates "Show" is an exclusive mode toggle** — active vs archived
  has no "all" state, because the table has no column that would tell the two sets apart. It was
  briefly left as a raw `v-select` (given only the control height), which read as a different
  control family beside the pill-shaped search. It now uses `quickFilter` with `multiple: false`
  — see the API note below.
- **Merchandising Synonyms and Recommendation Engines each kept a second single-value select in the
  drawer** (Type / Page). Only the highest-traffic filter is promoted; the long tail stays put.

### API added — `quickFilter.multiple: false` (2026-08-29)

The pill gained an **exclusive mode** for controls that pick exactly one of N, where an empty or
combined selection is meaningless: the panel renders a `v-list` instead of checkboxes, there is no
Clear row, the menu closes on pick, the pill always names the current choice, and the badge never
appears. The model stays `string[]` holding exactly one value, so a consumer whose own state is a
plain string bridges it with a writable computed (`ProductRecommendations.vue`,
`templateScopeFilter`).

This closes the last raw `v-select` in any toolbar row. Both bespoke width classes that propped
those selects up — `.rec-toolbar__select` and `.res-toolbar__select` — are deleted; every control
in every table toolbar is now a pill on `component.control.height`.

## Field rework — static top labels + height ramp — 2026-08-29

**This deliberately reverses two recorded Phase-6 decisions.** P6-10's "the floating label is
the one label language" and P6-13's "every control renders a 44px box" are superseded; their
changelog entries above stand as history, unedited. What stays true from both: the `label` prop
is still the one label *API* (zero call-site changes were needed), and one control ramp still
governs every height — the ramp just moved to an honest place.

**Why.** The floating-notch label carried three latent inconsistencies that read as "not clean":
the resting label was 14px but the floated one 12px (with an animation whose scale math was tuned
for a 16px label — a visible size pop on every focus), `MpFormField`'s wrapper label was a third
size (13px) in a second color, and the 44px painted box (`control.height` 40 + 2px `boxPadding`)
sat 4px proud of every 40px button, which `MpDataTableToolbar` and `AppBar` each neutralised with
`!important`. The `density` prop was inert — `settings-form.scss` pinned one height for all
densities — so 80 call sites said `density="compact"` and got nothing. Every major B2B system
(Polaris, Stripe, Carbon, Primer, Lightning) uses a static top label; floating labels are a
Material signature the product no longer follows.

**Mechanism.** `maropostDefaults` sets `persistentPlaceholder: true` on every VField-based input
(`active: true` on VFileInput, which lacks the prop). That locks Vuetify's label into its
permanently-floated state — the resting in-box label stays hidden, the floated element keeps the
real `for`/aria wiring, and the float animation never runs because the active state never
transitions. `settings-form.scss` then lifts the floated label out of the border notch
(`notch { position: static }`, pseudos hidden, label absolutely anchored `bottom: 100% + labelGap`
— `top: auto` is load-bearing, Vuetify sets its own `top`) and reserves
`labelHeight + labelGap` (24px) of margin headroom on `.v-field:not(.v-field--no-label)` only.
A placeholder+aria-label chrome field reserves nothing.

### Deliberate visual changes

| Where | Change | Why |
|---|---|---|
| Every labelled field | Label moves from the border notch to a static 13px/500 `--text-secondary` line above the box | One label spec (`text.label` + `field.labelHeight`), shared verbatim with `MpFormField`; no float animation, no size pop |
| Label on focus / error | Stays calm (was primary / error) | The 2px border and the message carry the state — Stripe/Polaris behavior; the base label rule now *deliberately* wins the (0,4,0) tie against Vuetify's error-label rule (see the specificity-contract comment in settings-form.scss) |
| Field box | 44 → 40 (`boxPadding` token deleted; box = ramp value exactly) | Fields, buttons, toolbar controls and list rows share `control.height`; the AppBar/toolbar `!important` neutralisations shrank accordingly |
| Field sizes | `density` now real: compact → sm 32 · comfortable → md 40 (default) · default → lg 48 (`component.field.height`) | The ramp the system never had; input padding 6/8/12, 14px text at every stop |
| Selection-control labels | 16 → 14px | They were the only unsized form text, inheriting VInput's 1rem |
| Placeholder | `--muted` at 0.65 alpha → solid `--text-muted`, always visible when empty | The alpha put it under 4.5:1; persistent labels make placeholders permanently visible, so dupes were swept (they must be example values, never the label restated) |
| Hint/error messages | 12px indent → flush with the label and border edge | The indent aligned with the in-box label, which no longer exists |
| Form rhythm | A labelled md field's unit is 64px (24 headroom + 40 box); grid gap stays 16 | Intended Polaris-style rhythm |

### Sweep (same pass)

- `density="compact"` removed from 74 outlined field call sites (it was inert; leaving it would
  have silently shrunk them to 32). The 6 non-outlined ones (PosPreview solo ×4, Tickets +
  LandingPageEditor plain) keep theirs — density was always live for those variants.
- Restated defaults removed app-wide: `variant="outlined"`, `density="comfortable"`,
  `color="primary"`, and the 3 now-global `persistent-placeholder`.
- `rounded="lg"` off the two AcquisitionForms searches; JourneyBuilder's tinted, half-opacity
  search skin deleted (it undid the P5.5-12 3:1 border fix); AppBar's 13px placeholder and 13px
  PLG-demo select, and FormBuilder's 0.75rem label rule, all deleted — 14px everywhere.
- Placeholder-restates-label fixed (ChatbotBuilder store type, EngineEditor notes);
  ChatbotBuilder's external `<label>` (no `for`) became the textarea's own `label` prop;
  KitWizard's table-cell Qty editor moved to the chrome pattern (aria-label + sm density).
- RolesPermissionsPage's four `mb-3` inside a drawer deleted (the shell owns the gap).

### Deliberate exemptions (carried over + new)

- Toolbar searches, table-cell editors and chat composers keep `placeholder` + `aria-label` —
  no label, no headroom, flush in a 40px control row.
- PosPreview wholesale (embedded POS product mock with its own aesthetic — its fields are
  label-less, so the new baseline changes nothing structurally); Tickets inbox switcher +
  composer; LandingPageEditor name field; AccountDefaultsPage readonly `bg-color` field.
- Standalone field margins in bespoke builder/demo pages (CreateDraftOrder, ChatbotBuilder
  card stacks, etc.) stay: they are the only spacing mechanism there (no container gap to
  double), and a 16px margin now renders the same rhythm a grid gap would.

### Follow-ups this opens

- The 201 bare `hide-details` — each needs a validation-suppression judgment; not swept here.
- An sm multi-chip select exceeds 32px by construction (chips are 24px) — a chip `sm` stop for
  in-field chips would close it.
- Dense chrome that *wants* sm can now opt in deliberately with `density="compact"`.
- `MpFormGrid`'s labelled-trailing offset is the repo's first `:has()` — fine for this
  modern-browser prototype; an explicit modifier class is the fallback if ever needed.

---

## Wizard pass changelog — 2026-08-30

A platform-wide consistency pass over the stepped create flows and choosers. Canonical anatomy =
CreateCampaign: builderShell route → header band (MpPageHeader + MpWizardSteps in `#tabs`) →
scrollable measure → step cards → footer band (Back · hint · N / M · primary) → page-owned guard.

### Tier 0 — extraction (done)

- **`component.wizard.measure.{sm,md,lg}`** = 780/920/1040 — replaces six free-form widths
  (780/820/880/920/1040/1160) across the wizards.
- **`useWizardSteps`** — step/maxStep high-water/goTo/next/prev/unlockAll with
  `canAdvance(from)` + `onNavigate(from,to)`. Extracted from CreateCampaign; makes the
  EngineEditor `:max-step="step"` bug unwritable.
- **`MpWizardShell`** (Patterns/Wizard Shell) — owns the bands, measure, composed
  `Step N of M — <label>` subtitle (kills the `—` vs `·` drift), hint caption and tabular
  counter. Bands border on `--mp-border-subtle`, so pages delete their local
  `.border-b/.border-t` clones (13 files, 3 divergent colors) as they adopt it.
  **Deliberate non-features:** no leave guard (pages own dirty state — MpBuilderShell
  precedent) and no step state (pair with `useWizardSteps`).
- **`MpWizardStepCard`** (Molecules) — semantic h2/h3 + description + divider on
  `card.paddingSpacious`. MpFormSection considered and rejected (in-form overline ≠ step
  preamble). Galleries and canvas steps stay bare in the measure.
- **CreateCampaign** migrated as the API proof — net −45 lines on the reference wizard.

### Tier 1 — major drift (done)

- **CreateCustomReportWizard** — builderShell route; steps/footer out of the content card into
  the shell; report-type description becomes step 1's card description; in-card MpFormSections
  demote h2 → h3 (the step card owns the h2). Validate-on-click `submitted` pattern preserved.
- **CreateSalesChannel** — builderShell route; steps become clickable/gated; `.create-type-card`
  (~70 raw-px lines) → MpOptionCard; **behavior fix: the missing `useDirtyLeaveGuard` +
  MpConfirmDialog added** (it held dirty state with no guard).
- **CreateTransactionalSms** — the gated v-tabs pair becomes real wizard steps (same gating,
  local state only); bespoke `.page-head/.page-foot` deleted; footer gains Back; edit mode
  unlocks both steps. Phone-preview CSS extraction deferred to tier 2 (with CreateSmsCampaign).
- **CreateJourney** — shell with per-mode steps: template mode clickable via useWizardSteps,
  AI mode display-only (position derives from draft existence); Step-N-of-M subtitle added
  (was missing); 1160px measure → lg (1040); bespoke 64px footer deleted.
- **EngineEditor** — MpWizardShell `standalone` inside MerchandisingLayout via a new
  `merch-shell__content--flush` modifier (route meta `wizardFlush`); **behavior fix:
  `:max-step="step"` bound to current killed forward jumps after stepping back — useWizardSteps'
  high-water maxStep fixes it (regression-tested)**; nav moves from header #actions to the
  footer band; `.engine-type-card` → MpOptionCard; edit mode unlocks all steps.
### Tier 2 — minor drift (done)

- **ProductWizard** / **KitWizard** — measure=md, MpWizardStepCard preambles (first card h2,
  siblings h3), footer hint + counter, useWizardSteps; dropzone/variant raw px → tokens.
  KitWizard's Cancel re-checked: it already routes through the dirty leave guard (same confirm
  as ProductWizard's), so no behavior change was needed.
- **ProductImportWizard** — measure=sm; **behavior fixes: step 1 now gates (FTP mode requires a
  server + file; CSV's upload is a mock with no file state, nothing honest to gate), and the
  review tiles + final CTA read one derived rowsDetected/skippedRows/validRows source instead
  of the CTA hardcoding "Import 312 Products"**.
- **CreateSmsCampaign** — measure=lg keeping the split + sticky preview; the entitlement-gated
  branch renders inside the same shell (subtitle override); edit mode unlocks both steps.
  **`SmsPhonePreview` extracted** (components/marketing/, Product story) from ~20 declarations
  duplicated verbatim with CreateTransactionalSms — both composers now render it; its bezel
  geometry is a documented raw-px exemption (PosPreview class).
- **CreateAbCampaign** — measure=md; step 2's second card gains its missing preamble.
- **FormBuilder** — **behavior fixes: the per-step Back targets carried stale pre-reorder step
  numbers — step 2's and step 3's Backs were no-ops (`step = 2` / `step = 3` on themselves) and
  step 4's jumped to step 1**; all now go to the previous step. Nav labels normalize to bare
  Back/Continue (not parity-locked); subtitle `·` → `—`; stale STEP comments renumbered.
  MpBuilderShell kept (canvas family); a shell-owned footer band logged as a future consideration.
- **WidgetWizardDrawer** — subtitle joins `Step N of M —`; deliberately no steps rail in a
  drawer. MpWizardSteps' docblock + story now name its two contracts (wizard navigation vs
  passive progress display) and warn against `:max-step` bound to the current step. Noted, not
  unified: AllContacts' import dialog vs ProductImportWizard = same task, two shells.
### Tier 3 — choosers (done)

**The one chooser convention:** a chooser is a full-page gallery under a prominent header.
Pure-navigation choosers compose `MpOptionCard` with `to` (real links); side-effectful
click-to-go choosers compose it as a plain button (no `selected`); select-then-commit choosers
inside flows compose `MpWizardShell` (steps omitted for single-step shapes). Parity-locked
gallery-in-table-card pages (LandingPageTemplates, ContentTemplates) stay as they are.

- **`MpOptionCard` API** (GAPS.md §8 adopted verbatim, entry closed): `selected` optional,
  `to`/`href` render a real anchor (no `aria-pressed` — a link is not a toggle), `#title-append`
  slot, `headingLevel` for landmark tiles. Refined for the trio: a non-link card is *always* a
  keyboard-operable `role="button"`; `aria-pressed` only when `selected` is actually passed.
- **CampaignTypeChooser / SegmentBuilderChooser** — hand-rolled tiles (~20 duplicated CSS lines
  each) → MpOptionCard navigation mode with h2 landmarks + prominent headers.
- **ContentEditorChooser / FormSelection / TemplateLayouts** — the false `:selected="false"`
  (links announced as unpressed toggles) dropped; cards stay keyboard-operable buttons.
- **CreateCustomReport chooser** — keeps select-then-commit (parity), adopts the shell's
  single-step shape (commit bar in the footer band, builderShell route).
  **LandingPageBuilderChooser** swapped from inline anatomy to composing the shell.
- Out-of-scope single-step create flows noted as future shell adopters: CreateContact,
  CreateList, CreateSegmentNextGen, CreateDraftOrder, CreatePromotion.

## Menu density + notifications + segmented control changelog — 2026-08-31

Three user-reported defects, one pass: inconsistent/oversized action popovers, a dead
notification bell, and broken multi-button groups.

### Menu density (Atlassian-calibrated)

- **`component.menu.*` extended** — `minWidth` 180 · `itemHeight` 36 · `itemPaddingBlock` 6
  alongside the existing `radius` 12. **Decision: menus are deliberately denser than in-page
  rows** (36 vs `listItem.minHeight` 40) — a menu is transient chrome, not content. The global
  popover rule applies it to **every** v-menu overlay, *including select/autocomplete option
  lists* — accepted by design so a select's options and a menu's items read the same. Two
  densities now coexist on purpose; the token `$description`s and CLAUDE.md carry the warning
  so a future pass doesn't "unify" them.
- **MpRowActionsMenu** reads `menu.minWidth` and dropped its scoped item-sizing block — the
  global popover rule is the single source of menu-item geometry. Fixed a broken States story
  template while in the file.
- **New global rule for card-wrapped panels** (`.v-menu > … > .v-card .v-list`): strips the
  VList border/rounded defaults and applies the 4px popover inset — MpFolderSelect,
  MpDateRangeSelect, JourneyAddStepMenu and the toolbar panels stop drifting; their local
  `py-1`/`py-0`/`:border="false"` utilities deleted.
- **DashboardWidgetActionMenu recomposed** on MpRowActionsMenu + MpMenuItem (roles restored,
  x-small trigger with the 40px hit-area, dead 16px-radius CSS deleted) — its S/M/L/XL row is
  an `MpSegmentedControl size="sm"`, killing the 28px track that clipped 40px pill children.
- **DashboardView + DashboardGradientView Actions menus** retokenized onto the menu spec
  (36 floor / 6 block / 14-12 two-line type, matching the app-bar rich rows); the Gradient
  twin — drifted to 46px/7px/10px/13.5px/11.5px literals — also got its
  `role="menu"`/`menuitem`/`aria-haspopup` back. Blocks are rule-identical again.
- **AppBar panels** (assistant / cascade / user) dropped their bespoke two-layer shadow for
  `--elevation-overlay`; create-menu rows moved onto the menu inset tokens. Panel widths stay
  (rich panels, not action menus).
- **Prop hygiene**: Collections' New-collection menu opens `bottom end`; the bulk-bar
  Assign-role menu opens `top` (away from the viewport edge).

### Notifications (was: a dead button)

- **New `useNotifications` store** (items across Maropost domains, `unreadCount`,
  `markRead`/`markAllRead`) and **new `MpNotificationsMenu`** Molecule: badge **wraps** the
  bell per the app's v-badge convention (the old floating-sibling badge and its z-index hack
  are gone), severity rows reuse the dashboard-attention ramp (`critical|warning|info`) on
  MpListRow, header carries Mark-all-read, empty composes MpEmptyState.
- **Decision: `aria-haspopup="dialog"`**, not `menu` — the panel has a header, a button and
  rich rows; it is a dialog. The label carries the live count ("Notifications, 4 unread").
  Known gap carried over: no `aria-live` announcement while the panel is closed.
- NOTIFICATIONS fixture + seeded stories (store reset in `setup()`, MpToastStack idiom).

### Segmented control (root cause fixed at the right layer)

- **Root cause named**: `maropostDefaults.VBtn` writes *inline* styles (9999px radius, 40px
  min-height, 14px padding-inline) that beat Vuetify's layered `.v-btn-group` CSS — every raw
  `v-btn-toggle` rendered as overlapping clipped pills. The durable fix (moving those inline
  defaults to a class rule) is **deliberately out of scope** — logged here as the follow-up.
- **Global `.v-btn-group` normalization** (excludes `.mp-segmented`): resets the inline
  min-height/padding with `!important`, end corners `inherit` the group's own radius, plus a
  single-segment case — all ~30 unmigrated raw sites render presentable without migration.
- **New `component.segmented.*`** (height sm 32/md 40 = control.height · itemHeight 24/32 ·
  padding 4 · radius full) and **new `MpSegmentedControl`** Atom — the app-bar theme
  switcher's proven padded-track + pill-thumb geometry, extracted and tokenized
  (items/v-model/size/mandatory/ariaLabel, icon-only + tooltip support). Gotcha fixed during
  extraction: Vuetify renders an empty default slot INSTEAD of a named `icon` prop — segments
  use boolean `icon` + explicit `v-icon`.
- **Migrated**: theme-builder device switcher (sm, icon-only + tooltips), app-bar theme
  segment (md — pixel-identical to the `.theme-segment` block it replaces, now deleted),
  widget size row (above). **Deliberately not migrated**: DashboardWidgetCard's Trend/Compare
  view-toggle — its 28px header row sits below the sm stop (32); candidate once that header
  can take 32.

## Alerts, banner, chat bubble, warning toast, field states changelog — 2026-08-31

Flowbite-coverage pass: three new molecules, a toast type, and the form baseline's missing
states. Decision records:

### MpAlert (closes docs/rebuild/GAPS.md §2, né MpInlineAlert)
- **Tint = borderless soft fill** on the semantic container pairs (`--pos/warn/neg-soft` +
  `-ink`); radius 12. **Info tints from the accent container** — info === primary and there is
  deliberately no separate info container pair. The `.28`-alpha-border look was NOT adopted
  here: it stays MpBanner's edge-strip signature (an in-page block is bounded by its fill; a
  strip needs a boundary against chrome).
- Built on a **plain div**, not `v-alert` — sidesteps the global
  `.v-alert--variant-tonal { border:none }` rule and retires all three
  `:deep(.v-alert__content)` hacks (ProductRecommendations, FeedTemplateEditor,
  PriceListEditor). Migrated: Billing status strip, ChatbotList limit strip, theme-builder +
  landing-block notes, the report wizard's hand-wired live-region alerts. **Stays:**
  Segments.vue's dashed `.builder-note` (instructional affordance, not feedback),
  MpDaVinciBot's composer notice (Product tier), and the ~40 clean legacy `v-alert` sites
  (grandfathered; new code composes MpAlert).
- **Two `tone` vocabularies are deliberate**: MpDialog/MpEmptyState = surface-state
  (`neutral|error`), MpAlert/MpBanner = feedback-severity (4-value). Recorded in CLAUDE.md;
  do not unify.
- **Severity icon vocabulary** (modern lucide names): info `info` · success `circle-check` ·
  warning `triangle-alert` · error `circle-alert`. Legacy `alert-circle`/`check-circle`
  spellings elsewhere keep working via lucide aliases — known drift, not migrated this pass.

### MpBanner
- Generalized from PlgTrialBanner's proven geometry (`component.banner.minHeight` 44,
  space-6/16 inset, bottom hairline = `color-mix(<tone>-ink 25%)`). PlgTrialBanner now
  composes it (zero props, store reads and the session-dismiss module ref stay).
  **Accepted visual delta:** its rgba(.12/.28) tints moved to the contrast-checked soft/ink
  pairs. MerchandisingLayout's sync v-alert became a dismissible warning MpBanner.

### MpChatBubble
- `side` (start/end) and `tone` (neutral/accent/solid) are **independent axes** — the Tickets
  thread left-aligns both roles and separates them by tint. Body = 14px (system body size;
  the 13px/0.875rem adopters converged). Geometry on new `component.bubble.*` (88% / 10 / 14 /
  r12 / tail r4 / gap 6).
- Tones resolve through `--mp-bubble-bg/fg/border` custom props — **the documented re-skin
  seam**: DvDocsAssistant keeps the Da Vinci accent by setting them from a host class, no
  `:deep`. Adopted by Tickets (reference anatomy; ~45 lines of raw-px CSS deleted; the
  conversation measure moved onto dialog width lg = 880), ThemeDaVinciPanel (user turn only —
  bot turns are result-card composites), DvDocsAssistant (both roles + `loading`). **Stays
  bespoke:** MpDaVinciBot, DaVinciExperience, orbit voice HUD, ChatbotBuilder's
  merchant-branded widget preview, SmsPhonePreview (device-illustration exemption).

### Warning toast
- `useToast` gains `warning()`: auto-dismisses at **7000ms** (longer read time; errors stay
  persistent) and keeps **`role="status"`** — the a11y audit (§3.2) reserves alert/assertive
  for interrupting errors, so the plan's original warning-as-alert was corrected to polite.
  Toast error icon realigned `triangle-alert` → `circle-alert` so the triangle is warning's.

### Field states (settings-form.scss)
- **Readonly + success are opt-in classes** (`mp-field-readonly`, `mp-field-success`):
  Vuetify 3.12 exposes no readonly root class and `v-select` renders a native `readonly`
  input while fully interactive, so an attribute/`:has()` hook would false-positive every
  select. Rejected for success: `color="success"` (paints only while focused) and
  `base-color` (can't produce the 2px width or the message color).
- **Readonly keeps a focus cue** (WCAG 2.4.7): the hover-mix border on focus, width stays 1px.
  Value stays `--text-primary` — readonly content is real content; disabled mutes it.
- Applied at the genuine readonly sites (draft-order payment link, account ID — replacing a
  `bg-color` hack —, inventory locations, tracking domain, form-builder script textareas).
- Counters styled into the messages voice (red only when a rule invalidates — documented
  pairing rule); prefix/suffix affixes muted. **Boxed addon segments deliberately out of
  scope.**
- Ordering contract extended in the file header: the state blocks sit after hover/focus/error
  and win by extra-class + source order — rules appended below them can silently flip states.

## Notification centre — UAT alignment — 2026-08-31

The morning pass invented a severity classification for notifications; the real UAT centre
(uat.maropost.com /notifications) carries none. Aligned:

- **Severity removed from notifications** — `AppNotification` is now
  `{ id, title, time, read, downloadable? }`; rows render **one generic bell disc**
  (neutral tint). This supersedes the "one severity vocabulary" decision *for notifications
  only* — the dashboard attention widget keeps its ramp (its data actually has severity).
- **Absolute timestamps** ("Aug 26, 2026 at 02:40 AM") — the real feed never shows relative
  times.
- **Download action** on report/export rows (`downloadable`) — trailing icon button with a
  per-row aria-label; swallows its click (never marks the row read); prototype stub = toast.
- **See all** → new `/accounts/:accountId/notifications` page (the UAT URL shape), sharing
  the row via `src/components/notifications/NotificationRow.vue` (internal subfolder
  component, not a top-level Mp* — same convention as layout/ and copilot/).
- Badge caps at **99+** (`max="99"`), matching the real bell.

## Trial Lab changelog — 2026-09-12

Per CLAUDE.md → "Log every rename or breaking change in the session changelog".

- **New reference surface `/trial-lab`** — four free-trial onboarding prototypes (variants A–D on
  two booleans: verify-before-entry × ask-names-early) for MPUP-8667 / the "Free Trial flow
  improvement" proposal. Design research, not a product surface; never linked from navigation.
  Spec: `docs/trial-lab/trial-lab-ux-spec.md`.
- **New store `useTrialLabStore`** (`src/stores/useTrialLab.ts`, key `mp.trial-lab.v1`) with its
  own data module `src/stores/trialLabData.ts`. Isolated by design — it never writes to
  `useAccounts` / `useUserProfile` / `usePlg` / `useOnboarding`, so a prototype signup cannot leak
  a fake identity into the demo accounts. First store in the repo with cross-tab sync (`storage`
  event + echo guard) and a non-persisted coarse clock for time-derived UI.
- **Route meta `trialLab`** added to the `RouteMeta` declaration; `App.vue` `copilotAvailable`
  now also checks it (the only App.vue change). `fullPage` already hides the AppBar, sidebar and
  PLG banner on these routes.
- **New components** `src/components/triallab/` — `TrialLabHeader`, `TrialVerifyForm`,
  `TrialNameDrawer`, `TrialReviewerPanel`, each with a story under `Product/Trial Lab`.
  Subfolder convention (not top-level `Mp*`), same as `plg/`, `layout/`, `notifications/`.
- Vuetify gotcha recorded: a **full `v-otp-input` does not overwrite on typing** — a rejected code
  must clear the boxes (TrialVerifyForm does). `MpFormDrawer`'s focus trap focuses the panel, so
  a drawer whose first field should receive typing focuses it explicitly after two ticks.
- **Slice 2 (2026-09-13) — upgrade wizard.** `TrialUpgradeView` composes `MpWizardShell` +
  `useWizardSteps` with a step list frozen on entry (details / security / recovery steps drop out
  when already satisfied). Store gains `upgrade` + `security` on each run (older stored runs are
  back-filled on parse), `startUpgrade` / `setUpgradePlan` / `setUpgradeStep` / `enableMfa` /
  `acknowledgeRecovery` / `completeUpgrade`, and the header chip reads `{Plan} plan` once done.
  Read-only import of `PLAN_CATALOG` / `planPrice` from `usePlg` — the PLG store itself is untouched.
  Gotcha: the bottom-right toast stack sits over a wizard footer's primary button for its lifetime;
  the click still lands once the toast is dismissed, but automated clicks by coordinate miss.
- **Real-app handoff (2026-09-13, branch `feature/trial-lab`).** `Account.owner?: { name | null,
  email, role }` added to `useAccounts` (persists in `mp.accounts.v1`) plus `removeAccount(id)`;
  `usePlg.createTrialAccount` sets `owner` (payload gains `ownerName?`). **AppBar identity is now
  computed from `activeAccount.owner`**, falling back to the demo values when absent, so the seed
  accounts are pixel-identical; the avatar falls back to a neutral `user` icon when no name exists
  (initials are never derived from an email). While `useTrialLabStore.session` is set the switcher
  lists only that account and the user menu gains a *Trial Lab* group (Back to Trial Lab · Exit
  trial session). *Start free trial* in the user menu → `/trial-lab/b`. `MpDaVinciBot` now passes
  `profile.firstName` into `DvLandingHero` instead of the hard-coded default "Ross". Documented
  exception to the trial-lab store's isolation rule: `linkAccount` / `endSession` / `resetRun` touch
  `useAccounts` + `usePlg` (lazily) to create and clean up the real trial account.
- **Variant E — classic form control (2026-09-13).** `VariantConfig.signupForm: 'minimal' | 'classic'`;
  `/trial-lab/e` renders the conventional one-page SaaS form (first/last name, work email, company,
  website, password) in a two-column `MpFormGrid`, then the same verify → goal → task path. Names
  and company from the form are stored as supplied values. Route param widened to `(a|b|c|d|e)`.
- **Real journey at `/signup` (2026-09-14).** Route name `Signup` now points at the trial journey
  (classic form, variant E); `/signup/minimal` runs variant B; the orb flow moved to
  `/signup-legacy` (`SignupLegacy`). Trial screens navigate by **path under `meta.trialBase`**
  (`routeFor(variant, stage, base)`), children declare `meta.trialStage`, and the guard switches on
  stage rather than name — one screen set, three URL families. New `RouteMeta` keys `trialFamily`,
  `trialBase`, `trialVariant`, `trialStage`. AppBar "Start free trial" → `/signup`.
- **Production incident + fix (2026-09-16).** `/signup` and `/trial-lab` were blank on the live site
  and then reloaded endlessly. Cause: the Trial Lab routes loaded views with a *variable* dynamic
  import (`` import(`./${name}.vue`) ``), which only the dev server can resolve — the build never
  bundled the views and the browser fetched `/assets/TrialLabIndex.vue` (404). The
  `vite:preloadError` → `location.reload()` guard added the same day turned that 404 into a loop.
  Fixed with a static import map in `trialLabRoutes.ts` and a once-per-URL, session-scoped reload
  guard (`src/main.ts`) that falls back to a toast. **Rule:** no variable dynamic imports; smoke-test
  lazy routes on `vite preview`, not only `vite dev`.
- **Welcome dialog in the real app (2026-09-17).** Registration at `/signup` is now form + verify
  only; the user lands on Get started where `src/components/onboarding/WelcomeDialog.vue` (MpDialog
  sm, persistent) asks for name and workspace, prefilled from the email domain, and writes to the
  real account via the new `useAccounts.updateAccount`. `AccountOwner.welcomedAt` records the
  answer; `TRIAL_WORKSPACE_FALLBACK` exported. Goal chooser and sample task removed from the real
  journey (lab variants keep them).

## Maropay changelog — 2026-09-24

Per CLAUDE.md → "Log every rename or breaking change in the session changelog". Branch
`claude/maropay-implementation-plan-9d1713`, slices 1 and U1–U7. Screen-by-screen detail lives in
`CHANGES.md`; decisions, limitations and the implementation report in `docs/maropay/`.

- **New reference surface** — the Maropay payments prototype: a rail workspace at
  `/accounts/:accountId/maropay/*` (`railShell`), setup at `/maropay/setup` (`builderShell`), and the
  store-editor child `payments` (`StorePayments`). New sidebar group **Maropay** after Retail
  (`requires: 'commerce'`). Mock data only; review scenarios load with `?maropay=m01…m15`.
- **New components** `src/components/maropay/` — 16 `Maropay*` product surfaces, each with a story
  under `Product/Maropay`. Subfolder convention, not top-level `Mp*`, same as `plg/` and `triallab/`.
  `CheckoutPreviewFrame` is a bespoke shopper-side simulation (the `StorefrontPreview` exemption,
  P4-8) with `--cp-*` re-skin props.
- **New store and modules** — `useMaropayStore` (key `mp.maropay.v1:<accountId>`), pure domain
  modules in `src/maropay/`, the mock adapter in `src/services/maropay/`, and `npm run test:maropay`
  (90 `node:test` tests). The pure modules import each other by relative `.ts` path so Node can run
  them without the Vite alias.
- **Token added** — `component.preview.viewport.mobile` (390), the phone width of shopper previews.
- **MpStatusChip** — new `type`s `payout`, `dispute`, `method`, `readiness`. The `payment` map's
  `partially_refunded` key became `'partially refunded'`, the label Commerce actually writes (the chip
  rendered grey before), and gained `disputed`, `succeeded`, `processing` and `cancelled`.
- **MpAlert** — `.mp-alert__actions` wraps, so action buttons no longer run off a phone screen.
- **MpDialog** — behaviour change: focus returns to whatever opened the dialog once it has closed.
  `v-dialog` only did this for activator-slot dialogs, and every host here opens it with `v-model`,
  so focus used to drop to `<body>`. The hand-back is skipped when something else has taken focus
  meanwhile (a follow-up dialog). `MpConfirmDialog` inherits it; `MpFormDrawer` already did this
  through `useFocusTrap`.
- **MpDataTableToolbar** — "1 record", no longer "1 records".
- **Notifications** — `AppNotification.to?` and `useNotifications.push()`. `NotificationRow` renders a
  notification that has a route as a link (rows without one stay buttons), and `MpNotificationsMenu`
  closes when a link row is followed.
- **StoreEditorSidebar** — new **Selling** group holding **Payments**, between Customize and Store
  content.
- **Commerce seam** — `Order.paymentProvider?` / `Order.paymentId?`, plus `applyPaymentSummary`,
  `clearPaymentSummary` and `createCheckoutOrder`. `refundOrder` hands tracked orders to Maropay.
- **Copy** — Retail › Payments provider label "Maropost Payments" → "Maropay". Get Started task
  `payments` → "Set up payments", opening the Maropay overview. Settings › Payment Account is now a
  signpost into Maropay rather than a second source of truth.

### Accessibility (axe-core 4.12, U7)

Every Maropay page's content scans clean with axe in the light theme, and colour contrast is clean in
dark. Fixed in U7: a nested `<main>` in `MaropayLayout`, unnamed row-actions column headers on the
three Maropay lists, a skipped heading level on the checkout preview, and the dialog focus return
above. Pre-existing findings outside Maropay were raised as separate follow-up tasks rather than
fixed here:

- The Settings, Retail and store-editor shells nest a second `<main>` inside `v-main`
  (`landmark-main-is-top-level`, `landmark-no-duplicate-main`).
- `MpWizardSteps` puts `role="listitem"` on a `<button>`, which hides its button role
  (`aria-allowed-role`).
- `MpFormDrawer` sets `role="dialog"` on the `<nav>` that `VNavigationDrawer` renders
  (`aria-allowed-role`), and `MpDialog`'s `<header>` counts as a second banner landmark.

### Follow-ups this opens

- The three pre-existing accessibility findings above.
- `MpAlert` default tone icons never render: `icon?: string | false` makes Vue cast an absent prop to
  `false`. Maropay passes `icon` explicitly where it needs one.
- `MpSectionRail` doesn't collapse at phone width.

## Storefront (Neelam-Store) — 2026-09-28

- **P4-8 extended to the shopper storefront.** `src/views/Storefront/*` draws a merchant's storefront as its
  theme renders it (colours, fonts, radius from the store's theme as `--sf-*`; Aurora's measured sizes), so
  it is deliberately out of system like `StorefrontPreview` and the checkout preview frame, and never follows
  the app's dark mode. Admin surfaces around it (Store editor ▸ Themes, the missing-store state) stay in system.
- **Collection card block** (`collection`) added to the theme builder's block catalogue for Aurora's
  Featured Collections; the builder preview lays collection cards in the section's columns.


## Storefront checkout — 2026-10-05

The merchant's checkout choices (Store › Payments) now show on the store itself. Decisions F1–F4 in
`docs/maropay/decisions.md`.

- **New storefront pages** (P4-8, out of system like the rest of `src/views/Storefront/`):
  `StorefrontCollection` (`/collections/:handle`), `StorefrontProduct` (`/products/:handle`), a real
  `StorefrontCart`, and `StorefrontCheckout` (`/checkout`, distraction-free header via route meta
  `minimalChrome`). Shared bits: `StorefrontProductCard`, `StorefrontPayMark` (text marks — no brand
  artwork), `StorefrontExpressButtons`, `StorefrontCheckoutSheet` (wallet sheet, 3-D Secure, provider
  page). Their controls share `storefront-controls.css`, loaded scoped per page (TrialLab precedent).
- **One shopper derivation:** `src/maropay/storefront.ts` (`storefrontOffer`, `payButtonText`,
  `flowForMethod`, `TEST_CARDS`, `cardErrors`, `orderedCheckoutMethods`), unit-tested.
- **Breaking (zero consumers):** `CheckoutSession.lineItem` → `lineItems: CheckoutLineItem[]` and
  `CheckoutInput` likewise; old saves migrate in `parseState`. `PaymentMethodCatalogEntry.redirects` added.
- **Added:** `paypal` method; `updateCheckoutOptions` adapter op + store action; Store › Payments
  "Checkout options" card (design-system components only); `useStorefrontCart` (sessionStorage).
- **Removed:** the Maropay Checkout preview — `MaropayCheckoutPreview` view and route, the rail item,
  `CheckoutPreviewFrame` + its story, `CHECKOUT_FLOWS` / `methodsForFlow` / `flowUnavailableReason` and
  their test; token `component.preview.viewport.mobile`, whose only consumer was the frame. Links that
  opened the preview now open the store.
- **Seed:** Commerce product prices are deterministic (were random per load), so the product page, cart
  and order agree across reloads.
- **Accessibility:** axe-core clean inside `.storefront` on home, collection, product, cart and checkout,
  including the error state and an open payment sheet. Errors move focus to the first invalid field;
  sheets take focus, close on Escape and hand focus back to Pay.

## Maropay aesthetic pass — 2026-10

Maropay landed after the app-wide aesthetic waves, so it gets its own pass (tracker Wave 5 / Module 15),
in four sub-waves with an owner check-in after each. References: Stripe Home, Balances, payment
methods and payment-link pages; Stripe hosted checkout; Shopify settings (Mobbin).

### W1 — shared building blocks (2026-10-05)

- **New tokens:** `color.methodMark.<id>.{tile,onTile}` for 14 methods (theme-independent brand
  colours; every pair in `$contrastPairs`, lowest Mastercard 4.62:1) and `component.methodMark.*`
  (height / minWidth / paddingInline / radius / fontSize / glyphSize × sm·md·lg). Eight more contrast
  pairs check `.mp-link` (each accent preset on the light and dark surface).
- **New components:** `MaropayMethodMark` (brand tile; `markFor()` / `methodCaption()` in the pure
  `src/maropay/methodMarks.ts`, tested) and `MaropayDemoPanel` (one quiet dashed `<details>` for
  reviewer controls, last on the page).
- **API additions (no breaking change):** `MpListRow` `subtitle` prop + `#title` / `#subtitle` slots
  (two-line rows: 14 title that wraps, muted 13 subtitle); the single-line title's literal
  `line-height: 1.35` → `--mp-lineHeight-snug`. `MpPageHeader` `#title-append` (status chip beside the
  title).
- **Global (`src/styles/global.scss`):**
  - **Breaking, app-wide:** `.mp-label-value dt` is sentence case, caption 12/500, `--on-surface-muted`
    (was the uppercase 11/600 metaLabel). The shared selector with `.mp-meta-label` is split; the
    eyebrow is unchanged. Closes the tracker's open decision (recipe C2/F5 amended).
  - `.mp-label-value--inline` (label | value rows, label column `fit-content(45%)`), `.mp-link`,
    `.mp-card-inset` (+ `--compact`, `--spacious`). The base 640px query uses the Sass breakpoint.
- **Follow-on edits:** explicit `mp-meta-label` removed from dt in TicketWorkspace, Reservations,
  ProductRecommendations, TemplateDetailPage, TemplateWizardPage; ContactDetail eRFM labels sentence
  case; OrderDetail's local dt override removed.
- **Demo pages:** `MaropayRatesTable` shows a mark per method (Overview discovery, Settings › Payment
  methods, setup wizard). `MaropayPaymentDetail`: amount + status chip inline, subtitle customer ·
  store · date, primary action last, Details on `.mp-label-value--inline` with a method mark and the
  payment id, `.mp-link`, two-line refund rows, Simulate card → `MaropayDemoPanel`.
- **Bug caught in review:** Vue scoped CSS compiles `:global(.a) .b` to `.a` alone, which put an inset
  ring on every dark-theme element; the rule now wraps the whole selector in `:global()`.

### W2 — money pages (2026-10-06)

- **Breaking (removed):** `MaropayBalanceCards` (+ story) is deleted. **Replacement:**
  `MaropayBalanceSummary` (`balance`, `upcoming`, `destination?`, `title?`, `description?`,
  `upcomingTo?`, `headingLevel?`, `#actions`): next payout leads (≈ amount, estimate and bank, "See
  what's in it"), then Available / Pending / In transit as subtitle rows; a container query on the card
  sets them side by side above 560px.
- **API additions:** `MaropayReadinessCard` `density` (`'default' | 'compact'`; compact is one row once
  live) and a `#footer` slot; `MaropaySupportAlert` `emphasis` (`'default'` is now a quiet "Need help
  with this?" card; `'prominent'` is the previous alert, kept for the declined review on Overview and
  the setup wizard). **Visual default change:** every other support block is now the quiet card.
- **New pure module:** `src/maropay/volume.ts` (`volumeSeries`, `dayLabel`; 5 tests). Gross volume is
  Maropay captures by capture day, account currency only, DST-safe day keys. `storeCheckoutNote()` in
  `readiness.ts` derives a store row's checkout line.
- **Shared rows:** Timeline, TaskList and LedgerBreakdown use `MpListRow` subtitle rows, 16px icons,
  `--on-surface-muted`, `.mp-link`, `.mp-card-inset`; the timeline's bare "nothing yet" is an
  `MpEmptyState`.
- **Pages:** Overview (gross volume card beside the balance summary, compact readiness, one merged
  milestone alert), Transactions (9 → 6 columns, method marks; fits at 1440 and 1280, where Status
  used to clip), Payouts (balance summary replaces the KPI row; filter tabs on the table), payout
  detail (chip beside the title, estimate → ledger caption, retry → History row, no upcoming payout
  is an empty state), Disputes and dispute detail (sub-lines, tiered columns, deadline stated once).
- **One page-state pattern** on every Maropay page: header (with back link) → card → `MpEmptyState`
  (no access, nothing yet) or `MpErrorState` (not found).
- **Verification:** every table measured at the table (`scrollWidth === clientWidth`), not the
  document: all fit at 375 after tiering Payouts and Disputes. axe clean on 10 page states (m03, m04,
  m10, m11). Muted text moved to `--on-surface-muted`, which reads slightly dimmer in dark mode.

### W3a — stores inside Maropay, store Payments, store shell and Overview (2026-10-06)

- **New route `MaropayStorePayments`** (`/maropay/stores/:channelId`) renders `StorePaymentsPage`
  with `frame="maropay"`; the store editor's `StorePayments` passes nothing (`frame="store"`).
  `readiness.ts` adds `MAROPAY_STORE_ROUTE`, `storePaymentsTarget()` and `joinList()`; every Maropay
  link to a store moved to it. Maropay's rail highlights the active store by giving only it `match`
  (no MpSectionRail change).
- **`StorePaymentsPage` split** (973 → 600 lines) into `views/Maropay/store/`:
  `StorePaymentMethodsCard`, `StoreCheckoutOptionsCard`, `StoreActivationImpactCard`,
  `StorePaymentsPreview`. The "Checkout provider" card is gone (header chip + routing subtitle).
- **New tokens:** `layout.previewPanelWidth` (360), `layout.previewSplitWidth` (840, Sass-only,
  a container query). `.mp-frame-fill` exposes `--mp-frame-height` for sticky panels.
- **Storefront (out of system):** `StorefrontPaymentOptions`, `StorefrontCardFields`,
  `StorefrontPayButton` extracted from the checkout (md5-identical captures before/after),
  `StorefrontPaymentPreview`, `storefront-surface.css` (`.sf-surface`), `storefrontThemeVars()` in
  `themeBuilderData.ts` (replaces two copies). `storefrontOffer(..., { asIfLive })`. Checkout options
  now lead with `MaropayMethodMark`s.
- **API change:** `MaropayMethodRow` renders `MpListRow :title :subtitle` with a md mark in `#lead`
  (hand-rolled spans and CSS deleted). `MaropayActivationChecklist` uses `.mp-card-inset`, 16px
  icons and subtitle rows. `methodMarks` maps a "PayPal …" label to the PayPal mark.
  `model.ts` adds `HISTORY_KIND_ICONS`; `MigrationRow` carries `methodId`.
- **Store shell:** `StoreEditorLayout` on `.mp-frame-fill` + shell-inset tokens (raw px gone).
- **SalesChannelDetail:** MpPageHeader + MpFilterTabs (tabpanels), payments setup row always first
  with its mark, business info `.mp-label-value`, apps as boxed `MpListRow`s with marks and
  connection chips (colour-only dot gone). A `.sc-setup-row span` rule was restyling the mark's root
  span; it now targets the text block. The page's column children no longer shrink (the tabs
  collapsed to 0 height in the `h-100` column).
- **Verification:** axe clean on both store-payments frames (m06, m10, m15) and every
  SalesChannelDetail tab; 375 has no overflow (the comparison table becomes a list below 640);
  sticky preview capped and internally scrolling at 1440×900; live preview follows methods,
  approvals, express, order, default and pay label.

### G — the providers model and the store's Payments page (2026-10-08)

The owner's correction: Maropay is one payment channel on a store, not the whole of payments — sell it the way Shopify
sells Shopify Payments. Research first (Mobbin: two generations of Shopify's Settings › Payments, its four-step setup
and "Update details" page, Squarespace, Wix, Uvodo; help.shopify.com and shopify.com/pricing for the coexistence rule and
the 2% / 1% / 0.6% / 0.2% third-party fee; galaxy.maropost.com for the real product's provider set), then four owner
decisions (decisions.md G1–G4).

**Domain (`src/maropay/providers.ts`, 176 tests).** Per-store provider connections with a card-processor pointer; the
Stripe default for untouched stores; the flat illustrative 1% platform fee rule (never on Maropay or manual methods;
PayPal waived once Maropay takes cards); `storefrontOffer(state, channelId, …)` merges every active provider into one
ordered list (cards and wallets from one processor, the merchant's own PayPal/Afterpay win, one order and default across
providers); `activateStore({ takeCards })`; `markManualPayment`; connect / switch / remove / update ops; `parseState`
migrates `previousProvider`, `stripe-legacy`/`manual` ids and the `legacy` marker. New marks `stripe`, `eway`, `zip`,
`bankDeposit`, `cheque`, `cod` (six token pairs, 272/272 enforced). `MpStatusChip` `connection` gains Active / Setup
incomplete / Inactive. Scenarios: every live store keeps PayPal Checkout and bank deposit beside Maropay; m05 Stripe +
bank deposit; m06/m14 PayPal with cards; m15 Stripe (the dialog's choice); new **m18** Australian store on eWay,
Afterpay, Zip, bank deposit and cash on delivery, in AUD.

**Admin.** `StorePayments` is now the providers index (`views/SalesChannels/StorePaymentsPage.vue`): the Maropay card
(`MaropayProviderCard`, driven by `deriveMaropayCard` — twelve states, no second state machine: account states read the
overview's instruction), Payment providers and Manual payment methods (`StoreProviderListCard` over `StoreProviderRow`:
`MpListRow` + `connection` chip + kebab, never a clickable row), a Checkout summary with deep links, the chooser
(`StoreProviderChooserDrawer`, `MpOptionCard` gallery), the provider and manual drawers, and the remove confirm. Maropay's
own page for the store moved one level down as `StoreMaropayPage.vue` (`StorePaymentsMaropay`; still
`MaropayStorePayments` inside Maropay) and gained the `MaropayActivateDialog` (composes `MpDialog`; `MpConfirmDialog`
has no room for a control), a segmented "Maropay takes cards | Keep {gateway} for cards" preview on the impact card that
the live preview follows, a hash-aware scroll, and an "Other providers on {store}" card in Maropay's frame. Activation
and stop copy live once, in `useStoreActivation`. Ripples: the store overview's Online payments row and Apps tab, the
Maropay overview's shared benefits and store rows, Transactions/Payment detail captions ("Through PayPal" vs "before
Maropay"), the order page's Provider row and a "Mark as paid" path for manual payments, the Payment Account signpost.

**Not in this check-in (next):** the shopper pages (product page, cart, checkout, manual-instructions confirmation)
and `StoreCheckoutOptionsCard` over the merged list; the storefront already lists the extra providers from the shared
offer, with the old not-live placeholder still in place.

### H — the Claude Design UI pass on Maropay (2026-10-10)

Five surfaces rebuilt from the owner's Claude Design mocks, **design-system tokens only** (the owner's rule: no new
colour). What the pass added to the system and what it decided:

- **Shopify-compact sell card.** `MaropayProviderCard` is one shape in twelve states: wordmark row, one line of copy,
  a three-fact row (`factStrip`), the accepted marks, actions. A tall hero with a live checkout picture was built and
  taken down the same day on the owner's call — logged as H1 in `docs/maropay/decisions.md`.
- **One ordered lineup.** `StoreLineupRow` is a new shared row geometry (grip + position, tile, title/subtitle, a
  right-aligned money block, status, actions); `StoreProviderRow` composes it; `StoreLineupCard` drags rows with native
  HTML5 DnD and offers Move up / Move down in the kebab for keyboard users. The order lives on
  `StoreProviderSetup.lineup` and the storefront sorts by it (H2).
- **Ink money panel.** `MaropayMoneyPanel` is the first consumer of the `--ink-panel-*` pair at page scale. The skin
  sets the text aliases (`--text-*`, `--on-surface*`) on its root, so token-driven children (`MaropayMoney`, labels)
  take the pair without per-component overrides — the pattern to reuse for any inverted surface. A proportional bar,
  legend and timestamp were removed as noise (H3).
- **Vertical timeline.** `MaropaySetupTimeline` (discs on `--pos`/`--on-pos`, `--neg-soft`/`--neg-ink`, connector on
  `--border-default`) over a pure `setupTimeline`. The DS still has no generic vertical stepper; if a second product
  needs one, lift this into `Mp*`.
- **Headless step cards.** `MpWizardStepCard headless` keeps an sr-only heading so the wizard's outline stays
  h1 → h2 → h3 when the shell's header carries the step. `DIAL_CODES` joins `COUNTRY_LABELS` in the model.
- **Storefront receipt.** `StorefrontReceipt.vue` (out of system, P4-8): till-slip card, the card actually typed
  (`cardLabel` → `CheckoutSession.cardLabel`), `shopperReference`, a 10-second way back (paused on hover/focus,
  cancelled by a key, off under reduced motion, never twice per receipt).
- **Gotchas recorded.** A container query can't target the container itself (put the grid on an inner wrapper); a
  `<style scoped>` without `lang="scss"` silently drops `#{$mp-layout-*}` media queries; dark mode in the app is
  `localStorage['app-theme-mode']`, not `prefers-color-scheme`.

Gates at the end of the pass: 182 Maropay tests, type-check, build, Storybook build, contrast 272/272, axe 0 on each
surface (the only notes left are pre-existing: `MpWizardSteps`' role, the Da Vinci bot's tooltips), no horizontal
overflow at 375, dark checked.
## Dark studio gutter — 2026-10-14

Owner's dark-mode screenshot: the gutter behind the rounded content frame read as a black band, unlike light.
Nothing painted black — `v-main` sat on the canvas token (`#17191C`) while the sidebar, app bar and frame all
painted the L1 surface (`#1F2226`), so the gutter was the darkest fill on screen. Light studio already dissolves
its gutter into the nav gray (`shell-variants.css`, the `.v-main` rule) and its comment declared dark out of scope.
- **Fix:** the same rule for `html[data-theme="dark"][data-shell="studio"] .v-main` → `--mp-nav-surface`. Measured
  after: sidebar, app bar, gutter and frame all `rgb(31, 34, 38)`; light untouched (`#eaedf2` / frame `#f9f9f9`).
  The frame is now told apart by its hairline and the stipple, exactly as cards already were inside it.
- **Considered, not taken:** lifting the dark frame one tier to `--surface-raised` (`#24272C`) so it floats as
  the light one does. Previewed in the browser — the 1.08:1 step is not perceptible at the screenshot's crop, and
  it would put L1 cards a hair darker than their bed. Classic/rail dark shells (no frame) keep the canvas gutter by
  design: the canvas→card step is the ladder's largest.
- **Follow-up the same day (owner):** "make the dotted bed behind the cards ~20% darker" in dark. The bed now
  paints `--surface-canvas` (`#17191C`, ≈26% darker per channel than the `#1F2226` it was on), so the dark ladder
  reads canvas bed → L1 cards → L1 nav and gutter around it; the stipple stays on-surface at 0.08. Light bed
  unchanged (`#f9f9f9`).
- **Sidenav:** the group divider after Service (the one closing Marketing … Service, above Da Vinci AI) is removed
  in both themes at the owner's request; the dividers after Analytics, Products and Da Vinci AI stay.
- **Sidenav brand hairline (dark):** the gray skin already clears the `.sidebar-header` border so the brand sits on
  the panel; the dark skin kept the base rule's line under MAROPOST. `sidebar-dark.css` now clears it the same way.

## WCAG 2.2 AA fixes, steps 1–3 — 2026-10-16

Fix order steps 1–3 from `docs/ui-system-audit/04-wcag-compliance-2026-10.md` (the 2026-10-15 audit, on branch
`claude/wcag-compliance-check-c3372b`). One commit per finding; each re-checked with axe-core 4.12 in the dev app.
Contrast was measured from computed styles, because axe `color-contrast` is unreliable in the hidden pane.
**W-09 (outlined-button border) is untouched:** it is still waiting on a design decision.

- [x] **W-01 sidebar names and roles** (`AppSidebar.vue`). Vuetify turned every nav item with `:value` into a
  listbox `option` with `aria-selected`, inside `role="list"`.
  - `:value` is dropped; the active state was already explicit through `:active`.
  - The nav `v-list` is now `role="group"` with `aria-label="Main navigation"`, because its children are links,
    buttons and separators.
  - Rail flyout activators and expanded parent rows are `role="button"`. The parent rows also carry
    `aria-haspopup` / `aria-expanded`.
  - Rail items and the rail Apps link get `aria-label` set to the group title.
  - Result: axe finds 0 violations in the sidebar, in both rail and expanded mode.
  - Side effect: clicking a rail icon no longer leaves Vuetify's "selected" tint on it. It was never the
    active-module marker.
- [x] **W-02 page titles.** New helper `src/composables/usePageTitle.ts`.
  - `router.afterEach` sets `<route name> · Maropost` as a fallback, so `SalesOrders` becomes "Sales orders".
  - A level-1 `MpPageHeader` then replaces that with its own heading. `index.html` now says `Maropost`.
- [x] **W-05 app-bar combobox** (`AppBar.vue`). The `role` prop on `v-text-field` painted `combobox` on both the
  input and the `.v-field` wrapper.
  - The role is now set on the `<input>` alone, on mount. A ref on the field doesn't work here, because the
    menu activator's own ref overwrites it.
  - Result: axe `aria-required-attr` is 0.
- [x] **W-03 hint opacity** (`settings-form.scss`).
  - Added `.v-input:not(.v-input--disabled) .v-messages { opacity: 1 }`. Vuetify's 0.6 opacity had faded hints
    to 2.56:1.
  - Added `background` / `surface` / `surfaceOverlay` × `textMuted` pairs, light and dark, to `$contrastPairs`.
  - All six pass; the lowest is dark overlay at 4.70, so `textMuted` is unchanged. contrast:check: 278/278.
  - Measured on Contacts › New: 5.93:1 in light, 4.70–6.26:1 in dark.
- [x] **W-04 table select boxes.** The ProductsList `#header/#item.data-table-select` override is now on every
  `show-select` table. That covers the 10 audited routes, gift cards, registers, staff, synonyms, optimize on open,
  image library, `/templates/list`, Patterns/Data Table and MpDataTableToolbar › In context.
  - The header box gets `:aria-checked="undefined"`. Vuetify's `aria-checked="mixed"` on a native checkbox
    fails axe `aria-conditional-attr`; this was confirmed on ProductsList. The same line is added to the 8
    existing overrides.
  - The pattern docs (story text and template spec) now describe the slots.
- [x] **W-06 progress names.**
  - The 23 hand-placed `v-progress-*` elements now carry a value label, or `aria-hidden` where the same words sit
    next to them.
  - The sidebar Get-started count moves into the button's name.
- [x] **W-07 wizard steps** (`MpWizardSteps.vue`).
  - Non-current steps changed from `rgba(on-surface, 0.5)` to `--text-secondary`.
  - Measured on Products › New: 6.33:1 in light (was 3.3) and 9.39:1 in dark (was 4.4).

### Follow-ups this opens
- **W-08** is listed in the report's step 2 but was not in this session's brief. It covers the rail-active,
  warning-on-canvas and builder-chip pairs, and needs token nudges.
- **Vuetify-internal loaders still have no name:** the `v-btn :loading` spinner (29 sites) and the field
  `loading` bar. Neither takes a label prop, so the fix is a `#loader` slot per site or a shared wrapper.
- **The app-bar search palette didn't open** on focus or typing in the hidden browser pane, with or without
  this change. This needs a check in a visible window.

## WCAG 2.2 AA fixes, W-08 … W-19 — 2026-10-16

This is the rest of `docs/ui-system-audit/04-wcag-compliance-2026-10.md`, done after the owner said "fix all and push".
There is one commit per finding, and each was re-verified in the dev app or Storybook. axe-core 4.12 was used for
structure; contrast was measured from computed styles. Gates at the end: type-check, build, contrast:check 296/296,
test:maropay 182/182, test:catalog 22/22.

- [x] **W-08 near-miss pairs.**
  - Three light tokens are 1.5–7.5% darker:
    - `primary` #0073AB → #0071A8
    - `success` #1a7f54 → #197a51
    - `warning` #a8630f → #9b5c0e
  - Primary is the brand fill, so this is a deliberate visual change: buttons and links shift by about 1%.
  - 18 new `$contrastPairs` entries cover {primary, success, warning} × {background, surface, surfaceVariant}, in
    light and dark.
  - MpBuilderShell's status chip now uses the declared `--pos-soft`/`--pos-ink` and `--warn-soft`/`--warn-ink` pairs.
  - The journey-builder palette labels and the MpBuilderPreviewDialog story caption use `--text-secondary` instead
    of opacity.
  - Measured: rail active 4.53, canvas chips ≥4.94, palette 5.35, builder chip 7.64.
- [x] **W-09 outlined borders (own commit, revertable alone). Closes A11Y-002.**
  - `.v-btn--variant-outlined` and the MpDataTableToolbar search pill now use `--border-strong`, the field-border
    token already gated at 3:1 (controlBoundary), so the toolbar row stays one family.
  - Measured: 3.28–3.45:1 in light, 4.22–4.66:1 in dark.
  - The A11Y-002 comment in MpDataTableToolbar is rewritten to describe this.
- [x] **W-10 nested interactive content.**
  - Apex chart wrappers are now `role="group"`, not `img`. Apex renders its own focusable SVG and legend buttons,
    which `img` hid.
  - **API added: `MpListRow #actions`.** On an interactive row the body becomes the link or button, stretched over
    the row with `::after`, and the actions sit beside it. NotificationRow uses it for the download button.
  - StorefrontPreview sections drop `role="button"` and get a stretched "Edit <section>" button instead.
- [x] **W-11** The Da Vinci history drawer now gets `inert` whenever it is `aria-hidden`.
- [x] **W-12** The storefront carousel dots and search submit now have 24px targets, drawn with `::before`. The visual
  mark is unchanged and dot centres sit 24px apart.
- [x] **W-13** These scroll areas are now `tabindex=0` groups with a name: the dashboard table widget, the
  MpWizardShell body and the MpBuilderPreviewDialog stage.
  - Left as is: the Form Fields many-options select. It's Vuetify's managed listbox, reached with the arrow keys.
- [x] **W-14 rail focus order.**
  - Tab, Enter or Space on a rail icon whose flyout is open moves focus into the flyout. Vuetify returns focus to the
    icon after the last item.
  - A one-shot flag stops the icon's open-on-focus flyout from catching the next Tab.
  - **This also fixes a W-01 regression.** With `:value` gone, Vuetify stopped treating the hover-menu icons as
    clickable, so they lost their tabindex. They are marked `link` again.
- [x] **W-15** The app-bar icon buttons, and the mobile hamburger and search buttons, keep the shared 2px
  `--focus-ring` on `:focus-visible`.
- [x] **W-16 — documented, no change.** A closed `v-tooltip` keeps its overlay root with `role="tooltip"` and hides
  the content. The role is set on Vuetify's root, which neither props nor defaults can reach, so there is no cheap
  global fix. Every icon button checked has its own `aria-label`.
- [x] **W-17** Settings › General's profile-image actions now wrap. At 320px, Remove sits inside the frame.
- [x] **W-18 structure.**
  - 11 nested `<main>` elements became `div`s, so `v-main` is the only main landmark.
  - Actions, thumbnail, open and expand columns get a header name that is hidden visually: 78 headers using
    `headerProps: { class: 'mp-th-sr' }`, with the rule in global.scss.
  - MpBuilderShell's title is an `<h1>`, and so are the theme builder and code editor titles. The journey and
    landing-page builders get a screen-reader-only `<h1>`.
  - App Store card titles changed from h3 to h2. Product edit's MpFormSections use level 2.
- [x] **W-19 store preview isolation.** `storefrontThemeVars` now derives `--sf-on-brand` from the store's own brand
  colour (near-black or white, whichever has more contrast), so the admin's `--accent-on` no longer reaches inside
  the preview. "See More" in dark: 11.62:1, was 1.43.

### Follow-ups this opens
- **Pages with no `<h1>`:**
  - Settings pages use `MpPageHeader :level="2"`. Their `document.title` also falls back to the route name, for
    example "Settings general".
  - Ask Da Vinci has a custom hero.
  - Both are outside the audit's W-18 list and need a call on heading levels.
- **Vuetify-internal loaders (still open from steps 1–3):** the `v-btn :loading` spinners and the field loading bar.
- **Screen-reader pass:** none was done; the audit's "What this does not prove" section still applies.

## POS cashier pass (AU / CA) — 2026-10-27

Sale screen of `/retail/pos-preview`, reviewed for a counter cashier in Sydney or Vancouver (70% iPad, 30% Android
tablet). Totals now come from a pure model, `src/views/Retail/pos/saleModel.ts`, tested in `tests/pos/sale.test.ts`
(`npm run test:pos`). Every visible totals row adds up to the Charge amount; the test checks 300 random baskets in
6 markets.

- [x] **Totals reconcile.**
  - AU/NZ GST is included in prices and shown as "Includes GST $x" under the total.
  - CA tax is added on top as separate rows: BC GST + PST, ON HST, QC GST + QST.
  - Coupons and whole-sale discounts are children of "Discounts", not extra rows to subtract.
- [x] **Item-level discount notes.**
  - Automatic promotions and manual line discounts (% or $, with a required reason) show as notes on the line, each with an icon and its amount.
  - The line shows its final total, with the catalog price struck through.
- [x] **Stock before the tap.**
  - Tiles and variant rows carry Low / Out-of-stock badges.
  - Adding past what's on hand opens a sheet with "Sell anyway" or "Check other stores". An oversold line keeps a "1 more than in stock" note.
- [x] **Coupons are checked at the counter** against `commerce.promotions`, with a reason a cashier can say out loud: expired, online-only, switched off, limit reached.
- [x] **Cash:**
  - AU/CA cash totals round to 5c; card stays exact.
  - Quick-tender amounts and change due are shown.
  - The change line and the charge button are pinned to the bottom of the sheet.
- [x] **One customer sheet for New and Edit.** It is used from three places: Customers › New customer, "Create new customer" in the
  sale's picker, and Edit (from the cart chip or a profile). Every path gets the same checks:
  - first and last name as separate fields;
  - phone checked for the store's country;
  - a number typed with `+` and a country code is accepted at any store (a visitor's number), and every number is saved
    with its country code;
  - a duplicate email or phone offers the existing profile ("Use" from the sale, "Open" from Customers);
  - receipt and marketing consent are separate switches, all off by default;
  - unsaved changes are guarded.
  Create prefills from the search query (email, number or name). From the sale it reads "Create & add to sale".
- [x] **Accessibility floor on the Sale, cart and payment surfaces:**
  - status text uses ≥4.5:1 inks;
  - 44px targets;
  - labelled cart actions, with Clear set apart and undoable;
  - Charge is a real `disabled` button;
  - a polite live region announces adds, stock warnings and scan misses;
  - `aria-current` on the rail.
- [x] **Fixed: collection chips now filter the Sale catalog.** They were dead before.

### Renames and breaking changes
- **`MpSegmentedControl`** now renders `role="group"`, so its `aria-label` names a real group. This applies to every consumer.
- **`RetailLocation.region?`** is a new field. New store **`loc-robson`** (Robson Street, Vancouver BC), with two registers, staff member `assoc-9`
  and two Vancouver loyalty customers. The POS channel now includes it.
- **PosPreview:**
  - `posSettings.taxInclusive` is removed (tax follows the location);
  - `discountPct` is replaced by `orderDiscount` + `appliedCoupon`;
  - `customerName` is now derived from the attached profile;
  - `fmt()` formats in the location's currency.
  - "Add custom sale" opens a name-and-price sheet instead of adding a silent $25 line.
  - The page-level "New customer" `MpDialog` and the picker's inline create form are deleted. `newCustomerOpen`,
    `newCustomerDraft`, `saveNewCustomer`, `customerPickerMode` and `createAndAttachCustomer` are gone.
  - `saveCustomerEdit` is now `saveCustomer`.
  - The model's `normalizePhone` is replaced by `canonicalPhone`, which produces "+<country code><number>".
  - `$pos-muted` is now `#646b78` (was `#6b7280`, 4.40:1 on `$pos-bg`).
  - Bondi Junction stock is pinned for SNEAK-A1 (0) and BAG-LTH (2), so the default store shows every stock state.

### Not done here (native app / follow-ups)
- Dynamic Type and Android font scaling, safe areas, VoiceOver/TalkBack grouping, scanner focus while a sheet is open, haptics. These live in the
  native app; see the audit report.
- GST-free lines, CA status-card exemption, fr-CA copy, age-restricted items, split tender, returns, manager PIN
  above a discount threshold, and a real Park & resume list.

## Retail receipt templates — 2026-10-27

Retail › Receipts is now a receipt-template gallery, built on the landing-page template pattern:
Library | My templates, a Blank card first, and Customise opening a designer in `MpBuilderShell`. It
mirrors the live app's Retail › Template screen: Standard, Compact (58 mm), Detailed and Branded,
plus your own, each with Customise / Assign / Delete and "Based on …" lineage. A template is
assigned to a **POS channel**. Each store fills in its own tax and legal lines, so one template
works in Sydney and Vancouver.

- [x] **Receipt model:** `src/views/Retail/receipts/receiptModel.ts`, tested in `tests/pos/receipt.test.ts`
  under `npm run test:pos`.
  - It renders a sale at real printer widths: 48 columns at 80 mm, 32 at 58 mm. Long names wrap.
  - Totals come from the sale model, so a receipt always matches the Charge amount.
  - AU prints TAX INVOICE, the ABN and "Includes GST". CA prints the GST/HST number, with GST + PST
    (or HST) on top. Cash shows rounding and change. Gift receipts hide every price.
- [x] **`ReceiptPaper`** (`src/components/retail/`, story under Product/Retail): the receipt as
  thermal paper. It stays white in both themes because real paper does, using the light surface/ink
  token pair. It's used for gallery thumbnails, the designer canvas and the POS receipt sheet.
- [x] **Gallery:**
  - live thumbnails, and "Used by POS Store" / "Not assigned" chips;
  - an Assign dialog that says what changes per channel;
  - Delete confirms which channels fall back to Standard;
  - Delivery settings move into a drawer.
- [x] **Designer** (`RetailReceiptDesigner`, `builderShell`):
  - sections can be reordered, hidden, removed or added; Store, Items and Totals are required;
  - 80/58 mm, a Bondi (AU) / Robson (CA) preview, and a gift receipt toggle;
  - explicit Save with a leave guard, because a template can be printing at live registers;
  - the toolbar says where it prints;
  - a ready-made template opens as your copy.
- [x] **POS end to end:**
  - Print and Email receipt render the sale from the channel's template, captured before the cart
    clears.
  - Print names the register's paired printer. With no printer it says so and offers email.
  - Email uses the attached customer's address, or asks for one and checks it.
  - POS Settings shows the template in use instead of its own footer field.
- [x] The "Receipt template" setup items on Retail Home and the POS channel page now go to Receipts,
  not Settings.

### Renames and breaking changes
- **`ReceiptSettings`** drops `headerText`, `footerText`, `showLogo` and `showTaxNumber`, which are now
  template sections. It keeps `defaultDelivery`, `emailSubject` and `giftReceiptsEnabled`.
- **`RetailLocation`** gains `phone?` and `taxId?`: an ABN for the AU stores, a BN/RT for Robson, and a
  GST number for Newmarket.
- **New store state and actions:** `receiptTemplates` (custom templates), `receiptAssignments` (channel →
  template; POS Store prints Standard and Mall Kiosk POS prints Compact), `createReceiptTemplate`,
  `updateReceiptTemplate`, `deleteReceiptTemplate`, `setReceiptTemplateChannels`, `templateForChannel`,
  `channelsUsing` and `receiptLocationFor`.
- **PosPreview:** `posSettings.receiptFooter` and the hard-coded receipt mini-preview are removed.
  `completeApproved()` now takes the delivery (`'print' | 'email' | null`).
- **`saleModel`** exports `isEmail`.

### Not done here
- Reprinting a past sale from POS History still shows a toast. Orders don't store their discount and tax
  breakdown, so the receipt can't be rebuilt faithfully yet.
- Logo upload: the logo section draws the brand initials.

## Receipt designer — benchmark follow-ups — 2026-10-28

This round compared our receipt designer with Shopify POS, Square, Clover, Lightspeed X/R-Series, Toast, Revel, Heartland, Odoo, Loyverse and SumUp, plus the ATO, CRA, BC PST and Revenu Québec rules and Epson/Star printer specs. The benchmark report artifact has the full write-up.

- [x] **Templates survive a reload.** Custom templates and channel assignments are saved under `mp.retail.receipts.v1`, using the `useDashboards` pattern. Data read back is shape-checked with `isReceiptTemplate`. A designer deep link such as `/receipts/rt-2/design` used to open on "doesn't exist" after a reload; it now loads the template.
- [x] **ATO: AU tax invoices of $1,000 or more name the buyer.**
  - The Buyer row (and Buyer ABN) prints inside the store block, which can't be hidden.
  - The POS payment sheet shows a notice when there is no customer on the sale.
  - The POS receipt sheet has buyer name and ABN fields that update the receipt as you type.
- [x] **58 mm stays at 32 columns.** Epson fits 35 in Font A, but Star prints narrower, so 32 is the width every supported printer can print. This is documented on `COLUMNS` and in the designer.
- [x] **New sections:**
  - **Promotion:** coupon picker from POS Promotions, headline, code as text, barcode or QR, valid-until or N days, and a minimum spend.
  - **QR link:** a label and an `https://` URL.
- [x] **New toggles:** "Points earned" (customer) and "You saved" (totals).
- [x] **Placeholders:** `{{store}}` and `{{first_name}}`, with a chip to insert each.
- [x] **Logo upload:** PNG or JPG under 1 MB, scaled to at most 576 / 384 dots, then Floyd–Steinberg dithered to 1-bit. It's previewed exactly as it will print. The helper is `src/views/Retail/receipts/logoImage.ts`.
- [x] **Designer Test menu:** print a test receipt to any register with a printer, or send a test email. Both send what's on screen, saved or not.
- [x] **Reset to [base]:** shown for templates based on a library template. The name and assignments are kept, and the reset still needs Save.
- [x] **New seed coupon:** BACK15 ("Come back 15%", POS, active). It prints on receipts and can be redeemed at the register.

### Renames and breaking changes
- `SectionKind` gains `promo` and `qr`.
- `SectionSettings` gains `image`, `showPointsEarned`, `showSavings`, `headline`, `code`, `codeFormat`, `validUntil`, `validDays`, `minSpend`, `label` and `url`.
- `ReceiptSale.customer` gains `pointsEarned`, and `ReceiptSale` gains `buyer`.
- `sampleSale()` now includes `pointsEarned: 147`.
- POS: `receiptSheet` holds the sale and re-renders through `receiptDoc`.

### Not done (in the report)
- Sale / Gift / Return and Printed / Email preview modes.
- Québec French receipts and the QST number.
- Marking GST-free lines.
- Per-location template overrides.
- Reprinting from History.

## POS design system in Storybook — 2026-10-28

The register's look gets its own group, **Product › POS** (Overview, Foundations, Components, Patterns), built from real components the register itself uses, so Storybook and `PosPreview` can't drift.

- [x] **Tokens.** `color.light.pos.*` (18 colours: ink, onInk, muted, hairline, surface, background, subtle, scrim, accent, onAccent and the accent/success/warn/danger Ink + Soft pairs) and `component.pos.*` (touchTarget 44, touchTargetLarge 52, thumb 44, tileImageHeight 88, radius control/card/sheet). Light-only by design: there is no `color.dark.pos`. 21 pairs added to `$contrastPairs`; all pass. `PosPreview`'s `$pos-*` SCSS variables now point at the tokens.
- [x] **Components** in `src/components/pos/`, named after the POS Figma kit (`2sd3oLBQHRXDE5KUwMgiPB`): `PosButton`, `PosChip`, `PosBadge`, `PosTierChip`, `PosNotice`, `PosField`, `PosProductTile`, `PosCartLine`, `PosTotals`, `PosCustomerChip`, `PosTenderRow`, `PosSheet`, plus `posArt.ts` (`posArt`, `posInitials`, `posStock`). Each has Default / Variants / Sizes / States stories on a `posSurface` frame.
- [x] **Foundations:** POS Colors (palette plus every enforced pair with its ratio, read from `$contrastPairs`) and Type & Targets. **Patterns:** Cart and Line discount sheet. **Overview** MDX with the rules and the Figma mapping.
- [x] **PosPreview composes the components.** It drops from 6,284 to 5,111 lines. Before/after captures of 16 states on the iPad and Android tablet frames match, apart from the fixes below.
- [x] **Fixes on the way:**
  - Every sheet is a modal dialog named by its title, keeps Tab inside (`useFocusTrap`, as `MpDialog`), closes on Escape and returns focus to its trigger. The variant, line-action, customer-picker, other-locations, transaction and payment sheets had no dialog role.
  - The quantity stepper (32 → 44), empty-cart chips (~30 → 44) and sheet close buttons (26 → 44 hit area) reach the touch target.
  - The Products view's Add to Cart is disabled for real when out of stock (it was disabled by class only).
  - Stock badges, sale statuses, tier chips, the danger ghost button (`#dc2626`) and the grey icons (`#6b7280`, `#9ca3af`) use contrast-checked tokens. Stock badges carry an icon.
  - Sheet titles go from 13 to 15px and wrap to two lines instead of truncating ("All 3 on hand are already on the sale").
  - The customer picker's Remove is a 44px danger ghost button (it was a 26px grey text button).

### Renames and breaking changes
- `ReceiptPaper` story: `Product/Retail/ReceiptPaper` → `Product/POS/Components/ReceiptPaper`.
- `SwatchGrid` moved out of `Foundations/Colors` into `src/stories/Foundation/SwatchGrid.ts`.
- New story frames in `src/stories/decorators.ts`: `posSurface`, `posScreen(height)`.
- `useFocusTrap` no longer pulls focus to the panel when the host already focused something inside it on open (the customer picker focuses its search box). `MpDialog`, `MpFormDrawer` and `DvHistoryDrawer` behave as before unless they do the same.
- `PosPreview`: `tileGradient` → `posArt`, `customerInitials` → `posInitials`, `stockBadge()` → `posStock()` (returns `{ label, tone, icon }`); `STATUS_PILL_META` entries carry `tone` instead of `cls`. "In Stock" now reads "In stock". VIP tier text is white on ink (was teal).
- Removed `PosPreview` classes: `.pos-chip`, `.pos-product-tile*`, `.pos-tile-stock`, `.pos-customer-chip*`, `.pos-empty-chip`, `.pos-line*`, `.pos-line-note*`, `.pos-total-row*`, `.pos-icon-btn`, `.pos-qty-btn`, `.pos-secondary-btn`, `.pos-charge-btn*`, `.pos-status-pill`, `.pos-tender-row*`, `.pos-sheet-cancel`, `.pos-receipt-action*`, `.pos-variant-overlay`, `.pos-variant-sheet*`, `.pos-stock-badge`, `.pos-tier-chip`, `.pos-inline-alert`, `.pos-link-btn`, `.pos-line-sheet__{field-label,input,textarea,hint,primary,ghost}`. New layout hooks: `.pos-sheet-list`, `.pos-sheet-thumb`, `.pos-group-label`, `.pos-chevron`.

### Not done here
- The payment sheet keeps its own centred shell (it is a dialog now, but not a `PosSheet`).
- The Figma kit's **POS Tokens** collection (28 vars) predates `color.light.pos.*` and needs re-syncing to it.
- Customer, Settings and History rows, the smart-grid tile and the rail are still inline in `PosPreview`.

## Receipts gallery — preview, no Blank card — 2026-10-28

- [x] **No Blank template card** (PR #7). The header's **Start from scratch** already did the same thing; the library now opens on Standard.
- [x] **Preview.** Each card's thumbnail is a button with a visible Preview pill (no hover needed on a tablet). It opens an `MpDialog` with the whole receipt at full size, the designer's Bondi (AU) / Robson (CA) switch and a Gift receipt toggle, plus Customise in the footer.

### Renames and breaking changes
- `ReceiptDesigner`'s local `SAMPLE_STORES` → `PREVIEW_STORES`, exported from `receiptModel.ts` and shared with the gallery.
- `.receipt-card__media` is a `<button>` now (was an `aria-hidden` div); `.receipt-card__media--blank` is gone.

## POS register gestures — 2026-10-29

The register is a touch device (70% iPad, 30% Android tablet), but every action was a tap. Each gesture is a shortcut with a tap or keyboard twin (WCAG 2.5.1); the thresholds live in `src/components/pos/posGestures.ts`, tested in `tests/pos/gestures.test.ts`.

- [x] **Swipe left to remove** (`PosCartLine`). A partial swipe reveals a red Remove; past half the row (or a flick from past the action) removes the line at once. `PosPreview` removes it with the existing Undo toast. A vertical drag still scrolls the cart; one line is revealed at a time.
- [x] **Long press a product tile → quick look** (`PosProductTile` emits `hold`; also right-click and Shift+F10 / the Menu key). The sheet shows the variant, stock here and at every other store, and a quantity: "Add 3 to sale" in one go. If the store is short, an inline warning and "Add 3 anyway" replace the separate oversell sheet; the line gets its usual "N more than in stock" note.
- [x] **"N in sale"** on Sale-screen tiles once the product is on the sale. It takes the "N variants" pill's place: at the tablet breakpoint the grid's three columns leave tiles near 100px wide, room for one flag.
- [x] `PosProductTile` stories fill their grid column (`itemClass: 'w-100'`). A `<button>` shrinks to its content in a block cell, so the Low stock badge was clipped there before.
- [x] **Drag a sheet down to close** (`PosSheet` grabber and header): past 30% of its height or a flick; a shorter drag springs back. The body never drags.
- [x] **No text selection on a long press.** Cart lines and tiles set `user-select: none` and `-webkit-touch-callout: none`. A long press on a cart line used to highlight its SKU.
- [x] **Haptic tick on Android** (`navigator.vibrate`) when a hold fires or a swipe removes a line. iPad Safari has no vibration API.

### Renames and breaking changes
- `PosCartLine`: `inheritAttrs: false`. Attributes (`aria-label`, `data-line-id`, …) land on the tappable `.pos-line__face`, not the outer `.pos-line`. New emit `remove`. `PosLineNote` moves to the component's plain `<script>` block (same export).
- `PosProductTile`: `click` is a declared emit (it no longer falls through to the button), so a hold can drop the click that ends it. New emit `hold`, new prop `inSale`.
- New token `component.pos.swipeAction` (88). New contrast pair `pos.dangerInk × pos.onInk` (6.47:1; also covers `PosButton tone="danger"` primary).
- `PosPreview`: `addToCart(item, qty = 1)` and `pushLine(l, qty = 1)` take a quantity; `removeLine(line)` is the one removal with Undo (the sheet's Remove and the swipe share it).

### Not done here
- The payment sheet and the phone cart slide-up are not `PosSheet`s, so they don't drag to close yet.
- Hold-to-repeat on the quantity buttons and a typed quantity were offered and not picked.

## MpRichTextArea + MpTagChip — 2026-11-05

- [x] Added **MpRichTextArea** (Molecule; Tiptap 3.32 — toolbar, link popover, Insert tag `{{KEY}}`) and **MpTagChip** (Atom; the eight service-desk tag swatches). New tokens: `color.{light,dark}.tag.{sky,green,slate,amber,violet,blue,orange,red}.{container,onContainer}` (16 text pairs in `$contrastPairs`, 6.37–10.07:1), `component.field.borderWidth` (1) / `borderWidthActive` (2) and `component.menu.formWidth` (320). No renames.

## MpSplitPane + inbox one-container layout — 2026-11-06

- [x] Added **MpSplitPane** (Molecule; WAI-ARIA window splitter — pointer drag, ←/→ by 16, Home/End, Enter/double-click reset; renders clamped to `min … container × maxRatio` without overwriting the user's width; `stacked` for narrow screens). New tokens: `layout.inboxListMinWidth` (320), `layout.splitHandleWidth` (12), `component.menu.panelWidth` (360) and `component.menu.panelMaxHeight` (420) for the inbox `TicketViewSwitcher` (Product tier). The Service inbox list and ticket now share one card. No renames; Tickets bulk "Delete" is now "Move to trash" (copy only).
- [x] 2026-11-06: **MpConfirmDialog** gains `cancelLabel?` (default "Cancel", non-breaking) — a "Cancel" next to "Cancel order" read as two ways to cancel; the ticket's order panel uses "Keep order". New Product component `TicketOrdersPanel` (ticket → Commerce order drill-in).

## MpMenuItem disabled semantics — 2026-11-10

- [x] **MpMenuItem** now sets `aria-disabled="true"` when it is disabled. `v-list-item` only adds a class, so screen readers never heard "dimmed", and axe flagged the greyed label for contrast because nothing marked it as an inactive control (WCAG 1.4.3 exempts those). This fixes every disabled action-menu item, including the orders panel's Refund/Cancel and the new view Move up/down. Non-breaking; no renames.
- [x] The Service tickets list and title now use **MpTagChip** for ticket tags (T6), and saved views are reorderable in `TicketViewSwitcher` (T2). Both are Product-tier changes with no DS API changes.
## MpSplitHandle, MpChatBubble actions, MpSectionRail narrow menu — 2026-11-12

- [x] Added **MpSplitHandle** (Atom): the window-splitter separator lifted out of `MpSplitPane`, which now composes it. `side="end"` sizes a pane docked after the handle; the ticket's side panel uses it. `MpSplitPane`'s API, look and `.mp-split-pane__handle` class are unchanged.
- [x] **MpChatBubble** gained an `#actions` slot at the end of its meta row, for a per-message ⋯ menu. Non-breaking.
- [x] **MpSectionRail** collapses to a one-row disclosure at 900px and below ("Settings / Inboxes"), opening the same search, links and footer in a 320px scroll box. Before, its nav list rendered 0px tall there (`flex: 1 1 0` in an auto-height column), so every rail shell lost its navigation on tablets and phones. Wide screens are unchanged.
- [x] New tokens: `layout.inboxRailPanelMinWidth` (260) and `layout.inboxThreadMinWidth` (360). No renames.

## Settings tables fit their own width — 2026-11-13

Measured all nine Settings tables at 375, 768, 901, 1024, 1100, 1280 and 1440px. Before: 23 of 63
table-and-width combinations scrolled sideways, including Inboxes, Users and Audit log at 1440px
(Inboxes squeezed its first column to 112px and hid the row menu off-screen). After: none.

- [x] **`useResponsiveTableHeaders`** can measure the table's own width instead of the window's. A shell provides `TABLE_FITS_CONTAINER`; its tables then drop `hideBelow` columns at `layout.tableColumns{Sm,Md,Lg}` (480 / 720 / 900). `SettingsLayout` provides it: a Settings table is about 800px wide on a 1440px window, so window breakpoints kept every column. Tables outside Settings are unchanged. Also returns `isVisible(key)` so a page can fold a dropped column's content into another cell. Non-breaking.
- [x] Dropped columns fold into the first cell so nothing is lost: Inboxes (default address), Users (roles, status), Audit log (details), Support emails (address, now by table width rather than `xs`).
- [x] One-line ellipses that pinned a column's width now wrap: role description, audit details (two-line clamp, tooltip keeps the full text), user name and email, role chips.
- [x] New tokens: `layout.tableColumnsSm` (480), `layout.tableColumnsMd` (720), `layout.tableColumnsLg` (900). No renames.

## Chatbot new-UI gaps — 2026-11-10

From the "Gaps in Chatbot design in the new UI" call. A migration pass: behaviour and content
change, the builder's frame, rail and cards do not. Roadmap items (auto-sync / resync,
merchant-authored FAQs, configurable pre-chat forms, a full test environment) are not built.

- **Conversations** — the list's count is a link and the row menu has "View conversations";
  both open the new `ChatbotConversations` page (list + transcript, mock data).
- **Edit lands on Knowledge base** (`?section=knowledge`); creation keeps its Appearance-first flow.
- **One brand colour** — `src/utils/brandContrast.ts` derives the ink on the brand fill
  (`onBrand`: black or white) and the brand as text on a surface (`brandInk`: same hue, toned
  until 4.5:1). The widget preview no longer hardcodes `#fff` on `var(--brand)`.
- **Chat bubble text** — configurable, or off for a logo-only launcher; the preview shows the launcher.
- **Knowledge base website source** — `ChatbotSiteCrawl`: find pages → pick → Extract text, with
  crawling / empty / failed / extracting / done states. Sources land Active.
- **Preview** — the composer is live in every scenario tab and answers from the knowledge base
  (`src/chatbot/previewResponder.ts`); order and invoice questions say they need the live store.
- **Sales Channel › Chatbot** — new store-editor section (`StoreChatbot`): linked chatbot summary,
  an add-a-chatbot state, and a plan-limit state.

### Renames and breaking changes

- `QuickPrompt.intent` and `QuickPromptIntent` removed (the assistant infers intent); prompts cap
  at `MAX_QUICK_PROMPTS` (5).
- `ShoppingConfig.greeting` removed.
- `Chatbot.channelId` added; `useChatbotStore.create()` takes an optional `channelId`.
- `KnowledgeSource.entries` added; the builder's "Preview Chatbot" header button and the
  no-op Re-sync button are deleted.
- Builder subtitle now names the open section instead of a fixed "appearance & branding".
- `SalesChannelDetail`'s "Service chatbot" card routes to `StoreChatbot`, not the global list.

### Not done here

- `themeBuilderData.ts` keeps its private `onBrandColor`; it could adopt `brandContrast.ts`.
- The chatbot widget preview is still inline in `ChatbotBuilder.vue` (builder audit B4).
- "CRM" on the call was read as the store association (the Sales channel select in General).

## BKM demo store seed (BKM build S0) — 2026-11-16

First slice of `docs/store-builder/bkm-build-prompt.md`; progress lives in
`docs/store-builder/bkm-build-tracker.md`. The storefront is out of system (P4-8), so nothing
here touches a design-system component.

- **BKM (demo)** sales channel (`bkm-demo`) seeded from one module, `src/storefront/bkmDemo.ts`:
  eight products with variants and generated pack shots, five collections, menus, pages, policies,
  three blog posts and the "BKM" theme.
- **Pure storefront rules** in `src/storefront/` with `npm run test:storefront`.
- **Theme Styles tab** gains a Badges group (sale, custom, sold out).

### Renames and breaking changes

- `ThemeStyles` gains required `saleBadgeColor`, `customBadgeColor`, `soldOutBadgeColor`;
  `storefrontThemeVars` emits `--sf-badge-{sale,custom,sold-out}` and `--sf-on-badge-*`.
- `themeFonts` gains `Figtree` and `Inconsolata` (loaded by the Google Fonts import in `global.scss`).
- `storefrontProducts`, `collectionsOf`, `collectionByHandle`, `productFromHandle` and
  `relatedProducts` (`views/Storefront/storefrontCatalog.ts`) now take a `channelId`.
- `StorefrontContext` gains `formatMoney`; `currency` is the store's own when it has one.
- `Product` gains optional `channelIds` and `imageUrls`; `ProductVariant` gains optional
  `compareAtPrice` and `weight`; `SalesChannel.webStore` gains optional `currency` and `locale`.

### Not done here

- The Styles tab still offers preset swatches only; a custom hex colour cannot be picked.
- `ThemeStyles` has no border colour or accent font yet.

**Renamed 2026-11-17 — the demo store carries a fictional brand.** Sales people show it to other
prospects, so BKM's name is off the screen:

- channel `bkm-demo` "BKM (demo)" → `vitaheal-demo` "Vitaheal (demo)"; theme `theme-bkm` "BKM" →
  `theme-vitaheal` "Vitaheal";
- `src/storefront/bkmDemo.ts` → `vitahealDemo.ts`; exports `BKM_*` → `VITAHEAL_*`, `bkmProducts()` →
  `vitahealProducts()`; `tests/storefront/bkmDemo.test.ts` → `vitahealDemo.test.ts`;
- products: Tranquil → Unwind, Ultra Focused → Clear Focus, Life NAD+ → Daily NAD+, Glow+ →
  Collagen+, Harmonized → Balance, BKM Electrolytes → Vitaheal Electrolytes (flavours Lemon & Ginger,
  Wild Berries); SKUs `BKM-…` → `VTH-…`. Prices, collections and theme values are unchanged.

**Demo pass, part 1 (2026-11-17) — the demo store looks like the reference store, with photos.**

- New theme section kind `image-with-text` (heading, body, button label and link, image side);
  `image-banner` gains a `subheadline` field. Sections and the `collection` block may carry an
  `image` setting (a path under `/public`); there is no builder field for it yet.
- `StorefrontChrome.announcementAboveHeader` (optional): the theme's announcement bar is drawn by
  `StorefrontLayout` above the header on every page, and the home page no longer repeats it.
- Storefront header: `.sf-logo` is pinned to the middle grid column and `.sf-tools` to the last,
  so a store with no social links no longer shows its logo at the start and its cart in the middle.
- Product card shows `imageUrls[1]` on hover and focus; the product page has a thumbnail gallery;
  the checkout summary shows the product photo.
- `vitahealDemo.ts`: products name stock photos instead of generated pack shots (`ProductSeed.shape`
  and `accent` are gone; `photo` replaces them); new exports `VITAHEAL_PHOTO_DIR`, `VITAHEAL_PHOTOS`.
  `src/storefront/packShot.ts` is unused until part 2 (the picture for a product added without one).

**Demo pass, part 2 (2026-11-17) — a sales person can add a product to the demo store, and changes are kept.**

- New component `ProductMediaField` (`src/components/products/`, story `Product/Products/ProductMediaField`):
  the pictures of a product on the product forms. It composes `MpFormField`; tiles are sized from
  `space.48`, and the remove button is the existing `mp-btn--icon`. It replaces two hand-rolled
  upload mock-ups (`.pw-dropzone` in the wizard, `.ped-media` in the editor, which used raw `96px`).
- Product forms: the "Collection" select is now "Collections" (multiple). `ProductDetail.collection`
  stays as the first one. Price fields take their currency affix from the picked store
  (`currencyAffix` in `src/storefront/price.ts`) instead of a fixed `$`.
- `ProductDraftInput` gains optional `collections`, `channelIds` and `imageUrls`.
  `updateProductDraft` no longer replaces a product's collections with `detail.collection`.
- New pure modules and rules: `src/storefront/demoStorage.ts` (`demoSlot`), and in
  `src/storefront/catalog.ts` `storesWithOwnCatalogue`, `channelIdsFor`, `totalStock`,
  `isAvailable`, `withPrimaryCollection`. `inStock` on the storefront now follows `isAvailable`.
- New composable `useProductStores` (stores with their own catalogue, for the product forms and
  the Products list). `useCommerceStore` gains `restoreDemoStore`.
- Sales channel detail: an "Add product" quick action on a store with its own catalogue, and a
  "Store data" card with a restore on the demo store's Settings tab.

### Renames and breaking changes

- The product wizard's stock fields are keyed by `INVENTORY_LOCATIONS` ("Testing",
  "Oxford Warehouse"), no longer by its own "testing" / "Oxford warehouse".
- `vitahealDemo.ts`: seeded products are filed under the category "Beauty & Health" in
  `detail.categories` (it held their collections).

**Demo pass, part 3 (2026-11-17) — subscription plans: edited in the admin, bought in the store.**

- New page Commerce › Subscriptions › Plans (`src/views/Commerce/SubscriptionPlans.vue`, route
  `SubscriptionPlans`), following the list archetype: `MpPageHeader`, `MpDataTableToolbar` with a
  status quick filter, `v-data-table`, `MpEmptyState`, `MpFormDrawer`, `MpConfirmDialog`. The
  Commerce sidebar gains a "Subscriptions" sub-group with "Plans".
- New pure module `src/subscriptions/plans.ts` and script `npm run test:subscriptions`.
- New store `useSubscriptions`; new `src/stores/demoKeep.ts` (`keepInBrowser`), which the commerce
  store now uses for the demo products instead of its own watcher.
- Storefront: new `StorefrontPurchaseOptions.vue` on the product page; cart lines are keyed by
  product and plan (`src/storefront/cart.ts`); checkout has a consent box and repeat-charge rows.
- Product editor: a "Purchase options" card (uses `MpListRow` and `MpStatusChip`), shown for a
  product of a store with its own catalogue or a product that is on a plan.

### Renames and breaking changes

- `useStorefrontCartStore().setQty` and `.remove` take a line key (`lineKey(line)`), no longer a
  product id. `add` takes an optional plan and price as its fourth argument.
- `CheckoutLineItem` (`src/maropay/model.ts`) and `OrderLineItem` gain an optional `plan`.
- A storefront in kronor rounds every amount it shows to whole kronor (`roundForDisplay`).
  Stores in other currencies are unchanged.

**Demo pass, part 4 (2026-11-18) — the shopper journey holds from "View store" to the order in the admin.**

- New pure module `src/storefront/checkoutProfile.ts`: the countries, the region field and the
  sample shopper of a store's checkout, chosen by the store's currency.
- The storefront context (`storefrontContext.ts`) gains `formatExact`, `ownMoneyFormat`,
  `checkout` and `demo`, plus `useExactMoney()` and `useDemoStore()` for the parts the checkout
  shares with the admin's "What shoppers see" preview.
- New store flag `webStore.demo` (Vitaheal only): plain wording in place of prototype notes on
  the checkout, no countdown on the confirmation, the store's name in the browser tab, and no
  "Edit" / "Upload" placeholder buttons on the store's Settings tab.
- Order page (`OrderDetail.vue`): a product photo on each line whose product has one (the
  Products list's `v-avatar` pattern); the address line no longer leaves a stray comma when
  there is no region.
- `StorefrontPreview` gains an optional `products` prop and draws a section's or collection
  block's `image` setting (out of system, like the storefront it draws). `previewProducts` in
  `src/views/Storefront/storefrontCatalog.ts` supplies the products. New story `WithStorePhotos`.
- No new component or token.

### Renames and breaking changes

- `payButtonText` takes an optional fourth argument, the store's money format;
  `StorefrontOfferOptions` gains `format` for the instalment captions.
- `CheckoutSession.customer` and `CheckoutOrderSnapshot.customer` are now `CheckoutCustomer`
  (`src/maropay/model.ts`), which adds an optional `address`. The payment's own `customer` stays
  name and email.
- `CheckoutOrderInput` (`useCommerce`) gains an optional `salesChannel`.
- `formatMoneyParts` and Maropay's `moneyParts` add a no-break space to a symbol that is a
  currency code ("SEK "). Dollar amounts are unchanged.
- The order page and orders list no longer print a fixed "$" for subtotal and shipping: they use
  the order's currency.
- A store in kronor now shows exact amounts at checkout ("585,90 kr"); whole kronor stay on the
  product pages and the cart. This narrows part 3's rounding rule.

**Demo pass, part 5 (2026-11-18) — a subscription can be managed, by its shopper and by the merchant.**

- New pages Commerce › Subscriptions › Subscribers (`Subscribers.vue`, list archetype:
  `MpPageHeader` with `MpFilterTabs`, `MpDataTableToolbar`, `v-data-table`, `MpRowActionsMenu`,
  `MpEmptyState`) and the subscription's own page (`SubscriptionDetail.vue`, detail archetype:
  `MpStatusChip` in `#title-append`, `MpAlert` for paused, cancelled and failed, `MpListRow`
  history, `MpFormDrawer` for the date and the plan, `MpDialog` for cancelling with a reason,
  `MpConfirmDialog` for charging, `MpErrorState` when it is gone).
- `MpStatusChip` gains the type `subscription` (Active, Paused, Cancelled, Payment failed), with
  its story.
- New storefront page `StorefrontAccount.vue` (out of system, like the rest of the storefront).
- New pure module `src/subscriptions/contracts.ts`; new store `useStorefrontShopper`.
- A lone field in an `MpFormDrawer` goes inside `MpFormGrid`: placed straight in the drawer's
  column it stretched to the drawer's full height.

### Renames and breaking changes

- `/commerce/:accountId/subscriptions` now redirects to Subscribers (it redirected to Plans).
- `useSubscriptionsStore` also holds `contracts` and their actions; its `restore()` resets them.
- `CheckoutInput` and `CheckoutSession` gain an optional `renewalOf`; `CheckoutOrderInput` too.
  A renewal order is tagged `Renewal` and starts no subscription.
- `StorefrontChrome` gains an optional `accountHref`. Vitaheal's header now has the account
  tool (`headerTools: ['account']`); its footer and phone menu gain "My subscription".
- `vitahealDemo.ts` now imports the pure rule modules, not only types.

**Demo pass, part 6 (2026-11-18) — the store's chatbot answers shoppers on the store.**

- New storefront component `StorefrontChat.vue` (out of system, like the storefront; it takes
  the chatbot's own colour with `onBrand` from `src/utils/brandContrast.ts` for the text on it).
- New pure module `src/chatbot/storeAssistant.ts`. `previewResponder.ts` now exports `keywords`
  and `hits` for it; the builder's preview is unchanged.
- `useChatbot` seeds the Vitaheal chatbot (fixed id 101, first in the list) and keeps its
  settings and live chats in the browser. No admin page changed.
- No new design-system component, token or story.

### Renames and breaking changes

- `useChatbotStore` gains `recordConversation` and `restoreDemo`; `conversationsFor(101)`
  returns the store's live chats, then the Vitaheal seed.
- The Chatbots list has one more chatbot, first. Other chatbots keep their ids.
- A checkout on a store whose chrome has `accountHref` signs its shopper in (was: only a
  checkout with a subscription line).
- `StorefrontReceipt`'s "Continue shopping" links to "/" through `StorefrontAnchor` (its
  `homeHref` prop is kept for the countdown).

**Demo pass, part 7 (2026-11-18) — a store campaign carries an offer, and reaches the store and the inbox.**

- `StoreCampaigns.vue`: the drawer gains `MpFormSection` "Offer" and an `MpAlert` in place of the
  raw `v-alert`; the campaign name is a button with `mp-link`; the table chooses its columns
  by its own width with `useElementSize` at the `layout.tableColumns*` stops, folding a dropped
  column into a cell that stays.
- New storefront component `StorefrontDiscountCode.vue` and helper `storefrontDiscount.ts`
  (out of system, like the storefront).
- New pure module `src/storefront/campaigns.ts`. No new design-system component or token.

### Renames and breaking changes

- `StoreCampaign`, `CampaignScheduleStatus` and `campaignStatus` now live in
  `src/storefront/campaigns.ts`; `useStoreCampaigns` re-exports them. `StoreCampaign` gains
  optional `offer`, `orders`, `revenue`, `emailCampaignId`.
- `useStoreCampaignsStore` gains `recordUse`, `setEmailCampaign`, `restoreDemo`.
- `useCampaignsStore` gains `restoreDemo` and keeps emails tagged `STORE_CAMPAIGN_TAG`.
- `useStorefrontCartStore` gains `codeFor` and `setCode`; `clear` also drops the code.
- `CheckoutLineItem` and `CheckoutOrderInput` lines gain optional `coupon` and `discountPct`.
- The storefront context gains `campaignMessage`.
- The Campaigns page's subtitle, empty text and delete warning are reworded for every store,
  and its table has Offer, Orders and Email columns on every store.

**Demo pass, part 8 (2026-11-18) — Merchandise Cloud connects for real and reaches the store.**

- `MerchandisingLayout.vue`: the connect card connects (progress line, then a toast) instead of
  routing to itself; its copy names the product count.
- `MerchandisingChannelSetup.vue`: a Disconnect button behind `MpConfirmDialog`. On a store shown
  to prospects, the "Solutions status" switch (which changed nothing) and the prototype note are
  not drawn.
- `SearchPreview.vue` is a working page for a store with its own products (`MpAlert` for a
  redirect, `MpEmptyState` for no query and no results, `MerchProductCard` read-only for results);
  other stores keep the "coming soon" panel.
- `MerchandisingAnalytics.vue`: `MpEmptyState` for a store with its own data.
- `MerchProductCard` and the blacklisting table print the store's own price when the product has
  one, and dollars otherwise.
- New storefront page `StorefrontSearch.vue` (out of system, like the storefront).
- New pure module `src/storefront/search.ts`. No new design-system component or token.

### Renames and breaking changes

- `useSalesChannelsStore` gains `connectMerchandising`, `disconnectMerchandising`, `restoreDemo`.
- `useMerchandisingStore` gains `ownData`, `createSynonym`, `searchRulesFor`, `productEngineFor`,
  `restoreDemo`. `merchProductList` is the store's Commerce products for a store with its own
  catalogue. `MerchProduct` gains optional `priceLabel` and `compareAtLabel`.
- The storefront context gains `searchable`. New route `StorefrontSearch` (`search`); a store
  that is not searchable still gets its not-found page there.
- Every store: the Merchandising connect card's button now connects, and "Add new" on Synonyms
  opens the drawer (both did nothing before).

**Demo pass, part 9 (2026-11-19) — review fixes and the sales film.**

- Storefront: the discount line names what a targeted code covers; a lapsed code is explained
  under the field; the header search box has a focus ring (`.sf-search--ring`) on a store with
  search; the not-found page reads in sentence case on a store shown to prospects.
- Merchandising, for a store with its own data: the pin editor lists real results; the engines
  page has an `MpAlert` naming the engine in use; "coming soon" and "prototype" controls are not
  offered. `merchandisingMenu(accountId, channelId, demo)` drops three pages from the demo
  store's rail.
- No new design-system component or token.

### Renames and breaking changes

- `merchandisingMenu` takes a third argument, `demo`.
- `useStorefrontDiscount` returns `label` and `notice` as well.
- The router reloads the wanted page once when its file is missing after a release.
- New command `npm run demo:video` and script `scripts/demo-video/record.mjs`.

**Preview test pass (2026-11-18) — four fixes from testing the deployed preview.**

- `StorefrontCardFields` keeps every field when several change in the same instant (browser
  autofill). No visible change.
- Cart line buttons name the plan when the line has one ("Remove Unwind, 3-month supply").
- The Vitaheal announcement section has an empty `link`, so the admin drawing no longer shows
  the default "Shop sale".
- The store page's merchandising checklist item reads "Connect merchandising" until it is
  connected (it read "Merchandising connected" in both states).

## Storybook for LiquidSky developers — 2026-11-17

LiquidSky (`@maropost-ui/liquidsky-ui`) rebuilds its `App*` / `The*` / `MpV*` components to this
design and uses this Storybook as the reference. Nothing here used their names, so finding the
design for, say, `AppDialogWrapper` meant already knowing it is `MpDialog`.

- **New page `LiquidSky`** (`src/stories/LiquidSky.mdx`), sorted right after Introduction. It is
  one docs page like Introduction, not a new bucket. It lists every LiquidSky name with its design
  here, grouped Matched / Partial / Not designed yet, with links to the stories, and explains the
  naming, theme and icon differences.
- **"In LiquidSky" line** at the top of the 27 reference docs pages, from the new
  `liquidskyDocs()` in `src/stories/storyTemplate.ts`. Those files also carry a `liquidsky` tag, so
  the sidebar tag filter shows only the reference pages.
- **`liquidskyMap.ts` now covers all of LiquidSky's exported components** (17 → 35 entries, 84 names).
  New entries without measured parts use `parts: []`, as the map already did for empty and
  loading states, so `qa:export` screenshots them and measures nothing.

### Renames and breaking changes

- `liquidskyMap.ts` LiquidSky names corrected to their exported names: `Header` →
  `TheHeader`, `user / account menu` → `TheUserDropdown`. `MpV*` wrapper names were added to the
  existing entries they belong to.

### Not done here

- No per-component spec table on the docs pages (the values are on Foundations › QA Reference).
- No full Lucide → MDI icon map, and no "copy-safe" marker on components.
- Eight groups of LiquidSky components still have no design: `TheAppsDropdown`, `TheTimezone`,
  `AppSplitButton`, `ClassicFolderTree` / `SlVueTreeNext`, `AppNumber` / `AppPriceDisplay` /
  `AppMultiCellValue` / `AppClipboard` (formatting only), `AppExpandableList`, `AppTreeDropdown`,
  `AppGridTable`.

## Storybook review — 2026-11-18

A review of the whole Storybook (three agents reading every story file, and every story opened in a
browser) found 74 stories that threw and rendered blank, a Theme toolbar that did nothing to an open
story, docs pages where every example was a full screen tall, dialogs and drawers stacking open on
docs pages, and a dev server that reloaded the page for each new Vuetify import. It also found
stories that rendered but showed the wrong thing, about 240 duplicate or empty stories, and nine
points from the LiquidSky developers about the reference.

### Check added

- `npm run storybook:smoke` (`scripts/storybook-smoke.mjs`). Builds a copy of the Storybook in
  development mode (`NODE_ENV=development`: a production build compiles Vue's warnings out, and the
  SFC compiler drops `required` from props, so a missing prop would pass unseen), opens every story
  on a clean page and fails on one that throws, logs a console error or a Vue warning, requests a
  missing same-origin file, or renders nothing. Proven with a deliberately broken canary story
  (missing required prop) that it fails on. It also checks that the Theme toolbar changes an open story, that a docs example is not
  a full screen tall, and that every story the LiquidSky map links to exists.
  Before the fixes: 74 of 991 stories failed. After: 810 of 810 pass.

### Fixed in the Storybook itself

- **Router.** The preview router carries `accountId` and stubs any route name a component links to.
  Eleven stories were blank only because of this (AppSidebar in-context, TicketOrdersPanel,
  TrialReviewerPanel, StoreEditorSidebar).
- **Theme and Accent toolbars** now change a story that is already open, and drive Vuetify's global
  theme and `useAppTheme` (three chart widgets and the Da Vinci orb read those, not the nearest
  `<v-app>`).
- **Docs pages.** `.mp-story-canvas` and Vuetify's layout wrap carried a full-viewport minimum
  height into docs, so each example was 800px (MpStatusChip's page was 16,700px). Now only the
  canvas fills the viewport.
- **Dev server.** `main.ts` registered the Vuetify plugin, alias and SCSS prelude a second time, and
  Vite found Vuetify's component imports one at a time and reloaded for each (213 reloads in one
  pass over the stories). `main.ts` now relies on `vite.config.ts`, pre-bundles the Vuetify entries
  and ignores build output. Cold start over 50 stories: 0 reloads.
- **Overlays.** `overlayDocs()` gives an open-on-mount story its own frame on the docs page (45
  stories). Stories whose open state could never be closed now use a local ref and a Reopen button.
- **State leaks.** `isolateStorage` restores `localStorage` when a story unmounts (11 stories);
  toast, notification and folder stories restore their stores.
- **Wrong things shown.** MpKpiCard "hero" used a prop that does not exist; MpErrorState "no retry"
  specimens showed the retry button; MpStatusChip lacked `stock` and `report` and used three labels
  that map to nothing; no MpSectionRail example had an active row; every floating bulk bar landed
  on the same spot; the "narrow container" wizard-steps specimen could not collapse; two AppSidebar
  stories used a drawer outside a layout; `MobileTemporary` could never open its drawer.
- **Bulk action bar.** Every story that shows `MpFloatingBulkBar` (the component, the toolbar, both
  Data Table patterns) now takes its buttons from one helper, `bulkActions()` in
  `storyTemplate.ts`: the same text button, the same label and icon per action (Export was
  `download` in one story and `share` in another), the destructive action last. The folders story
  is the Campaigns page's own bar, Move to folder and Delete (confirmed).
- **Data Table › With Folders** gained Delete (row menu and bar, behind `MpConfirmDialog`); checked
  in a browser: folder filter and "Folder: name" chip, Clear, row and bulk move, delete.
- **QA Reference** loads its spec files by URL (35 Vite warnings per start gone) and links to
  stories in the Storybook it is open in.
- **Docs pages.** Colors groups its roles by family instead of one grid of 230; Typography shows all
  eleven text roles; Radius & Shadows shows only what its headings say; Introduction lists the real
  Product areas; `CLAUDE.md` updated (stale counts, appbar 56px, light primary `#0071A8`, the
  two documentation-only pages, the story helpers).
- Brand spelling in the manager theme, `@storybook/addon-a11y` pinned to 9.1.20, tablet and
  desktop viewport presets, `storySort` lists every live group (Wizard Shell, Chatbot, Onboarding,
  Service, Trial Lab were missing).

### Renames and breaking changes

Stories (no `title` changed; none of the removed ids is referenced by the QA map, any MDX page or
`docs/`):

- 227 story exports removed and 44 added (136 story files edited). Removed: the empty `Variants` / `Sizes` /
  `States` shells in Product (the template now applies to the design-system tiers only, see
  `CLAUDE.md`), near-duplicates in the design-system tiers, and stories folded into a grid.
- Renamed because the component has no `size` prop: `Sizes` → `Emphasis` (MpEmptyState),
  `TabCount` (MpFilterTabs), `RowBaseline` (MpSectionRail), `Limits` (MpSplitPane, MpSplitHandle),
  `HeadingLevels` (MpPageHeader, MpSectionHeader, MpFormSection), `Dimensions` (MpTableSkeleton),
  `DensityAndEmphasis` (MpListRow), `ControlHeight` (MpFolderSelect), `Alignment` (MpFormField),
  `ContainerWidths` (MpFormGrid), `Columns` (MpComingSoonTiles), `SharedControlHeight`
  (MpDataTableToolbar). Other renames: `MpFormDrawer` `WidgetEditFlyout` → `Default`,
  `MpWizardShell` `Measures` → `Sizes`, `MpUsageMeter` `DenseWithHint` → `CompactWithHint`.
- New: `patterns-form-fields--date-field(-open)`, `patterns-data-table--with-folders`,
  `--overflow-cell(-open)`, `product-onboarding-get-started--default` / `--task-open`,
  `product-onboarding-onboardingprogressbanner--*`, `molecules-mppageheader--with-eyebrow` (now the
  breadcrumb reference).
- `sidebarSkin` decorator → `appShell` (also stamps `data-shell` and `data-frame`, the app's
  defaults).

Components and tokens (the app looks the same unless stated):

- `layout.appbarHeight` 60px → **56px**: the height the bar always rendered at. `AppBar.vue`, the
  page-height calculation in `App.vue` and the sidebar header now read the token. Not changed
  because their 56 is not the app bar's: the builder toolbar (`MpBuilderShell`), the Da Vinci
  history drawer; `--copilot-top` in `App.vue` is still a literal 60px.
- New token pair `inkPanel.danger` (`--ink-panel-danger`, `#F4A199`): a destructive action on the
  dark bulk bar was the error red at 3.3:1; now 8.8:1 on the light-theme bar and 5.7:1 on the
  dark-theme bar, in `$contrastPairs`. `MpFloatingBulkBar` applies it to `.text-error` buttons, so
  the destructive action looks lighter in every bar in the app that has one.
- `MpUsageMeter` `dense` → `density: 'default' | 'compact'`.
- `SettingsSection` `compact` → `density: 'default' | 'compact'`.
- `MpIllustration` `size` number → `'sm' | 'md' | 'lg'`; new tokens `component.illustration.size.*`
  (120 / 160 / 180px).
- `MpTagChip` default `size` `sm` → `md`; the three call sites that passed none got `size="sm"`.
- `MpComingSoonTiles` `headingLevel` `'h2' | 'h3' | 'h4'` → `2 | 3 | 4`.
- `MpKpiCard` `trendPositive` now defaults to `true` (it read an omitted value as a downtrend). Two
  Showcase wall cards that showed "+12.4%" and "+0.02%" with a down arrow now point up.
- `AppSidebar.vue`: the default `--sidebar-*` variables are at zero specificity (`:where()`), so
  the skin stylesheets win whatever order the styles load in. See the developer feedback below.
- `.mp-content-frame` and `.mp-main-shell` moved from `App.vue` to `styles/shell-variants.css` so
  Storybook renders the content frame; no rule changed.
- New `OnboardingProgressBanner` (the progress card of Get Started, extracted; Get Started renders
  byte-identical).

### Developer feedback (nine points)

- **TheUnifiedNavigation background.** Cause: the sidebar's own scoped defaults and the skin
  stylesheet had equal specificity, so whichever loaded last won. In the app the skin wins
  (`#eaedf2`); in Storybook the component's lazily loaded stylesheet won (`#f0f0f0`). Fixed in
  `AppSidebar.vue` (above). The reference now measures `rgb(234, 237, 242)` and the app-bar height
  56px. Shell stories also stamp the app's default shell and frame.
- **AppBreadcrumb**: the breadcrumb is `MpPageHeader`'s `eyebrow`; own map entry, story
  `molecules-mppageheader--with-eyebrow` (two and three levels). The note saying Marobase has no
  breadcrumb was wrong and is removed.
- **AppDataTable**: bulk bar buttons and folder functionality, see below.
- **AppDatePicker**: single-date field stories added; the date range stays a separate entry.
- **TheOnboardingScreenChecklists / TheOnboardingBanner**: stories of the real Get Started page and
  of the extracted banner (with the task-page form).
- **AppExpandableList** → the overflow cell story. **AppTreeDropdown** and **AppGridTable** list the
  existing parts to build from; their own designs are not done.
- **Their three limits** (own loading indicator, one-line empty state, label inside the field) are
  recorded on the map entries as "Not required in this phase".

### Decisions needed

- **Bulk action buttons.** The app composes the bar three ways: text buttons (14 bars, the most
  common), white flat pills (11, including Sales Orders and the list template page), tonal (2),
  default (2); none is outlined. The stories now show text buttons, which is also what the QA map
  measures. The template page and Sales Orders should follow, or this should be reversed.
- `AppBar.stories.ts` and `MpFloatingBulkBar` docs now describe what the app does; the
  comparison script (`qa-compare`) measures a floating label that the developers said they keep as
  is. Remove the `label` pair in `liquidskyPairs.ts` if design review should not list it.

### Not done (deferred)

- Tier moves: `MpListRow` → Molecules; `MpFormGrid`, `MpFormSection` → Atoms;
  `MpBuilderPreviewDialog` → Molecules; `SettingsSection` → Molecules or Product;
  `SettingsPlaceholder` → Product. These change story ids and every QA reference file name.
- New Foundations pages (component tokens, motion, layering).
- Stories for 12 Product components with none (`DtRingDonut`, `MaropayMoneyPanel`,
  `MaropaySetupTimeline`, `MaropayStoreMark`, `MaropayStoreNag`, `StoreLineupRow`,
  `StoreManualMethodDrawer`, `StoreProviderDrawer`, `TicketWorkspace`, `TicketWorkspaceActions`,
  `DynamicContentBlockEditor`, `FooterRender`).
- Prop vocabulary: `MpBuilderShell` `leftWidth` / `rightWidth` take raw px.
- `MpMoveToFolderDialog` does not preselect `currentFolderId` when mounted already open.
- Full designs for the tree dropdown, grid table and the other groups in the previous entry.
- `StorefrontPreview` `device="tablet"` has no story (the stories sit in a 720px frame, narrower
  than the 768px tablet width).
- `qa:compare` keys its pairs by story id, so a story borrowed by an interim entry
  (`tree-dropdown`, `grid-table`) shows its own comparison under that card too.
- On a docs page the Controls table cannot drive a story rendered in its own frame
  (`overlayDocs()`); the Controls panel on the Canvas tab does.
- The Figma ledger in `docs/design-system/figma/` still lists the app bar token as 60 and
  `MpIllustration` / `MpUsageMeter` with their old props.

## Demo store registry (store themes, part 1) — 2026-11-19

Groundwork for two more demo stores and a theme library (plan: Northfold apparel, Torqline auto
parts). Nothing a shopper or merchant sees changes on Vitaheal (demo) or any other store; the
checks are `tests/storefront/fixtures/vitaheal-seed.json` (the seed before the change),
`vitaheal-saved-head.json` (browser data the app saved before it) and `vitaheal-app-head.json`
(every Pinia store's Vitaheal rows at the commit before, on a frozen clock: products, campaigns,
search rules and engines, plans, subscribers, the chatbot and its 214 chats, announcement
emails), read by `tests/storefront/demoStoresVitaheal.test.ts` and `demoStoresApp.test.ts`.
`tests/storefront/fixtures/capture-vitaheal-app.mjs` captures the last one again from a worktree.

- **Registry** `src/storefront/demoStores/` (pure): `types.ts` (`DemoStoreBlueprint`,
  `StoreSnapshot`), `index.ts` (`DEMO_STORES`, `demoStoreFor`, `homeBlueprintOf`, `canApplyTheme`),
  `install.ts` (id blocks, `snapshotFor`, `currentBlueprintId`, the `installed` record),
  `vitaheal.ts` (wraps `vitahealDemo.ts`; every `VITAHEAL_*` export stays).
- **Orchestrator** `src/stores/useDemoStores.ts`: `blueprintOf`, `snapshotOf`, `canApply`,
  `attach(channelId)`, `apply(channelId, id)`, `restore(channelId)`. Every store holding part of a
  demo store has `attachDemo(channelId)` and `reseedDemo(channelId)`; those holding history have
  `restoreDemoHistory(channelId)`.
  - `attach` / `attachDemo` bring in a store the stores do not seed on their own (a store made from
    a theme, part 4) as the app starts: each part is seeded as the theme the store runs now has it,
    then what this browser saved for it is read back. Nothing is cleared, history slots included
    (subscribers, chats, chatbot on/off, the Merchandise connection). A second call does nothing;
    `attach` returns false for a store that cannot take a theme. `useStorefront.attachDemo` does
    nothing (chrome is computed when shown); it exists so every store answers the same call.
  - `reseedDemo` clears and reseeds, and is for apply and restore only. It and
    `restoreDemoHistory` attach a store first, so a store not attached yet keeps what it saved in
    its history slots.
  - A seed fix (`seedVersion` bump) reseeds the store first and writes its `installed` record
    afterwards, so in a full browser the cleared slots make room for the record. If the browser
    still refuses it, the next start reseeds the store again. Restore writes the record last too.
- **Shared suite** `tests/storefront/demoStores.test.ts` runs over every blueprint (links, photos and
  credits, fonts, SKUs and variants, real brand names, capabilities, fitment), and over the home
  store's history (its chats' links and brand names; no subscribers on a store without
  subscriptions). Vehicle makes count as real brands outside `.fitment.` rows; "Ram" counts only
  capitalised and never in "ram air". The theme card thumbnail check is skipped until the
  thumbnails are captured.
- **Pure moves**: `src/storefront/handles.ts` (`toHandle`, `productHandle`),
  `src/storefront/themeSections.ts` (section and block catalogues, `createSection`, `createBlock`,
  `storefrontThemeVars`, `onBrandColor`, `themeFonts`; `themeBuilderData.ts` re-exports them).
- **New pure modules**: `variants.ts`, `fitment.ts`, `vehicles.ts`, `sizeCharts.ts`, `orderStatus.ts`
  (`src/storefront/`), `src/chatbot/assistantProfiles.ts` (wellness only; the `AssistantProfileId`
  type also names `'apparel'` and `'auto-parts'`, which answer as wellness until parts 2 and 3 add
  them).
  - `parseVehicle` (fitment) reads a vehicle only when the message names it: a spelled-out model
    (F-150, CR-V) wins over a make found only through "ram"; a make and a model that disagree read
    null; a make alone ("my 2018 Jeep") reads as its one table model only when the next word in
    the clause is missing, a year or a filler word. So "2018 Jeep Grand Cherokee", "Ford Explorer"
    and "2019 ram air intake" read null, and "my 2018 Jeep brakes" now does too (the chat asks for
    the model).
  - `shopperOrderStatus` (orderStatus) has two more keys after cancelled, refunded, delivered and
    shipped: `payment-problem` ("Payment not received") for a Failed or Voided payment, and
    `awaiting-payment` for a Pending one, except cash on delivery (`paymentProvider: 'cod'`), which
    stays `preparing`. `ShopperOrder` gains optional `paymentProvider`.
- `global.scss` loads Instrument Serif, DM Sans, Barlow, Barlow Condensed and Space Grotesk.

### Renames and breaking changes

- Removed `restoreDemo()` from `useChatbot`, `useStoreCampaigns`, `useCampaigns`,
  `useSalesChannels` and `useMerchandising`, and `useSubscriptions.restore()`: use
  `useDemoStores().restore(channelId)` (or the per-store `reseedDemo` / `restoreDemoHistory`).
  `useCommerce.restoreDemoStore(channelId = 'vitaheal-demo')` stays, as a wrapper.
- `useStorefrontCart.add(channelId, product, qty, choice?)`: the 4th argument is a `CartChoice`
  (`plan`, `price`, `variant`, `vehicle`); the old `{ plan, price }` still fits it. New `prune`.
- `lineKey` is `productId[/variantId][:planId]`; a line without a variant keeps its old key. Adding
  more of a line for a different vehicle drops the line's `vehicle` (no single vehicle is true).
- `useCommerce.stockedAt` takes a line (`{ sku, productId? }`) and finds its product by id.
- **Product ids**: a product a merchant creates or duplicates is numbered from 100001
  (`nextMerchantProductId`), never inside a demo store's block. Its default SKU is therefore
  `SKU-20001` and up (was `SKU-12009` after the Vitaheal seed), and its links end `-100001`.
- **Variant ids**: the product wizard keeps a variant's id across saves; a new variant gets
  `productId*100 + n` (`numberVariants(variants, productId, alsoTaken?)`), with n past the highest
  n among the kept ids and `alsoTaken`. The wizard passes the ids the product had when it opened,
  so a variant removed in that session never lends its id to a new one (a cart line for it would
  otherwise point at the new variant). `nextVariantId` likewise returns the id after the highest
  one, not the lowest gap. A duplicate's variants are numbered from the copy's id.
- The product wizard keeps what it does not edit: `detail.sizeChartId`, `detail.fitment`, and each
  option's `display` and `swatches`.
- `ProductOption` gains optional `display`, `swatches`; `ProductVariant` gains `optionValues`;
  `ProductDetail` gains `sizeChartId`, `fitment`; cart, checkout and order lines gain optional
  `productId`, `variantId`, `variantTitle`, `vehicle`. `SalesChannel.webStore` gains `blueprint`;
  `ChatbotConfig` gains `assistantProfile`; `Campaign` gains `storeChannelId`
  (`useCampaigns.markAnnouncement`). `productsFor` (store assistant) takes a profile.
- **Browser keys**: Vitaheal's nine `mp.vitaheal-demo.<slot>.v1` keys are unchanged. Another demo
  store keeps its data under `mp.demo-store.<channelId>.`; new slot `installed.v1` (the theme applied
  to a store). Plans and subscriptions are split by `channelId` on load.
- **Restore scope**: Restore original store resets the theme, collections, pages and menus only when
  another theme was applied (the dialog then says so); a store that kept its own theme keeps this
  session's edits to them, as before. Reseeding a store keeps a product it shares with another store,
  in the other store only.
- `discardDraft` on a theme that publishing another one took off the storefront no longer puts it
  back as Published (its baseline is demoted with it).

### Not done here

- Applying a theme to another store, the theme library and thumbnails, Start from a theme (part 4).
- Open decisions for part 4: whether theme edits are kept in the browser (a `themes` slot), and
  whether plans a merchant made on a store survive Apply switched off or are removed.
- Part 4 must call `useDemoStores().attach(channelId)` for each created store on every start;
  nothing does yet, because no created stores exist.
- Variant ids across edit sessions: when the top variant is removed and saved, the next session
  no longer sees its id and can hand it out again. The lasting fix is a per-product counter
  (`detail.nextVariantN`). n past 99 also runs into the next product's block, as before.
- No test covers the seed-fix order (record after reseed); it needs a `seedVersion` bump and a
  full browser.

## Northfold demo store (store themes, part 2) — 2026-11-20

A second demo store, built to the Vitaheal standard without subscriptions: Northfold (demo),
channel `northfold-demo`, store #13, blueprint slot 3, a made-up clothing brand for women and men
in US dollars (no locale, "$64.99"). 20 products (3001-3020) with 195 size × colour variants, six
collections, five size charts, three campaigns (LAYERS20 runs), search rules and a recommendation
engine, a chatbot on the apparel profile, and 54 photos in `public/storefront/northfold/` with
`CREDITS.md`. Merchandise Cloud starts connected; there is no Click & collect and no seeded order.
Its walkthrough is `docs/store-builder/northfold-demo-script.md`.

Vitaheal (demo), Neelam-Store, Atlas, Fashion Boutique, Beta, Max Test and POS look and work as
before: 23 of their storefront and admin pages were compared in Chrome with 7d9f70f3 at 1280px and
375px, and the HTML is identical except the account sign-in's class names (the page looks the
same: 0 pixels differ at 1280px) and the shared product editor (below). The Vitaheal demo script's steps 1-11 pass,
and `tests/storefront/demoStoresApp.test.ts` still checks Vitaheal's rows against the fixtures.

- **Seed** `src/storefront/northfoldDemo.ts` (data built from an `InstallContext`, so ids, domain
  and links follow the store it is installed in) and `src/storefront/demoStores/northfold.ts`
  (`NORTHFOLD_BLUEPRINT`, appended to `DEMO_STORES`). Admin facts: audience list 903 ("Northfold
  customers", `NORTHFOLD_CUSTOMERS_LIST_ID`), announcement email 9002
  (`NORTHFOLD_CAMPAIGN_CONTENT_ID`), timezone America/New_York; chatbot 102 with 138 chats listed.
- **The sections drawing.** `ThemeStyles.drawing?: 'sections'` switches a theme to the richer
  drawing; only Northfold sets it (Torqline will). Absent means the classic drawing, unchanged.
  The storefront context exposes it as `sectionsDrawing`, and every new storefront behaviour is
  keyed on it: the header and footer settings (menu style, sticky, light or dark, columns), the
  home page as a section registry, the product and collection templates, filters and sort, quick
  add, the variant picker and size guide, listing cards, and the plainer cart and checkout copy.
  `storefrontThemeVars` adds `--sf-button-bg|ink|border|radius`, `--sf-surface`, `--sf-muted`,
  `--sf-divider`, `--sf-heading-weight`, `--sf-heading-case` and quoted font stacks for this
  drawing only (`tests/storefront/themeVars.test.ts` pins every classic theme's variables).
- **Theme catalogue.** New section `icon-row` (owns `feature` blocks: icon, title, text, link) and
  block `collapsible-row` on `product-detail` (title, source, text, open). Both, and the new fields
  (header and footer `colorScheme`, hero `ctaLink`, featured-products `collection`, collection-grid
  `tileRatio` on the home template and `filters`, `sort`, `quickAdd` on the collection template,
  product-detail `imageRatio` and `sizeGuide`), carry `drawing: 'sections'`, so a classic theme's
  builder offers exactly what it did. Helpers `sectionsFor`, `blocksFor`, `fieldsFor`.
- **Shopper (out of system, P4-8).** Product page with colour swatches, size buttons (sold-out
  struck through, "Only 2 left in M", "Select a size" instead of a disabled button), a gallery that
  follows the colour, the size guide drawer (in/cm, how to measure), rows for description, fit,
  fabric and care, delivery and returns, and "Goes well with". Collection and search pages with
  filters (Category, Size, Color, Price) held in the URL, removable chips, sort, editorial cards
  and quick add; a bottom sheet on phones. Cart and order lines read "Size M · Sand" with that
  colour's photo. Account page with order history and an order page.
- **Admin.** Products › Size charts (list, `MpFormDrawer` editor with an editable grid, duplicate,
  delete refused while products use a chart); the product editor's variant grid grouped by colour
  and a Size guide card; "Show as Buttons / Swatches" with a hex field per colour in the product
  wizard; the order page's variant line ("M · Sand"). A Northfold product saved without photos gets
  a drawn garment, not the supplement can.
- **Chat.** The apparel assistant answers size and fit (from the piece's fit note and its size
  chart, in inches or cm), fabric and care, a fibre to avoid, orders, returns, sale and
  suggestions, and never gives health answers. A body measurement the best-named piece's chart
  cannot read moves the answer to the named piece whose chart can ("merino sweater for a 38 inch
  chest" answers for the Merino Quarter-Zip). Vitaheal's assistant gives the same replies as before
  (`tests/chatbot/wellnessUnchanged.test.ts`, fingerprints taken from 7d9f70f3).

### Components added

- Storefront (`src/views/Storefront/`): `StorefrontHeader`, `StorefrontFooter`, `StorefrontDrawer`
  (native `<dialog>`, focus kept inside, Esc and backdrop close, focus returns to the opener),
  `StorefrontVariantPicker` (real radios, `validate()`), `StorefrontSizeGuide`,
  `StorefrontListingCard`, `StorefrontQuickAdd`, `StorefrontFilters`, `StorefrontProductListing`,
  `StorefrontOrder` (page), `StorefrontSignIn` (moved out of the account page, same ids and
  wording), `StorefrontOrderStatus`; `product/` `StorefrontProductPage`, `…Main`, `…Gallery`,
  `…Price`, `…Rows`, `…Recommendations`; `sections/` `AnnouncementBar`, `ImageBanner` (also
  `hero`), `CollectionGrid`, `ImageWithText`, `FeaturedProducts`, `RichText`, `IconRow`,
  `Newsletter`, `NewsletterForm`, with the registry `sections/index.ts`. `storefrontAnnouncer.ts`
  is the polite live region (inside an open modal dialog while one is open).
- Admin (`src/components/products/`): `SwatchHexField`, `VariantGrid`, `ProductSizeGuideCard`,
  `SizeChartDrawer`, `SizeChartTable`, and `swatchGuess.ts`; page `src/views/Products/SizeCharts.vue`.
- Stories: `Product/Storefront/…` (18 files, Northfold's real seed and theme) and
  `Product/Products/…` (`SwatchHexField`, `VariantGrid`, `ProductSizeGuideCard`, `SizeChartTable`,
  `SizeChartDrawer`); four Northfold stories on `StorefrontPreview`. `.storybook/preview.ts` sorts
  `Products` and `Storefront` into the Product group.

### Modules, routes, keys, tests

- Pure modules (`src/storefront/`, relative `.ts` imports): `facets.ts` (filters, sort, the URL
  form `?size=m&color=black&price=50-100&category=&brand=&sort=`), `listing.ts` (card price,
  colours, grid settings), `productPage.ts` (gallery, price, the choice in the URL, rows,
  related products), `shopperOrders.ts` (the shopper's orders and their sums), `sizeChartForm.ts`
  (size chart validation and grid edits); `src/chatbot/clothingAnswers.ts`. Store
  `src/stores/useSizeCharts.ts` (Pinia id `sizeCharts`, `attachDemo` / `reseedDemo`).
- Routes: `/commerce/:accountId/products/size_charts` (`SizeCharts`; `?store=<channelId>` picks a
  store; sidebar Products › Size Charts) and the storefront child `account/orders/:number`
  (`StorefrontOrder`).
- Browser keys: Northfold keeps its data under `mp.demo-store.northfold-demo.`: `products.v1`,
  `campaigns.v1`, `merchandising.v1`, `merchandise.v1`, `chatbot.v1`, `conversations.v1` and the
  new `size-charts.v1`. Nothing new is written for Vitaheal; its keys are unchanged.
- Tests: `tests/storefront/` `northfoldDemo`, `facets`, `listing`, `productPage`, `shopperOrders`,
  `sizeChartForm`, `sizeChartsApp`, `themeVars`, and three Northfold cases in `demoStoresApp`;
  `tests/chatbot/` `apparelAssistant` and `wellnessUnchanged` (with `wellnessCorpus.ts` and
  `fixtures/wellness-replies.json`).

### Renames and breaking changes

- `DemoStoreId` is `'vitaheal' | 'northfold'`. `StoreSnapshot.checkout` is a `SnapshotCheckout`
  (`CheckoutProfile` plus `pickup?: boolean`; `false` hides Click & collect). `DemoStoreBlueprint`
  gains `packShot?: { shape }`; `SnapshotCollection` gains `description?`, which
  `useProductExtras` passes on (Vitaheal's stay `''`).
- `ThemeStyles` gains `drawing?`, `buttonColor?`, `surfaceColor?`, `mutedColor?`,
  `dividerColor?`, `headingCase?`; `themeFonts` gains Instrument Serif; new `THEME_FONT_META`,
  `FEATURE_ICONS`, `COLLAPSIBLE_SOURCES`. `ThemeSectionField.type` gains `'collection'`, plus
  `optionLabels?`, `drawing?`, `templates?`; `ThemeSectionDef` gains `blocks?`, `drawing?`;
  `ThemeBlockDef` gains `drawing?`.
- `PackShape` gains `'garment'`; `PackGeometry` gains `textFill?`, `shadow?` (the other shapes'
  drawings are byte-identical). `placeholderImages(name, styles, shape = 'can')`.
- `ProductDetail` gains `imagesByColor?`, `fitNote?`, `care?`. `ProductDraftInput` gains
  `compareAtPrice?`: a store product's save keeps its real compare-at price instead of an invented
  1.2 × price (a Vitaheal wizard save now keeps `''`); shared-catalogue products as before.
- `useCommerce` and `useStoreCampaigns`: a reseeded store's products and campaigns go back to
  where they were in the list, not to the end. `useSalesChannels.seededConnection(channelId)`:
  a demo store that starts connected to Merchandise Cloud (Northfold) is reconnected by Restore.
- `StorefrontContext` gains `sectionsDrawing`, `sizeCharts`, `sizeChartFor(product)`,
  `announce(text)`. `StorefrontLayout`'s header and footer moved into `StorefrontHeader` /
  `StorefrontFooter` (classic markup unchanged). `.sf-button` reads `--sf-button-*` with today's
  values as fallbacks. `PreviewProduct` gains `collections?`; `StorefrontPreview` gains
  `template?`; `AddSectionDialog` gains `sections?`; `StorefrontReceipt` gains `orderHref?`.
- `AssistantProfile` gains `placeholder`, `subscriptions?`, `clothing?`, `caution.link?`;
  `AssistantProduct`, `AssistantContext` and `AssistantState` gain optional clothing fields; new
  `assistantProduct()`. `ASSISTANT_PROFILES` has `apparel`; `'auto-parts'` still answers as wellness.
- **Visible on Vitaheal (planned):** its account page reads "Your account" with Subscriptions,
  then Orders (a subscription's name is an h3 now); the confirmation gains "Track your order" and
  the order page. Order history and "Track your order" are on the demo stores only
  (`storefront.demo`): every other store's account page keeps its subscriptions-only layout and
  heading ("Your subscriptions"). On the sections drawing, cart amounts no longer break across lines.
- **Buy now** on the sections drawing needs a variant in stock: `/checkout?buy=<id>` with no
  `variant`, or a sold-out one, shows "Choose a color and size first" with a link back to the
  product, never an order for an unknown size and never the cart instead.
- **Chat (after review):** a measurement given without a unit is read in the unit that lands
  within the chart's range ("neck 39" is 39 cm), and the size's row is then shown in that unit;
  "I'm a size 8" reads the US sizes in the chart's fit note; "a 32 in your chinos" is a size, not
  inches. A skin or health condition named with a fibre ("a wool allergy and eczema"), or a health
  word (pregnant, medication, toxic, chemicals), gets the caution instead of product picks.
- **Visible on every product (shared admin):** the product editor's variants table is the
  `VariantGrid` (total stock with a stock chip; when more than one location holds stock, the split
  reads under the number, "Oxford Warehouse 140 · Testing 12"); on a phone the folded SKU wraps so
  every column stays inside the card. The Purchase options card is hidden on stores that sell no
  subscriptions.
- **Admin fixes after review:** the product wizard refuses to save while a swatch's text is not a
  colour (it goes to the Variants step, focuses the field and says "Fix the colour for Black");
  `SwatchHexField` gains `update:invalid`. The Products rail flyout lights only the page you are on
  (it used `startsWith`, so Products lit up with Collections and Size Charts; now `routeMatches`, as
  the expanded sidebar). The Size charts list folds Unit into the name cell on a phone. A
  sections-drawing `StorefrontPreview` in a box narrower than 480px draws the phone layout (container
  query), and its product page shows the product's second photo (`PreviewProduct.images`) rather
  than an empty tile. "centimeters" on the Size guide card. The order page finds a line's product by `productId` before SKU, so variant lines
  get their photo.
- The restore card and dialog name size charts on a store that has them ("Size charts go back to
  the original five"); Vitaheal's copy is unchanged.

### Storefront fixes after review

An independent shopper review (1280 and 375, keyboard, accessibility tree) found no blocker; its
findings are fixed. Vitaheal's pages keep every computed style (checked before and after).

- **Gating.** `StorefrontLayout` adds the root class `sf-surface--sections` on the sections drawing
  only; `storefront-surface.css` sets `--sf-corner` (the theme radius, 0 on Northfold) and
  `--sf-measure-narrow` (800px) there. Shared CSS reads `var(--sf-corner, <today's value>)`, and
  page classes `sf-co--sections`, `sf-acct--sections`, `sf-content--sections`,
  `sf-receipt--sections`, `sf-order-status--sections` carry the rest. `--sf-measure` (1200px) and
  `--sf-gutter` (24px) were already set for every store; the listing, search and breadcrumbs now
  use them, so every page's left edge matches the header logo (64 at 1280, 24 at 375).
- **Chat launcher (phones).** On the sections drawing it is a 48px icon on phones and fades out
  (no pointer, out of the tab order) while an element marked `data-sf-clear` (the variant picker,
  Add to cart / Buy now, the cart's Checkout and the checkout's Pay block) sits in its corner; it
  stays while the chat is open or the launcher has focus. Vitaheal's launcher is unchanged.
- **Product page.** Each close-up photo is listed only under the colour it shows; `galleryFor`
  returns `colors[]` and the gallery's alt names a colour only for a photo of it. The buy box is
  sticky from 901px (by its bottom edge when it is taller than the window); the stacked gallery has
  no thumbnail rail. "Goes well with" keeps to the same audience or unisex (`forSameAudience`).
  The seed's product order puts women's pieces first in Women (`PRODUCT_SEEDS` reordered, ids
  unchanged).
- **Size guide by audience.** New pure module `src/storefront/audience.ts` (`audienceOf`,
  `sharesAudience`, `columnsForAudience`, `chartForAudience`; tested): a men's piece on the shared
  Outerwear chart shows Chest and Sleeve, a women's piece Bust and Sleeve. The chat reads the same
  columns (`Audience` is re-exported from `clothingAnswers`). `StorefrontSizeGuide` gains `audience`.
- **Chat.** When a measurement moves the answer to another piece it says why ("The Merino Crewneck
  Sweater is sized by bust, waist and hip. For a 38 in chest, the men's Merino Quarter-Zip in M
  fits: …"; `MeasuredPiece`).
- **Accessibility.** After Apply on a discount code focus moves to Remove and "Code LAYERS20
  applied. You save $19.60." is announced; after Remove, focus returns to the field; removing a
  cart line focuses the next line (or the h1) and announces it. This focus and announcement
  behaviour applies to every store (nothing visible changes). `StorefrontDiscountCode` gains an
  optional `saving` prop. Screen-reader strings no longer carry a stray space ("L, sold out").
  Quick add announces "Select a size". Search keeps focus in its box after a new query, and the
  header's search icon lands in it. The sections drawing has its own skip link in the theme's
  colours (App.vue's is hidden only while it is on the page).
- **Square theme.** Cart, checkout (payment tiles, card form, summary), receipt (a plain bordered
  panel: no shadow, scallop or notches), order status marks (theme surface and text with a
  coloured icon or dot) and account follow the theme's corners and colours. Checkout and order sit
  in the store's measure; account and policy pages in the narrow one. Headings use the theme
  heading font; breadcrumbs use "/". Collection and search titles are 40px (30px at 900px and
  below), the product title's size.
- **Policy pages.** The title uses the theme's heading weight and case; a first `<h2>` that repeats
  the title is not drawn. "ZIP code" for a US address on the sections drawing (classic stores keep
  "Postcode").
- Left as is: the round quantity badge on checkout thumbnails, the coloured card marks, and the
  wallet/bank sheet (it stands in for another company's screen). The Organic Cotton Tee's White
  and Black photos show a man (fifth in Women now); the launcher can sit over the lowest
  collapsible row's chevron while visible.

### Not done here

- Theme edits are kept in memory only (Part 4 decides on a `themes` slot): a store tab opened
  before the edit, or reloaded, shows the theme as seeded. The demo script shows theme edits in the
  editor.
- The builder's Styles tab does not edit `buttonColor`, `surfaceColor`, `mutedColor`,
  `dividerColor` or `headingCase`; the seed sets them.
- Only a collection template's first `collection-grid` is drawn; collection intros are not kept in
  the browser.
- Shared components, not changed here: on a phone a toast (`MpToastStack`) can sit over an open
  dialog's footer until it goes, and `MpFormDrawer` with unsaved changes ignores an outside click
  instead of asking "Discard changes?" as its docs say.
- Part 4 decision: `useSalesChannels.seededConnection` reads the channel's own seed, so a store
  created from the Northfold theme starts disconnected from Merchandise Cloud, and the theme's
  search, synonyms, pins and "Goes well with" are installed but unreachable until it connects.
- `chartInUnit` converts every column, so a size chart must not hold a non-measurement column
  (the seed keeps US sizes in the fit note).
- `MpFormDrawer` closes (or asks "Discard changes?") on an Esc meant for an open `v-select` inside
  it; the size chart grid guards its own menus only.
- On a phone the chat launcher sits over the lowest row of a product page until it is scrolled.
- The theme thumbnails (`theme.jpg`) and the theme library, apply and Start from a theme are part 4.

## Torqline demo store (store themes, part 3) — 2026-11-23

A third demo store, built to the same standard without subscriptions: Torqline Auto Parts (demo),
channel `torqline-demo`, store #14, blueprint slot 4, a made-up parts store for ten popular US
vehicles in US dollars. 21 parts (4001-4021) with part numbers as SKUs (`TQ-<CAT>-nnnn`), nine
collections, four made-up part brands (Torqline, Haltmark, Voltaro, Lumvane), fitment rows split
by model generation, specifications and warranties, three campaigns (Brake week, BRAKES15, runs),
search rules and a recommendation engine, a chatbot on the auto-parts profile (id 103, 176 chats),
and 52 photos in `public/storefront/torqline/` (Unsplash and Pexels free licences, `CREDITS.md`).
Its walkthrough is `docs/store-builder/torqline-demo-script.md`.

Vitaheal, Northfold, Neelam-Store, Atlas and the other stores look and work as before, except
the deliberate changes listed under "Renames and breaking changes". Every new behaviour is keyed
on `sellsParts` (the sections drawing and a product with `detail.fitment`) or on a section
setting, never on a channel id.

- **The shopper's vehicle.** One per store, no garage, kept for the tab in sessionStorage
  (`src/stores/useStorefrontVehicle.ts`, key `mp.storefront.vehicle.v1`; a vehicle the table no
  longer offers reads as none). The storefront context adds `sellsParts`, `vehicle`, `setVehicle`,
  `fitOf` and `chooseVehicle` (opens the vehicle drawer the layout mounts). Apply, Restore and
  another tab's apply or restore forget it (`useDemoStores`).
- **One set of fit rules** in `src/storefront/fitment.ts`, used by the cards, the product page,
  quick add, the cart and checkout lines, the search preview and the chat: `fitState`,
  `fitLabel` (the same words everywhere), `fitDetail` (what the fitting rows say: "Driver 22 in,
  passenger 22 in"), `fitsVehicle` (fits or universal), `variantFitState` (one choice: a row's
  position must be the choice's; a note naming some choices takes only those), `lineVehicle`
  (a line names the vehicle only when that choice fits), `sellsParts`, `isVehicle`.
- **Storefront** (sections drawing, parts stores only): the header vehicle button and
  `StorefrontVehicleDrawer` / `StorefrontVehicleSelector` (Year, Make, Model native selects with
  visible labels); the `vehicle-finder` home section with part-number search; featured products'
  `vehicle` setting ("Popular parts for your 2019 Ford F-150"; with no vehicle, one part per
  category, `acrossCollections`); `StorefrontFitBanner` (four states, icon and words, fixed colour
  pairs at 4.5:1 on white and on the theme surface); the product page's part number, which follows
  the choice, and the row sources `specs`, `fitment` (compatibility table, the shopper's rows
  marked "Your vehicle") and `warranty`; recommendations limited to parts that fit
  (`forSameVehicles`); the `Dense` card style (part number or what the part comes in,
  `choiceSummary`: "Front or rear", "6 lengths"; fit badge; stock line; Add to cart, which opens
  quick add for a part that needs a choice or doesn't fit, `addsDirectly`); the fits bar and
  "Only show parts that fit" switch; the empty state "No parts fit your 2015 Honda Civic in
  Brakes"; part-number search straight to the product with the choice made
  (`partNumberSearch`, a merchant redirect wins, hidden products are skipped); cart, checkout,
  order and account lines "Front · Part # TQ-BRK-4471 · Fits 2019 Ford F-150"
  (`StorefrontLineText`, which never breaks "F-150" or a part number).
- **Admin:** the Vehicle fitment card (`VehicleFitmentCard`, `VehicleFitmentDrawer`; universal
  switch, table with search, labelled remove, bulk remove, Add vehicle with duplicate and overlap
  refusal; a row with no position covers Front and Rear) and a Specifications card (name and
  value rows, warranty) on the product page of a parts store, both saved with the page's Save
  (`src/storefront/fitmentForm.ts`); the order line reads "Fits 2019 Ford F-150"; Merchandising ›
  Search preview says where a part number takes shoppers; the theme builder offers each store
  only what it sells (`storeFacts`, `requires` / `optionRequires` on sections, fields and options,
  `hideWhen` for fields a choice makes irrelevant).
- **Chat:** the auto-parts profile (`src/chatbot/partsAnswers.ts`): whether a part fits a vehicle
  (per choice), what fits the shopper's vehicle, part numbers, setting the vehicle only when the
  shopper asks or says yes to a strict yes/no offer, never someone else's vehicle; brake and
  safety symptoms get a qualified-mechanic answer, brake shopping gets the parts and a one-line
  mechanic note, do-it-yourself questions get the store's own "Brake work" answer; returns and
  exchanges go to the store's pages.
- **Focus rings:** the sections drawing emits `--sf-focus`: the accent where it reaches 3:1 on the
  page, else the text colour (Torqline's safety yellow is 1.6:1 on white, so its rings are
  charcoal). Every storefront ring reads `var(--sf-focus, var(--sf-accent, …))`; the dark header
  and footer set their own. Classic themes never get the variable, so their rings are unchanged.

### Modules, keys, tests

- New: `src/storefront/torqlineDemo.ts`, `src/storefront/demoStores/torqline.ts`,
  `src/storefront/fitmentForm.ts`, `src/stores/useStorefrontVehicle.ts`, `src/chatbot/partsAnswers.ts`;
  `src/views/Storefront/` `StorefrontFitBanner`, `StorefrontVehicleSelector`,
  `StorefrontVehicleDrawer`, `StorefrontLineText`, `sections/VehicleFinder`;
  `src/components/products/` `VehicleFitmentCard`, `VehicleFitmentDrawer`.
- Admin ids: CDP list 904 "Torqline customers", announcement email 9003, timezone America/New_York.
  Browser keys: `mp.demo-store.torqline-demo.*` (the same slots as Northfold) and the vehicle's
  session key above. Nothing new is written for Vitaheal or Northfold.
- Tests: `tests/storefront/` `torqlineDemo`, `fitmentForm`, and Torqline cases in `fitment`,
  `facets`, `listing`, `search`, `productPage`, `shopperOrders`, `themeVars`;
  `tests/chatbot/autoPartsAssistant`. The shared suite `demoStores.test.ts` checks Torqline with
  the other blueprints.

### Renames and breaking changes

- `DemoStoreId` adds `'torqline'`. `ProductDetail` gains `specs?: { label; value }[]` and
  `warranty?`. `RowSource` adds `'specs' | 'fitment' | 'warranty'`. `themeFonts` adds Barlow and
  Barlow Condensed. `sectionsFor` and `fieldsFor` take the store's facts; told nothing they offer
  no store-specific setting. The `collection-grid` section gains `cardStyle` (Editorial, Dense).
- **The fits filter works the other way round:** once a vehicle is chosen it is on by default and
  `fits=0` in the URL turns it off (it was `fits=1` to turn it on). It is a switch, not a chip, and
  Clear all leaves it alone. `ListingOptions.fitsLabel` is gone; `removeFilter` takes a filter group
  only; `ListingOptions` is generic.
- `listing.partNumber` now follows `productPage.partNumberOf`: empty for a part whose choices each
  have a number (the card shows `choiceSummary` instead), never the first variant's number.
- Sold-out wording, Northfold too: a choice sold out on arrival reads "Sorry, L is sold out. Choose
  another size." ("just sold out" only when it sold out during the visit, `soldOutText`).
- The admin order line says "Fits 2019 Ford F-150" (was "For …"). A demo store without plans names
  its own first search synonym in its Activity tab (Northfold's was a made-up "Fall outerwear").
- The list's primary buttons use the theme's button colours (`--sf-button-*`); Northfold's are the
  same black as before.

### Reviews

Three independent reviews (shopper, merchant, code) ran on the integrated work. Fixed after them:
a cart line that said a 16 in wiper fits an F-150 that takes 22 in (now `lineVehicle` everywhere,
and the banner follows the choice); the chat setting the vehicle when nobody asked, reading "ok …"
or "please …" as yes, losing the question, dropping the vehicle on its own Add to cart, and
answering exchanges with product cards; the safety caution blocking ordinary brake shopping; a
part that doesn't fit going into the cart with no warning; the bulk Remove bar painted over by the
next card; a Front row allowed over an either-end row; parts settings offered in Northfold's theme
builder (and the size guide in Torqline's); the search preview not knowing part numbers; the header
icons out of place below 1280px; two identical brake rows on the home page; focus lost after Find
parts; an empty-state announcement that differed from the heading; delivery copy (now 3 to 5
business days, as the checkout says); "F-150" and part numbers breaking across lines.

### Not done here

- `oil-filter-truck-1.jpg` is still missing (no unbranded free photo found), so 4006 shows one
  photo. Close matches kept: brake pads shown fitted, a cone air filter, a dial tire gauge, brake
  fluid bottles.
- The fit states use fixed colour pairs, not `--sf-*`, on purpose: a fit has to read the same on any
  theme. Revisit only with a theme-level semantic palette.
- `MpFloatingBulkBar` overflows at 375px (shared component; also on `/templates/list`).
- The builder canvas still draws the fit banner's stand-in for a store that does not sell parts if
  its template already has the banner on (the builder no longer lets it be switched on there).
- Cards show no badge until a vehicle is chosen (the fits bar asks for one); part numbers can wrap
  at the hyphen in chat bubbles (kept so they paste into search intact).
- Seen on every demo store, not changed here: the announcement email's preview shows the stock
  abandoned-cart body; the chatbot's shopping-assistant preview shows "red boots"; the SEO URL
  preview leaves out the product id the storefront path ends in.
- The theme thumbnails (`theme.jpg`), the theme library, Apply and Start from a theme are part 4.

## Theme library (store themes, part 4) — 2026-11-24

Each demo store (Vitaheal, Northfold, Torqline) is also a theme in a store's **Themes** page library.
Applying one makes the store a complete copy of that demo store; "Restore original store" puts it
back. Create sales channel can start a Store Builder store from a theme. The rules are in
`src/stores/useDemoStores.ts`; what the dialogs say is in `src/storefront/demoStores/summary.ts`.
How it works and how to add a fourth store: `docs/store-builder/demo-stores.md`; the QA checklist:
`docs/store-builder/demo-stores-qa.md`.

Decided with the user before building: theme edits, copies and drafts are kept in the browser; Apply
keeps the store's own subscription plans (seeded or made in it) listed and paused; a store made with
Create sales channel can be deleted. Decided after the reviews: a store made from a theme, or with one
applied, shows that theme's brand to shoppers (wordmark, footer, tab title), as a complete copy does;
the store's own name stays in the admin.

- **Themes page** (`StoreThemes.vue`, `ThemeLibraryCard.vue`): the current theme shows the top of its
  home page in a 480px window that fades out (`layout.themePreviewHeight`; the whole page ran past
  2,000px and hid everything below it), and "Copied from Northfold on Nov 24, 2026 · Restore original
  store" while another theme runs. The library has one card per demo store: thumbnail, name and
  version, kind, description, showcase store, and Apply, or "Current theme", or Restore original store
  for the store's own theme while another runs; Preview opens the showcase storefront in a new tab
  (unavailable, with a note, while that store runs another theme). Stores that cannot take a theme
  (Neelam-Store, Atlas, Fashion Boutique, Beta, Max Test, POS) get one info alert and Preview only.
  Themes installed gains a status chip and a row menu: Edit theme, Duplicate, Delete draft.
- **Apply**: a confirm listing what is replaced, what changes and what stays (`applySummary`: products,
  look, collections, pages, menus, campaigns, search rules, size charts, the chatbot's kind of store,
  the currency, plans switched off with subscribers kept, plans brought, orders kept, cart emptied,
  how to undo). A toast with Show store follows.
- **Restore** is one dialog (`StoreRestoreDialog.vue`) on the Settings tab and the Themes page
  (`restoreSummary`), and now always resets the theme too: drafts and copies are removed, and it says
  when prices go back to another currency.
- **Create sales channel**: a Web Store with Store Builder gets a "Start from a theme" step (Blank,
  preselected, then the three themes with their thumbnails), and Review says what the store starts
  with (`startSummary`). The store is created through `useDemoStores().create`, seeded at once, kept
  in `mp.store-builder.created-stores.v1`, added at the end of the list, and opens published when made
  from a theme. Its Settings tab has Delete store (`useDemoStores().remove`): every part is emptied,
  its keys removed, orders stay.
- **Storefront cart**: when a theme is applied or the store restored, here or in another tab, the cart
  is emptied and the cart page says what was taken out, with Got it (`storeChanged`, `noticeFor`,
  `dismissNotice` on `useStorefrontCart`).
- **Thumbnails**: `public/storefront/<store>/theme.jpg`, captured from the storefronts by
  `npm run themes:thumbnails` (`scripts/theme-thumbnails.mjs`).

### Modules, keys, tests

- New: `src/storefront/createdStores.ts`, `src/storefront/demoStores/summary.ts`,
  `src/components/saleschannels/StoreRestoreDialog.vue`, `ThemeLibraryCard.vue` (+ story),
  `scripts/theme-thumbnails.mjs`, `docs/store-builder/demo-stores.md`, `demo-stores-qa.md`.
- `useDemoStores()` adds `create`, `remove`, `isCreated`, `applyPreview`, `restoreFacts`,
  `restorePreview`. `useStoreThemes` adds `duplicateTheme`, `deleteTheme`, `restoreDemoHistory`.
  `useSalesChannels` adds `isCreatedStore`, `madeWith`, `deleteCreatedStore`, `syncCreatedStores`;
  `CreateSalesChannelPayload.theme`. The `StorefrontCart` story adds `StoreChanged`.
- Browser keys: `themes.v1` per store (`mp.vitaheal-demo.themes.v1`, `mp.demo-store.<id>.themes.v1`),
  written only once a theme is changed; `mp.store-builder.created-stores.v1`. Nothing is written on
  load. Created stores take slots 10-99 (2-9 stay for demo stores), so their product ids start at
  1,100,000 + the theme's digit × 1000.
- Tests: `tests/storefront/themeSwap.test.ts` (every theme on every store that can take one and back,
  created and deleted stores, theme copies, paused plans, a second tab, the dialogs, the cart notice),
  `themeSummary.test.ts`, `createdStores.test.ts`; the three thumbnail tests now run.

### Renames and breaking changes

- **Restore now resets the theme**, with its collections, pages and menus, and removes theme drafts
  and copies (it used to keep the session's theme edits). Theme edits now survive a reload.
- **Apply keeps plans a merchant made** in the store, paused, beside the seeded ones (they used to be
  dropped); Restore removes them.
- A store back to blank (restored, or deleted) loses the chatbot its theme gave it, and prices again in
  what it was made with. `useChatbot`'s kept settings tolerate a store with no chatbot.
- `useDemoStores` `reseed` lost its `look` argument (Restore always resets the look).
- A created Store Builder store carries `webStore.demo` and `webStore.blueprint`; before, such stores
  were made at the top of the list, in memory only.
- The library cards have no Duplicate (the plan had one): duplicating copies an installed theme, so it
  lives on the Themes installed rows.
- **A blank store** (made without a theme) gets its own Overview: "No theme yet" with Choose a theme
  (to the Themes page) in place of a sample preview, a "Choose a theme" setup item and quick action,
  and no Preview; the theme builder sends it to the library too. Its storefront home reads "<store> is
  opening soon", and it no longer borrows the account's shared catalogue: `catalogFor(…, ownOnly)`
  for every store that can take a theme (storefront and Merchandise Cloud's index).
- **A created store** shows its own figures (its orders and revenue; no visit figures yet), its own
  activity ("Store created", "Theme published"), and its own business details ("Not added yet"),
  never Atlas Outfitters' samples. It is set up and published exactly while it runs a theme.
- **Storefront**: the store-change note shows on every page (`StorefrontStoreChanged`), not only the
  cart, and goes once the shopper adds something; the tab title follows a theme applied elsewhere;
  an amount in another currency than the store's (an order from another theme) keeps its own format;
  order and account lines keep a part's number when the line names a vehicle.
- **Subscription plans** says when a store's own plans are paused because another theme runs on it.
- A copied theme is dated when the store got it (applied, or the store made), so the Themes page and
  the Overview agree.

### Reviews

Three independent reviews (merchant, shopper, code) ran on the integrated work. Fixed after them: the
store's own plans lost on reload after a second Apply (the plans slot was cleared and nothing saved
again); a deleted store's id and slot reused, so a store made again with its name came up empty and
inherited its Maropay data (ids and slots are now retired); Discard doing nothing after a reload (the
published state is now kept with the themes); a blank store that took a theme still "needs setup";
two preselected plans after Apply; the Apply dialog calling plans an earlier theme brought "switched
off" when Apply removes them, "Its" pointing at two stores, "replace" on a blank store, and no word on
size charts going, the merchant's edits not being kept, or search needing Merchandise Cloud; the
Restore dialog saying nothing of the currency, brought plans or the connection going back; a blank
store's Overview showing Atlas's preview, "Theme published" and an Edit theme that dead-ended; Atlas
Outfitters' legal details on every created store; made-up revenue on a store made seconds ago; focus
lost after Apply, Restore, Duplicate and Delete draft; the shopper told why the cart emptied only on
the cart page; a blank store selling the shared catalogue; a USD order formatted in Swedish after a
restore; the wizard's "4 / 4" wrapping on a phone; empty-state copy that promised actions the page
did not have.

### Not done here

- The verb stays **Apply** (the plan's word); the dialog's first line says the store becomes a copy.
- The Products list shows a copied store's products beside the originals with the same SKUs; the
  Sales channel filter tells them apart. A store column there would be a Products-page change.
- Preview of a theme still opens its showcase store, so it is unavailable while that store runs
  another theme (decided in the plan); a read-only preview from the seed would lift that.
- Chats kept through an Apply show under the new store's assistant; a stale screen-reader message can
  stay on an emptied checkout; the store-change note is kept for the page view only.
- Duplicated themes show "—" as their creator; a row menu opened with Enter keeps focus on its
  trigger (MpRowActionsMenu, app-wide).
- Collections, pages, menus and the header and footer are still not kept in the browser.

## Lumos demo store (store themes, part 5) — 2026-11-24

A fourth demo store and library theme, **Lumos Home (demo)** (channel `lumos-demo`, store #15, slot 5): furniture,
lighting and decor in US dollars, no subscriptions. It is rebuilt from the live UAT theme Lumos v1.1.9 (UAT account 1400,
store #34, crawled read-only in Chrome) with the look of the Lumos Figma style guide (file nhXItT4Eiahp5qnE8nGNmY).
Decided with the user: a whole demo store like Northfold and Torqline; furniture and home; Figma decides the look (colours,
Inter, uppercase 64/32 headings with 48/24 on phones, 4px buttons, the product card, forms) and UAT the structure
(sections, their order, settings and behaviour); UAT's contrast failures are not copied; a simple wishlist; made-up brands
in place of the real brand logos UAT shows. Its walkthrough is `docs/store-builder/lumos-demo-script.md`.

- **Catalogue:** 20 pieces (5001-5020) from six made-up makers (Oakmere, Linden Row, Morrow & Pine, Halden Works, Cove & Co,
  Brightwell Studio), with fabric, finish and colour swatches or sizes, specifications (Width, Depth, Height, Seat height,
  Weight, Materials, Care, Assembly) and warranties; nine collections; the "Winter home event" campaign (COZY20, 20% off the
  living room); search rules; "Complete the room" recommendations; 50 free Unsplash photos and six SVG logos drawn for the
  demo (`public/storefront/lumos/CREDITS.md`).
- **Sections drawing additions** (all optional, read only by the sections drawing, so the stores before it are unchanged;
  `themeVars.test.ts` pins their variables): theme styles `headingWeight`, `cardColor`, `cardRadius`, `cardShadow`,
  `buttonBorderColor`, `buttonHoverColor`, `buttonCase`, `tintColor`, `measure`, `gutter`, `heroTitleSize`,
  `sectionTitleSize`, `controlBorderColor`; the image banner's badge, accent words, "Words on the left" and up to three
  stats; the collection grid's looping carousel with dots, labels over photos, tint and per-tile accent words; a new
  `logo-strip` section; eyebrows on featured products (with Previous/Next) and the icon row (with centred card tiles);
  specification and warranty rows for any store whose products carry them; the header's search field, the footer's tagline,
  newsletter column and legal links; the `Boxed` product card; the `facets` setting on a collection grid.
- **Wishlist:** hearts on Boxed cards and the product page, a header heart with its count, and `/wishlist`, on a
  sections-drawing store whose header lists the wishlist tool. Kept per store in `mp.storefront.wishlist.v1`; Apply, Restore
  and Delete empty it with the cart, and their dialogs say so.
- **Chat:** the `home` profile (`src/chatbot/homeAnswers.ts`) answers sizes, whether a piece fits a space (and through a
  doorway), materials, care, assembly, warranty and delivery from the product's own specifications and the store's pages.
- **Admin:** the product editor's Specifications card shows for any product with specifications, with the chat's labels as
  suggestion chips; a product without photos in a furniture store draws a sofa (`packShot` shape `furniture`). The theme
  builder edits and previews every new section and setting.
- Ids: chatbot 104, CDP list 905 "Lumos Home customers", announcement email 9004, timezone America/Los_Angeles. The test
  stores that sat on slot 5 moved to 10 and 11.

### Reviews

Three independent reviews (shopper, merchant, code) ran on the integrated work, each serious finding re-checked by a
skeptic; all 16 were confirmed and fixed. The largest:
- form field borders at 1.23:1 (now `controlBorderColor` #949494, 3:1, on every field including the newsletter);
- the chat answering "do you assemble?" with delivery, calling a sold-out colour available, failing a doorway check for
  pieces that arrive in parts, and treating "my 72 inch table" as a piece to buy;
- the chatbot preview answering two of Lumos's quick prompts wrongly (size and sale questions now get the live-store line
  unless a knowledge entry really answers them; this also fixes Northfold's and Torqline's previews, which answered "What's
  on sale?" with other entries);
- the builder canvas not drawing Lumos as the storefront does (Boxed cards, the header search field and heart, the
  product page, the phone hero), also on the store's Overview and Themes pages;
- Northfold's and Torqline's inspectors showing blank or invalid values for the new fields (now each field's default);
- Theme styles unable to show or edit Lumos's look (hex fields, case-insensitive presets, Card corners, Card shadow,
  Button labels, Tint color);
- a fourth hero stat accepted but not drawn (capped at 3 with the reason);
- accent words on the room tiles below 4.5:1 on phones; quick add showing another colour's photo without saying so;
- copy that contradicted the photos (rewritten to match what each photo shows), and the rug's first photo leading with a
  sofa;
- collection filters that mixed rug, bed and table sizes (Lumos now shows Category, Color, Brand and Price through the new
  `facets` setting).

### Not done here

- Three colourways have no photo of their own (the Arlo sofa's Slate and Moss, the console's Black): they show the first
  colour and say "Shown in Oat". The Ridge chairs (a set of 2) are photographed as one chair.
- The logo block's picture is seeded only: images are not editable in the theme builder yet (as for every section).
- The builder's add-block menu still draws a raw list item; focus does not move into a block just added.
- The product editor's Attributes card (the packed box) and the Specifications card both have Width and Height fields.
- `facets` is a seed-only setting (no builder control yet).
- Aurora (an outdoor gear store built on the UAT Aurora theme) is part 6.

## Aurora demo store (store themes, part 6) — 2026-11-24

A fifth demo store and library theme, **Aurora Outdoor (demo)** (channel `aurora-demo`, store #16, slot 6): outdoor clothing
and footwear for women and men, with a few packs and accessories, in US dollars, no subscriptions. It is rebuilt from the
live UAT theme Aurora v1.8.9 (UAT account 1400, store #34, crawled read-only in Chrome). Decided with the user: a whole demo
store like Northfold, Torqline and Lumos; a real serif for headings (Source Serif 4, weight 700) in place of the browser's
Times fallback UAT shows, body text in `system-ui`; the Aurora header and footer on every page (not UAT's generic "sy-" set);
the apparel chat profile; home = UAT's full-bleed banner and Featured Collections slider plus a few existing sections in
Aurora's style. UAT's defects are not copied (the font fallback, no type scaling on phones, low-contrast field borders and
small text). Its walkthrough is `docs/store-builder/aurora-demo-script.md`.

- **Catalogue:** 20 pieces (6001-6020): down jackets, rain shells, hiking pants, merino tops and hiking boots made for
  women and for men, each named for its wearer ("Women’s Summit Down Jacket", "Men’s Summit Down Jacket"; the chat treats a
  pair as one style), two fleeces, two packs, socks, a beanie, trekking poles, a headlamp, a bottle and a sun hat; sizes and colour
  swatches; seven size charts (women's and men's tops and pants, boots by foot length, socks, hats); ten collections; three
  campaigns (Trail season TRAIL20 running, Layer up LAYERUP15 ended, Boot week BOOTS15 upcoming); search rules; "Goes well
  with" recommendations; 54 free Unsplash photos (`public/storefront/aurora/CREDITS.md`), eight of them colourways, with
  brand marks retouched or cropped out. The product copy and swatches describe what each photo shows (the women's down
  jacket is a boxy puffer, the men's rain shell a pullover anorak, the poles have foam grips), and a chat test replays
  the seeded chats and quick prompts against the real seed.
- **Sections drawing additions** (optional, read only by the sections drawing, so the stores before it are unchanged):
  the header's `Stacked` menu style with social icons and a pill search field (`headerSearch: 'pill'`); the footer layout
  "Menus and newsletter" with accordions on phones; the image banner's "Middle left" position over a shade (white text at
  4.89:1 or better on any photo) and the "White words on the photo" banner, which takes the photo of the template's own
  banner and is offered only where there is one (`ThemeSectionVariant.photoFromBanner`, `bannerPhoto`, `variantPreset`;
  `sectionsFor` takes the template's sections as a 4th argument); the `Framed` product card with a struck "was" price,
  which follows Theme styles › Card corners and Card shadow; theme styles `tileRadius` and `tileShadow` for collection
  tiles (Aurora: product cards 24px with no shadow, tiles 8px with a soft one, as on UAT); `ThemeSectionField.hint`;
  Source Serif 4 loaded in `global.scss`. The builder edits and previews all of them. One rule, `isNewCollection`, keeps
  the "New" badge off the cards of a "New…" row on the home page, the collection page and the builder canvas alike.
- **Size charts:** a chart without measurement columns (socks: sizes only) offers no in/cm switch, on the storefront
  (`isMeasurementColumn`, `hasMeasurements` in `src/storefront/sizeCharts.ts`) or in the admin's chart editor, whose unit
  switch converts only measurement columns (`convertRows(rows, from, to, columns)`; its check is renamed
  `hasValuesToConvert`). A foot length converts to the nearest half centimetre (other lengths as before), and one
  wearer's size guide leaves out the sizes that boot isn't made in.
- **Chat:** the apparel profile answers outdoor questions too (waterproofing, warmth, layering, boot sizes in inches or
  centimetres, as the size guide shows them) from the product's own fabric and the size charts; a store counts as outdoor
  from weather words and warmth ratings, never a laundry temperature. Northfold's replies are unchanged. In the builder's
  chatbot preview, size and "how warm" questions now defer to the live store instead of showing sample cards or an
  unrelated entry; this also changes Vitaheal's preview for questions such as "Help me sleep better" (its storefront
  replies are byte-identical).
- **Admin previews:** the builder, the theme library and the store page now draw the store's chrome and cards the same way,
  through `previewChrome` / `previewChromeFor` (useStorefront) and `previewProducts` (ids, part numbers, sale prices,
  badges; the chat prices its cards by id). The canvas's Standard footer now draws the store's own columns and copyright
  in place of grey bars, so Northfold's, Torqline's and Lumos's footers in the builder and on the Themes page change
  (their storefronts don't).
- Ids: chatbot 105, CDP list 906 "Aurora Outdoor customers", announcement email 9005, timezone America/Denver.

### Reviews

Three independent reviews (shopper, merchant, code) ran on the integrated work, each serious finding re-checked by a
skeptic; all 20 were confirmed and fixed, with most of the 16 nits, in four file-owned tracks each re-checked by an
independent checker. The other four demo stores' storefronts were pixel-identical to HEAD throughout. The largest:
- women's and men's pieces sharing one name, so cards, cart, orders and the admin couldn't tell them apart, and the chat
  priced the men's hiking pants at the women's $79 (now named for their wearer; the chat prices by id);
- the boot size guide listing sizes the boot isn't made in, foot lengths rounded to whole centimetres, and the admin's
  unit switch turning the socks' shoe sizes into centimetres;
- the chat losing a foot length given in cm without the word "foot", keeping the earlier wearer when a question named the
  other one, offering down jackets for "gore-tex" or "hardshell", and suggesting the rating's own layers below a rating;
- two of the chatbot's quick prompts answered wrongly in the builder's preview;
- the Framed card ignoring Card corners and Card shadow; the "New" badge on every card of the New arrivals row on the
  storefront but not in the builder; "White words on the photo" adding a banner with no photo; the selection label
  covering the Stacked header's social icons;
- walkthrough steps that promised a Category filter and a "Shown in" note the page doesn't show.

### Not done here

- Seven colourways have no photo of their own (the rain shells' Slate and Graphite, the fleeces' Forest and Charcoal, the
  women's merino top in Black, both packs in Black): they show the first colour's photos and name it ("Shown in Moss").
- The women's and men's Canyon boots are photographed as two different models, and the Layers tile shows a blue fleece
  no product comes in.
- The wishlist page draws Lumos's Boxed card on Aurora too, because its heart is how a shopper removes a piece.
- The builder canvas shows a cart count of 2 on the Stacked header to show the badge (UAT's builder shows 4).
- The header's Facebook, Instagram and X links all open the store's community page (the demo has no social accounts),
  and keep the networks' names.
- "Words on the left" (Lumos's banner layout) can still be added without a photo; `photoFromBanner` would fix it the
  same way.
- A "New…" row lists the collection in its own order, not strictly newest first.

## Vitaheal in US dollars, merged into the demo stores — 2026-11-30

`feature/vitaheal-demo-pass` (34e716b4, Vitaheal sells in US dollars) merged into
`feature/demo-stores-themes`. Seven files conflicted: the base changed code this branch had moved
into the demo store registry.

- **Breaking (saved browser data):** the per-store slots `products`, `campaigns`, `chatbot`,
  `conversations` and `subscriptions` are now `.v2` for every demo store, not Vitaheal alone
  (`keepPerChannel`). A store that took Vitaheal as its theme, or was made from it, saved the kronor
  seed under its own key, so those are not read again either. `plans`, `merchandising`, `merchandise`,
  `size-charts`, `themes` and `installed` stay `.v1`.
- The Vitaheal theme's announcement bar ("Free shipping over $50") now lives in
  `VITAHEAL_THEME_TEMPLATES` (`vitahealDemo.ts`), where this branch moved the theme.
- The theme library card says "priced in US dollars". Every demo store now sells in US dollars, so no
  Apply or Restore dialog says prices change; the rule stays and is tested on made-up facts.
- The snapshots that pin "the registry changed nothing" were captured again from 34e716b4:
  `vitaheal-app-head.json` with the capture script, `vitaheal-seed.json` (its store-held parts read
  from that commit's own stores and equal to the blueprint here), and `wellness-replies.json` (the
  corpus run on that commit's assistant; 49 of 560 turns read differently). `vitaheal-saved-head.json`
  keeps its values and moves five keys to `.v2`.
- `public/storefront/vitaheal/theme.jpg` (the theme library picture) needs no change: it is the
  store's first screen, which shows no prices. Taken again from the merged build
  (`node scripts/theme-thumbnails.mjs --only=vitaheal`), it came out byte for byte the same.

## Trade accounts: the back office (commerce fast track, slice C) — 2026-12-06

The merchant's side of trade accounts, on `feature/commerce-fast-track`. The rules are in `src/b2b/`
and the store is `src/stores/useTradeAccounts.ts`.

- **Routes and views.** `WholesaleApplications` (`/accounts/:accountId/wholesale_applications`, the
  list archetype) and `WholesaleApplicationDetail` (`…/wholesale_applications/:id`, the detail
  archetype) in `src/views/Contacts/`; `StoreTradeAccounts` (`…/sales_channels/:channelId/trade_accounts`,
  the form pattern) in the store editor, listed under Selling in `storeEditorMenu.ts`. All three compose
  existing `Mp*` components; no new reusable component, so no new story.
- **`MpStatusChip` gets `type="application"`.** Pending is warning (it waits on the merchant), Info
  requested is brand (it waits on the applicant), Approved is success, Rejected is danger, Withdrawn and
  Revoked are neutral. Added to the story's type list and `FullMatrix`.
- **Sidebar.** "Wholesale Applications" in the CDP group. A nav item can now carry a `badge` (the
  group already could): here the number of pending applications, on the accent pair
  (`--accent-default` / `--accent-on`), sized from `component.chip.height.sm`.
- **Permissions.** One row in the catalog, `commerce.wholesale` (view; edit is assign, note and
  request info; manage is approve, reject and revoke). MCC Admin has all three, Store Operations view
  and edit. The pages do not check them yet, like the rest of the prototype.
- **Orders.** An order's details show the buyer's PO number when it has one. A draft order can be
  raised on a demo store and becomes that store's order, tagged Wholesale for an approved trade buyer.
- **Contacts.** An approved buyer's contact carries the Wholesale tag and the company's name. It is
  brought in line from the saved applications as the app starts and after each change, since contacts
  are not kept in the browser. `addContact` takes `{ onboarding: false }` for a contact the app makes
  itself, so the "add contacts" step is not ticked.
- **Renames and breaking changes:** none. No saved-data slot moved.
- **Not done here:** nothing was checked in a browser in this step; the applicant is sent no email;
  the pages do not enforce the new permissions.

## Health and supplements theme on Vitaheal (commerce fast track, slice T) — 2026-12-07

The theme page's must-haves on the Vitaheal store, on `feature/commerce-fast-track`. Vitaheal stays on
the classic drawing; storefront views remain out of system on purpose (P4-8), so the new CSS uses the
`--sf-*` theme variables, not Marobase tokens.

- **New optional fields (no renames).** `ProductDetail` gains `supplementFacts`, `ingredients`,
  `directions`, `warnings`, `faq` and `claimBadges`; `Product` gains `rating` and `reviews`;
  `StorefrontChrome` gains `claimBadges` and `disclaimer`. The types are in the new
  `src/storefront/productContent.ts`, with the pure rules that read them (stars, badges, review
  dates, kit contents and saving). `SubscriptionPlan` gains an optional `variantId` (a plan tied to
  one variant), and a subscription's line an optional `variantId` and `variantTitle`.
- **Breaking (saved browser data):** the per-store `products` slot moved from `.v2` to `.v3`, so
  products saved before these fields are not read again. The slot name is shared, so every store's
  saved products reset once.
- **Classic product page.** `StorefrontProduct.vue` now uses `StorefrontVariantPicker` for any product
  with options (it opens on the lowest-priced variant that can be bought, `cheapestSelection`), a
  was/now price, and `StorefrontProductRows` in place of the Description block for a product with more
  than a description, with the store's disclaimer under them. Products with nothing more keep the old
  Description block, so other classic stores look as before. A kit (`Product.components`) lists its
  parts and saving.
- **New storefront components, each with a Product story:** `StorefrontRating` (stars read as one
  image with their label), `StorefrontClaimBadges` (link chips on `--sf-badge-custom`), and
  `StorefrontSubscribeSave` (the Subscription collection's explainer; its cancel sentence comes from
  `cancelTermsText` in `src/subscriptions/plans.ts`, the one place it lives). A story for the existing
  `StorefrontProductCard` and `StorefrontPurchaseOptions`, and a Supplement story for the rows.
- **Other classic pages.** The home page draws the store's claim badges as a strip under its first
  banner, from the badge list, not a new section kind, so the builder's section registry and
  `themeVars.test.ts` are unchanged and stores without badges look as before. The classic footer prints
  the store's disclaimer above the copyright. A content page opens at the section a link's `#id`
  names (`/page/quality#vegan`).
- **Seed copy.** Vitaheal said "Free shipping over $50", a threshold the checkout never had (it charges
  no shipping); its announcement, FAQ page and chatbot entry now say shipping is free on every order.
  The pinned fixtures were updated for that string only: `vitaheal-seed.json`, `vitaheal-app-head.json`
  (`fresh.chatbot`) and `wellness-replies.json` (the 24 turns that quote it).
- **Review fixes (same day).** So the plans agree with "free on every order, subscription deliveries
  included", the Monthly subscription ships free too (`freeShipping: true`), and two seeded reviews
  stopped contradicting the store (free shipping on the 3-month supply only; a shopper moving a
  delivery date, which only the merchant can). `vitaheal-seed.json` (`products`, `plans`,
  `subscriptions`) and `vitaheal-app-head.json` (`fresh.products`, `fresh.plans`, `fresh.contracts`)
  were taken again for those strings and that flag only.
- **Price labels as a rule.** The classic page's trade / sale / plain price choice moved out of the SFC
  into `pagePrice()` in `src/storefront/productPage.ts` (new export, tested): a trade price wins over a
  sale, and only a product with options shows a "was" price.
- **Chat.** On Vitaheal the store assistant also answers "What's in Unwind?" and "How do I take it?"
  from the product's own facts, ingredients and directions (`src/chatbot/supplementAnswers.ts`), and
  never answers a question across the range or about a plan with the label of the page it is asked
  on. Behaviour change on the classic drawing: a suggested product with options now links to its page
  ("Choose options") instead of adding a line with no variant, as the sections drawing already did.
- **Colour pairing.** The kit box and the Subscribe and save panel mix their fill from the theme's own
  text and background when no `--sf-surface` is set (the classic drawing sets none), and set the ink.
- **Checked afterwards (lead, 2026-12-07):** the product page, chat answer, home strip, Subscribe
  and save explainer and badge anchors were checked in a browser, and Northfold shows none of it.
  The Vitaheal theme picture (`public/storefront/vitaheal/theme.jpg`) was retaken with
  `npm run build && node scripts/theme-thumbnails.mjs --only=vitaheal` and now shows the badge strip.

## Subscriptions for BKM (commerce fast track, slice B) — 2026-12-07

What BKM needs from subscriptions on day one, on `feature/commerce-fast-track`. The rules are in
`src/subscriptions/` (pure, tested); storefront views remain out of system on purpose (P4-8), so their
new CSS uses the `--sf-*` theme variables, not Marobase tokens.

- **New optional fields.** `SubscriptionPlan.renewals` (per product: `{ sourceProductId, firstUnits?,
  renewsAs: { productId, variantId?, qty } }`) and `minOrders`; `LinePlan.renewsAs` (the renewal step
  as bought: product, variant, name, SKU, quantity, price) and `minOrders`; `SubscriptionContract.skipped`
  and `failure` (`{ reason, attempts, lastAttemptOn, nextRetryOn, product? }`, `product` being the
  name of what failed, so a swap since does not rename it); `ContractEvent.kind`;
  `Product.purchaseOption` (`'both' | 'subscription'`) and `hiddenFromStorefront`. The stored status
  `'Payment failed'` is unchanged whatever the failure's reason.
- **New modules.** `src/subscriptions/settings.ts` (what a store lets subscribers do themselves,
  `shopperActions`, `changesClosed`) and `src/subscriptions/orders.ts` (order type, the 30-day
  upcoming-orders export).
- **Breaking (saved browser data):** the per-store `plans` slot moved from `.v1` to `.v2` and
  `subscriptions` from `.v2` to `.v3`; a new `subscription-settings.v1`. The slot names are shared, so
  every store's saved plans and subscriptions reset once. Products moved from `.v3` to `.v4` too: the
  new fields are optional, but Vitaheal gained the kit and two refills that its plans and subscribers
  name, and `.v3` had already been saved on the health and supplements theme's preview.
- **Breaking (code):** `boughtOnce` (`src/storefront/cart.ts`) returns `{ lines, dropped }`: a line on
  a plan whose product is sold only on a plan is taken out, not bought once. `renewsAsText`
  (`plans.ts`) was deleted: nothing drew it; the screens use `renewsAsLine` and `stepLabel`.
- **Rename:** `contractOfOrder` became `contractsOfOrder` (the rule in `contracts.ts` and the
  `useSubscriptions` method), returning every subscription an order belongs to. The only caller was
  `OrderDetail.vue`.
- **New route and page:** `SubscriptionSettings` (`/commerce/:accountId/subscriptions/settings`, the
  form pattern) with a Settings item under Subscriptions in the sidebar (AppSidebar is QA-mapped;
  `qa:export` not re-run here).
- **Merchant screens** compose existing `Mp*` components: `MpFormDrawer`s for swap product, quantity
  and address on a subscriber; a Failed renewals tab with reason, attempts and next retry; renewal
  rules and a minimum in the plan drawer; Sold as and Hide from the storefront in the product editor;
  a subscription card on the order page; an order-type chip and filter on Sales Orders (not on the POS
  Transactions page). `MpStatusChip` is unchanged: the reason sits as text beside the chip.
- **Storefront.** New `StorefrontSubscriptionCard` (Product story, `isolateStorage`), taken out of
  `StorefrontAccount.vue`; the page keeps one open question across the cards and the message line.
  Skip now sits beside each of the next three deliveries (the film's click was updated). New optional
  `renewals` prop on `StorefrontPurchaseOptions` (StarterKit story); the options show whenever a plan
  is offered, so a product sold only on a plan gets its card. Product page, cart, checkout (line,
  consent, confirmation) and order page state what later deliveries send and cost. A product link on
  the order page and the card shows only for a product the store's shoppers see.
- **Behaviour changes:** a product sold only on a plan is not a trade buyer's to order (no Quick order
  row, Order again leaves it out, its page says so); the chat's suggestion for it reads "Choose a
  plan" and opens its page; the chat's Skip follows the store's self-service settings; a renewal held
  for stock or a removed product reads "On hold" to the shopper.
- **After review (same day):** a product sold only on a plan is never sold once: with no active plan
  it has no option and its page says it can't be bought now (`purchaseOptions` returns no option). A
  trade buyer signing in takes the kit out of the cart, and the cart says why. Moving onto a plan with a
  minimum takes it on, counted from the move. Changes close only inside the cutoff before a charge
  date still ahead, so an overdue date (renewals are manual) closes nothing. A shopper's early Order now
  on a product that can't be sent records no failed renewal. The chat names only the changes the store
  offers when asked about cancelling. The upcoming-orders export counts held renewals' next tries and
  overdue charges. The order page's subscription card shows Renews as.
- **Not done here:** nothing was checked in a browser in this step.

## Themes by industry and trade-only prices (commerce fast track, slice D, step 1) — 2026-12-07

The first part of slice D on `feature/commerce-fast-track`: the theme library filtered by industry, and a
store that shows its prices to approved trade buyers only. No new store yet (step 2 adds the candy
wholesaler).

- **Industry.** `DemoStoreBlueprint.industry` (`ThemeIndustry`: health, apparel, automotive, home,
  outdoor, food), with `THEME_INDUSTRY_LABELS` and `industriesOf` in `src/storefront/demoStores/index.ts`.
  `card.kind` stays the line the card prints, so `ThemeLibraryCard`, Create sales channel and their
  tests are unchanged. On the Themes page, `MpFilterTabs` sits inside the Theme library card, between
  `MpSectionHeader` and the library (outside its flex gap, so the tabs' own bottom margin is the only
  space), "All" first, one tab per industry present with its count, `controls-id` on the grid, and
  `MpEmptyState` when a filter shows nothing. The store's own theme, while it can be restored, stays in
  every filter, so a filter never hides Restore.
- **Who can see prices and order.** `TradeSettings.access` (`'everyone' | 'approved'`,
  `TRADE_ACCESS_OPTIONS`), edited on Store › Trade accounts as a radio group in `MpFormField` with a hint
  that says what shoppers see. One rule, `pricesShownTo` (`src/b2b/settings.ts`), read through
  `pricesShownOn` and `storefront.trade.pricesShown` (`src/views/Storefront/storefrontTrade.ts`). While
  it is false: no price, sale mark or Add to cart on either drawing's cards, quick add, product page,
  search, recommendations or chat cards; no price filter or sort (`withoutPrices`, `listingSorts(page,
  { prices })` in `facets.ts`); no express buttons, instalment lines or payment marks (footer included);
  the chat assistant is handed products without prices (`withoutPrice` in `storeAssistant.ts`); the cart
  and checkout show a note instead. Quick order was already for approved buyers only.
- **New component:** `StorefrontPricesHidden` (Product story): "Sign in to see prices" and, while the
  store takes applications, "Apply for a trade account". Out of system on purpose (P4-8).
- **Renames and breaking changes:** `TradeSettings` gains a required `access`, so code that builds
  settings must set it (Vitaheal's seed says `'everyone'`). `isTradeSettings` now guards
  `SavedTradeSettings`, whose `access` is optional, and `savedSettings` reads it as everyone. No
  saved-data slot moved: settings this browser saved before read back unchanged and are not written
  again. Every store there is today shows its prices to everyone (tested).
- **Not done here:** nothing was checked in a browser in this step.

## Hallonvik, a candy wholesaler demo store (commerce fast track, slice D, step 2) — 2026-12-07

The second part of slice D on `feature/commerce-fast-track`: a sixth demo store and theme, **Hallonvik
Candy (demo)** (`hallonvik-demo`, store #17, blueprint slot 7, industry `food`, card kind "Candy
wholesale"), built by the recipe in `docs/store-builder/demo-stores.md`. A made-up Swedish candy maker
selling to US and Canadian retailers in US dollars, trade-only (`TradeSettings.access: 'approved'`). The
plan's working name, Sockerlund, was dropped after a web check: Sockerbit is a Swedish candy brand sold
in the US, and the names are too close.

- **Seed:** `src/storefront/hallonvikDemo.ts` and `src/storefront/demoStores/hallonvik.ts`. 18 products,
  one pack and one variant each: nine pick and mix tubs (2 to 3 kg) and nine cases of bags (16 to 24
  bags of 80 to 120 g), at trade prices per tub or case. Each has spec rows for article number, a GTIN-13
  in the GS1 restricted-circulation range (prefix 27) with a correct check digit, case pack, net weight,
  flavor, dietary, allergens, may contain, ingredients, nutrition per 100 g, shelf life, storage, cases
  per pallet and origin, and a description ending in the same allergen sentence. Candy type is the
  Category filter (`facets: 'category,price'`); formats and dietary needs are collections. Pages: About,
  Export, Questions from retailers (FAQ), Contact, Trade terms, Privacy policy. Two campaigns (ended,
  scheduled), search synonyms and redirects, a "Goes well with" engine.
- **Trade:** on, approved buyers only, Wholesale by default, phone and tax ID required, a $500 minimum,
  bank transfer, 30 days before applying again, no price list (the catalogue prices are trade prices,
  so no "Trade price" label shows; tested). Five applications: two pending, one info requested, one
  approved (`clara.holm@example.com`), one rejected with the reason shared.
- **Pictures:** the products are drawn pack shots; `packShot.ts` gains a `tub` shape for pick and mix
  (the `box` read as a carton). The home banner and three collection tiles are flat SVG drawings made
  for this prototype, credited in `public/storefront/hallonvik/CREDITS.md`. `theme.jpg` is not captured
  yet (`npm run themes:thumbnails -- --only=hallonvik`); its test is skipped until then.
- **Chat:** a `confectionery` assistant profile (`assistantProfiles.ts`) and `src/chatbot/candyAnswers.ts`:
  allergens, ingredients, dietary facts, nutrition, case packs, shelf life and article numbers from a
  product's rows, every allergen answer ending "Always check the label on the case"; the minimum order
  and how to open a trade account from the store's trade settings, which the chat now hands in as
  `AssistantContext.trade`; never a price to someone who cannot see prices. `ASSISTANT_KINDS` names it
  "a candy wholesaler".
- **Registered:** `DemoStoreId`, `AssistantProfileId`, `DEMO_STORES` (appended), CDP list 907, email
  content 9006, `SEEDED_LISTING`, `STORES` in `scripts/theme-thumbnails.mjs`. Fonts already loaded
  (Space Grotesk, Figtree): no new font download.
- **Tests:** `tests/storefront/hallonvikDemo.test.ts`, `tests/b2b/hallonvikTrade.test.ts`,
  `tests/chatbot/confectioneryAssistant.test.ts`. Updated: the slot list in
  `demoStoresInstall.test.ts`, the profile ids in `assistantProfiles.test.ts`, `STORES` in
  `themeSwap.test.ts`, the industries and the trade pages a store serves in `demoStores.test.ts`, who
  sees prices in `access.test.ts` and `tradeStorefrontApp.test.ts`, the pending and tagged counts in
  `tradeAccountsApp.test.ts`, and "no other demo store takes trade accounts" in `vitahealTrade.test.ts`.
- **Renames and breaking changes:** `PackShape` gains `'tub'`; `AssistantContext` gains an optional
  `trade`. No saved-data slot moved.
- **Not done here:** nothing was checked in a browser; the theme thumbnail is not captured; flavor is a
  spec row and a search word, not a filter (`facets.ts` has no flavor group).

## Slice D complete: themes by industry and a trade-only candy store (commerce fast track, step 3) — 2026-12-07

Slice D on `feature/commerce-fast-track` in one place, with what this last step added. Steps 1 and 2
are the two entries above.

- **Industry on the blueprint:** `DemoStoreBlueprint.industry` (`ThemeIndustry`), labelled by
  `THEME_INDUSTRY_LABELS`; `card.kind` is unchanged.
- **The filter:** `MpFilterTabs` in the Theme library card on Store › Themes, "All" first, one tab per
  industry with its count, `MpEmptyState` when a tab is empty; the card that offers Restore stays in
  every tab.
- **`TradeSettings.access`:** "Who can see prices and order", Everyone (the default, and every store
  but Hallonvik) or Approved trade buyers only, read everywhere through `pricesShownTo`.
- **The new store:** Hallonvik Candy (demo), `hallonvik-demo`, a candy wholesaler with prices for
  approved trade buyers only, under Food and drink.
- **This step:** the candy store's screens. Its product page splits the spec sheet into two open rows,
  **Allergens and ingredients** first, then **Specifications**: a `collapsible-row` with source `specs`
  may name its spec rows in a `labels` setting, and one without shows the rest (`productRows`); with no
  `labels` anywhere, a store's page is exactly as before. The storefront filters gain **Flavor** and
  **Dietary** (`FacetKey` `flavor` and `dietary` in `facets.ts`), read from a product's Flavor and
  Dietary spec rows, so they appear only on a store whose products have them; Hallonvik's grid shows
  `category,flavor,dietary,price`. A closed trade account on a trade-only store now says the store no
  longer shows prices, not that usual prices are back (`StorefrontTradeStatus`). The FAQ, the chatbot's
  knowledge and its caution line now say where the allergens are. Tested: the split, the two filters,
  Hallonvik's filters with prices hidden and shown, and its approved buyer's quick order (18 rows with
  their packs), $500 minimum, bank transfer, PO number and Wholesale tag.
- **Renames and breaking changes:** none renamed. `ListingFilters` gains `flavor` and `dietary`
  (`emptyFilters` and `parseListingQuery` fill them), and `ListingProduct.detail` an optional `specs`. No
  saved-data slot moved.
- **Not done here:** nothing was checked in a browser; the Hallonvik theme thumbnail is still to be
  captured.

## Slice D review fixes (commerce fast track, step 4) — 2026-12-07

What the review of slice D confirmed, fixed on `feature/commerce-fast-track`.

- **Thumbnail:** `public/storefront/hallonvik/theme.jpg` captured with
  `npm run themes:thumbnails -- --only=hallonvik`; its test in `demoStores.test.ts` runs again.
- **Apply, Restore and Create say who sees prices:** `themeFacts` reads the theme's
  `trade.settings.access`; applying a trade-only theme (Hallonvik) to a store that shows prices to
  everyone adds "Only approved trade buyers who are signed in see prices and can order; everyone else
  sees the products without prices." and, when the store has no approved buyer (applications stay with
  the store), "This store has no approved trade buyer yet, so no one can order until it approves an
  application." The other way round: "Every shopper sees prices and can order." Restore says "Prices and
  ordering go back to approved trade buyers only." or "Every shopper sees prices and can order again."
  when that changes back, and Create sales channel's summary of a Hallonvik copy ends "only approved
  trade buyers see prices and can order". Tested in `themeSummary.test.ts` and `themeSwap.test.ts`,
  whose `assertRuns` now also checks the store has the theme's trade settings.
- **Sold out with prices hidden:** the sections product page says "Sold out" above
  `StorefrontPricesHidden` when the choice cannot be bought, since Add to cart, its only stock signal,
  is gone. A `PricesHidden` story on `StorefrontProductMain` renders that branch for the smoke check.
- **Copy:** Hallonvik's chocolate leaves the warehouse with at least 5 months of its 9 left (it said 4),
  as the FAQ and the chatbot say "at least half"; tested. The "trade-only prices" change note links to
  Store › Trade accounts on Hallonvik, where the setting is. `StorefrontPricesHidden`'s docs name
  Hallonvik as the store that sells this way, and its signed-in story signs in on Hallonvik, which no
  other story in the file shows, so a sign-in a reload leaves behind cannot reach them.
- **Tests:** the confectionery chat's no-price check reads the whole reply, not just its text.
- **Renames and breaking changes:** none renamed. `ThemeFacts` gains `tradeOnly` (required);
  `StoreFacts` gains optional `tradeOnly` and `tradeBuyers`; `RestoreFacts` gains optional `accessBack`.
  No saved-data slot moved.
- **Not done here:** nothing was checked in a browser.

## Whole-branch review fixes (commerce fast track, step 5) — 2026-12-07

What the review of the whole `feature/commerce-fast-track` branch confirmed, fixed in the working tree.

- **Maropay follows other tabs:** `useMaropay` listens for its account's record being saved in
  another tab and takes it (then projects again; checkout orders are made once). An admin tab opened
  before the storefront's checkout no longer gives Charge now the checkout's order id and number, nor
  writes its older record over the storefront's checkouts, and it lists the store's new orders without
  a reload. A removed record (a reset in another tab) is left alone. Tested in
  `tests/subscriptions/adminTabOrdersApp.test.ts`.
- **Change plan quotes what it charges:** `unitPriceOf(product, variantId, currency)` in
  `src/subscriptions/plans.ts` (the variant the subscriber holds, else the lowest price) is what
  `changePlan` charges and what the shopper's card and the merchant's drawer quote.
- **Drafts marked as paid** take ids from 800001 and numbers from #30001, clear of the web seed,
  Vitaheal's subscription orders, the registers and checkouts (`DRAFT_ORDER_ID_BASE` in
  `useCommerce.ts`); before, they could take a seeded order's number or a later renewal's id.
- **Copy:** the What's new note on subscriptions no longer names the prospect (a seed test now reads
  the change notes too); the Subscribe and save explainer no longer opens by promising cancelling at
  any time when a plan has a minimum; Vitaheal's FAQ, Terms and two reviews no longer promise a
  reminder email; Hallonvik's FAQ sends a pallet request to the trade desk, since an order has no
  field for it; the film says nine products sync.
- **Candy chat:** "Which candy is vegan?" asked on a product page suggests vegan candy instead of
  answering about that product.
- **Trade-only and trade buyers:** a subscription card shows no price and no Order now, Try again,
  Change plan or quantity while the store hides prices from the shopper; the account page does not
  send such a shopper to subscribe. The chat offers no "Choose a plan" on a kit to a shopper offered
  no plan (a trade buyer).
- **Gating:** CDP › Wholesale Applications needs Commerce (crown and Upgrade to unlock without it, no
  count), and its two routes have the commerce gate. What's new links a note about a store only in an
  account that has the store. An order's subscription card shows only on an order with a line on a plan.
- **Breaking (saved browser data):** the per-store `themes` slot moved from `.v1` to `.v2` and
  `chatbot` from `.v2` to `.v3`, so a theme or chatbot saved before Vitaheal's home text and knowledge
  base named the 3-month minimum and free shipping is not read again. Every store's saved themes and
  chatbot settings reset once. `vitaheal-saved-head.json`'s chatbot key moved to `.v3`.
- **Renames:** none in code. New export `unitPriceOf` (plans.ts).
- **Not done here:** nothing was checked in a browser.

### MpListRow links keep their href (2026-12-07)

- **Bug (predates this branch):** `MpListRow` with `to` passed `href: undefined` along with `to`. Vue
  lets fallthrough attributes win, so that `undefined` replaced the `href` the RouterLink renders: every
  linked row in the app was an `<a>` with no `href`. A click still navigated (the RouterLink's handler),
  but the row was not in the tab order and had no link role. Found on the What's new page.
- **Fix:** `linkAttrs` passes only what the tag needs (`to`, or `href`, or `type="button"`).
- **Checked in a browser:** What's new rows now carry their `href` (seven linked notes).

### Register sales get ids of their own (2026-12-07)

- **Bug (this branch and #31, already fixed on master in `17ff98e8`):** `addPosOrder` took "highest
  order id + 1". After a storefront checkout (ids from 900001) the next register sale took the id the
  following checkout gets, so two orders shared an id; with no checkout yet it took the next id in
  Vitaheal's seeded subscription-order range (3001-).
- **Fix:** register sales count up from 100001 (`POS_SALE_ID_BASE`, as master does), clear of the
  seeded sales (2000-), subscription orders (3001-), drafts (800001-) and checkouts (900001-).
  Their `POS-` numbers are unchanged. When this branch takes master, keep master's version.
- **Test:** `tests/pos/posOrderIdsApp.test.ts` (checkout, register sale, checkout: all ids and numbers
  distinct). Failed before the fix.
- **Checked in the app:** a card sale on the register became order 100001 (POS-12122), opened from
  Commerce › Orders. Register sales are still kept in memory only (unchanged), so a full reload drops them.
