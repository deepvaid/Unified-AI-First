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


## Da Vinci flow + graph generation — 2026-09-29

Per CLAUDE.md → "Log every rename or breaking change in the session changelog". Branch
`claude/davinci-flow-ui-bugs-3ef6c2`, eleven commits. A merchant-facing bug pass on the copilot flow, chiefly
chart generation: a drafted chart usually could not be added, the requested chart type was ignored, every
preview was sample art, the in-chat revenue chart had a fake axis and dead buttons, and the full-page
experience had no chart path. Routing, request resolution, history and conversation rules live in pure
modules (`src/davinci/`, `npm run test:davinci` — 290 `node:test` tests, also run under
`TZ=America/Los_Angeles`); the audit that started it is `docs/davinci-copilot-audit-2026-09.md`.

### Fixed

- **Routing** — `src/davinci/promptRouting.ts` picks one of `widget | widget-hint | intent | gemini`. An
  explicit chart request no longer loses to a keyword intent ("Create a revenue by channel widget" was the
  canned revenue card); questions ("Which of my products should I put on sale?", "Explain this chart") go to
  Gemini instead of a canned card; one engine question no longer traps every later prompt (the clarification
  slot moved into the copilot store, only claims a reply that answers it, and New chat clears it).
- **Chart requests** — `src/davinci/widgetRequest.ts` resolves a prompt to a metric and a view the catalog can
  really draw. "Line chart of orders" is a KPI *plus a note saying so*, not a silent KPI; a pie of top products
  is the ranked list plus a note; variants are always explicit ("Line" no longer renders as an area).
- **Adding a draft** — Refine offers only the views the metric supports; a full dashboard (24 widgets) or an
  account without the cloud disables Add with a visible error instead of failing silently; one "Widget added"
  toast; "Added" persists on the message and clears if the widget is deleted.
- **Live previews** — draft cards, Refine and Expand render the real `DashboardWidgetCard` on live data
  (Orders 43, not 14,326). `DvDraftPreview` is deleted.
- **Data behind the charts** — orders parse as local days (`parseLocalDateKey`; they were a day early west of
  UTC), contact growth / ticket volume / revenue by channel are real series, per-send widgets say "Last N
  sends" / "Most recent" / "All time" instead of a range they ignore, and charts re-measure when the docked
  drawer changes their width.
- **In-chat revenue chart** — `DvChartCard` composes `DashboardChartWidget` (currency axis, legend, tooltips,
  dark mode), draws the prior week dashed, and its Save / Download CSV / Enlarge buttons work.
- **Full-page experience** — the same responder as the drawer (`useDaVinciResponder`): widget drafts, tool
  steps, Gemini with workspace context and a Stop, a generation token so a reply can't land after New chat or
  leaving, no listeners or mic after leaving mid-greeting, Esc closes a dialog before it exits.
- **Gemini reliability** — 9 s upstream timeout, 12 s client timeout, "Advisor busy" vs "Advisor offline",
  and a truncated model reply is salvaged or rejected, never shown (or read aloud) as raw JSON.
- **Guided flows** — only a session the merchant *started* answers typed text; visiting a screen or a
  `?source=davinci` link never creates one; "never mind" pauses the wizard; an explicit campaign ask resumes a
  paused one. Onboarding stays guide-only (see below).
- **Drawer lifecycle** — the full-page copilot no longer mounts a second visible drawer; below 960px the
  drawer no longer closes on every navigation (and drops the reply); hiding keeps a reply in flight; the app
  bar's "Ask Da Vinci about X" opens on X; the read-aloud menu reflects the voice-onboarding flag.
- **Honest actions** — Save segment dedupes by name and shows "Saved"; the content card copies then opens the
  page it names and reports a blocked clipboard; journey offers describe the template the wizard opens;
  there is no fake "Done" toast.
- **History** — `davinci-history-v2` records every conversation (was: only widget drafts) with its transcript
  (40 messages · 30 conversations · ~600 KB, oldest dropped first). Choosing a row restores it on every surface
  and via `/da-vinci/copilot/:conversationId`; deleting the open conversation clears the screen; Delete all
  clears the thread.
- **Accessibility / layout** — transcript is a `role="log"`; closed history overlay is `inert`; history rows
  are select + sibling delete buttons; Stop sits beside Send; IME Enter no longer sends; the full-page
  copilot is bounded to the viewport (the composer used to sit thousands of pixels below the fold).
- **Colour pairing** — `DvInsightCard` is an `MpAlert` (container fill + paired ink, 9.0–11.7:1 in dark);
  toasts carry a tone with its own icon and pair, so a failure no longer wears the green check.

### Review pass (same day)

An independent review of the finished branch — run against ~150 realistic merchant prompts and a 40k-prompt
fuzz of the pure modules — found regressions in the routing rules themselves. All fixed, each with a row in
`tests/davinci/`:

- **Cadence and "by X" words no longer steal actions into the widget lane.** "Send a weekly newsletter to VIP
  customers", "Build a segment by country" and "Send a weekly digest" drafted charts. `visualAsk` now
  distinguishes an explicit chart ask from a breakdown-only one; the latter yields to an action intent, and to
  delivery verbs. Text in quotes is a merchant-authored name — `Review my data journey "Weekly Sales Report"`
  is no longer a request for a weekly chart (the journey and theme builders' hand-offs quote their names).
- **A bare metric is only its name.** "boost sales", "sales are slow", "thanks for the orders" drafted a
  Revenue KPI on a dashboard; `namesOnlyMetric` requires every word to belong to the metric's vocabulary (plus
  filler, a range, a number, or "by <measure>": "Top campaigns by revenue" stays a widget).
- **Questions and ideas never launch a wizard.** "What time should I send my campaign?", "I need ideas for a
  campaign", "Where do I add a product?" started the campaign wizard (and engaged a session) or returned the
  product card; questions, ideas/subject-line asks and leading negations ("Don't send…") now reach the advisor.
- **A generic "chart" of a KPI-only metric says so** ("Orders can only be shown as a KPI tile…"), and the
  over-time note no longer claims a metric "isn't tracked over time" (the tile has a sparkline).
- **Clarification slots** ("which engine?", "what should the journey do?") only take a bare engine/page name or a
  short "what about…" — "show revenue trend", "latest orders", "who are my leaders" are other questions.
- **Gemini context** used the setup session of whichever account the store was last pointed at; it now uses
  `isEngagedFor(account.id)`.
- **A queued follow-up is routed when its turn comes** (the reply ahead of it may have started a wizard, and it
  is that wizard's next answer); Gemini history no longer includes turns queued *after* the one being answered;
  a stale request can no longer null a newer request's abort controller.
- **Leaving mid-reply** (the full-page copilot or the experience) no longer strands the question: the answer
  lands in the shared thread, silently. A reply for a thread that was swapped (New chat, History) is still dropped.
- **History robustness** — only a full storage (quota) drops the oldest conversation (a blocked storage used
  to empty the list), one huge message can't evict the others (recorded text is capped), other tabs' changes are
  adopted (`storage` event) instead of overwritten, and quick-reply chips are no longer restored (they belong to
  the live moment). `persistList` / `isQuotaError` live in `src/davinci/history.ts` and are tested.
- **Trial banner vs the full-page copilot** — the expiring-trial banner (53px) sits above the page in the flow, so
  the bounded copilot page ended 53px past the viewport and its composer was cut off. `PlgTrialBanner` now
  publishes its height as `--mp-banner-offset` on `<html>` (`useBannerOffset`, released when it is dismissed or
  gone) and the page subtracts it.
- **Wizard goal sentence** — "to VIP customers" typed as the objective read "the goal is to to vip customers";
  a merchant's own words are quoted, the quick replies read as before ("the goal is to promote an offer").
- **Accessibility / rules** — the draft card's alerts stay quiet inside the transcript (a live log; refined
  below), and the literals the review flagged are now a computed container threshold (KPI row), the
  `widgetHeight.lg` token (enlarged chart) and one declared card measure (experience). 2px focus rings and 1px
  hairlines stay off the scale by the Phase 4 decision.

A second independent review of those fixes (about a thousand prompts, old and new sources side by side) found
that several of them were too broad. Corrected, with rows in `tests/davinci/` (290 tests now) and a
~13,000-prompt metric × lead-in × tail differential against the pre-review code — every remaining lane change
is intended:

- **A bare metric may be put politely.** "Can you show me my open rate", "Give me orders", "today's orders",
  "orders since Monday", "top campaigns by open rate" went to the advisor; lead-in words (polite frames,
  discourse words, request verbs incl. create/build/make), trailing date qualifiers and figure words, and a run of
  measures after "by" are now allowed. "boost sales", "thanks for the orders" and forecasts still are not.
- **Read asks and metric names are not wizards.** "I want to see campaign revenue by folder" started the campaign
  wizard; `want`/`need` only count as making something when nothing is being looked at, and "campaign revenue" /
  "campaign performance" are metric names, not the thing to create.
- **An errand needs a deliverable.** "Run a report on revenue by channel" and "Show revenue by day since launch"
  were downgraded because they contain `run` / `launch`; only send/schedule/launch/run + a newsletter, email,
  campaign, digest… is an errand.
- **A brief may contain ideas, a subject line or a quoted name.** "Send a newsletter with holiday gift ideas",
  `Create a campaign with the subject line "Summer sale"`, "Don't forget to send a newsletter", `Send "Summer
  Newsletter" to VIP customers` went to the advisor; only a request FOR ideas or a subject line does. Quoted
  spans are ignored only after a naming cue (journey, theme, segment, called…), not everywhere.
- **`isQuestion` ignores casing and a greeting.** "How many carts were abandoned" (typed or dictated: capital,
  no "?") was taken as a journey goal, and "Hey Da Vinci, can you create a campaign?" as a question.
- **Engine follow-ups strip their lead-in first** ("What about", "and", "let's go with", "yes"), then must still be
  only an engine or page name — "What about cart abandonment rate?" is not one, "Frequently Purchased Together"
  is.
- **Restored conversations** keep the chips that are just prompts ("Try one of these:") and drop only the ones
  bound to a live wizard or clarification (`IntentCardsProps.bound`); a storage too full for even the live
  conversation no longer evicts the others from memory.
- **Accessibility** — the toast stack is back to a persistent polite live region with per-toast roles, the
  repo's own standard (`MpToastStack`); removing it risked silent toasts. The draft card's alerts are quiet only
  where the host is a live log (`hostAnnounces`), and announce themselves in the voice surface.
- **Wizard** — the "welcome back" sentence uses the same goal phrase as the acknowledgement.

### API added

- **`src/davinci/`** (pure, relative `.ts` imports, `import type` only): `widgetRequest`, `promptRouting`,
  `pendingSlot`, `phrases`, `followUps`, `conversation`, `history`. Also `src/utils/localDate.ts`,
  `src/utils/escapeHtml.ts`, `src/stores/dashboards/rangeLabels.ts`.
- **Composables** — `useDaVinciResponder` (flows → plan → reply, shared by both surfaces), `useDaVinciTarget`
  (one account/dashboard resolution); `askGeminiResult` beside `askGemini`; `isEngagedFor` on both onboarding
  stores.
- **`useCopilotStore`** — `pendingSlot`, `threadEpoch`, `ensureConversationId`, `markDraftAdded`,
  `markChartSaved`, `restoreConversation`, `deleteConversation`, `deleteAllConversations`;
  `DraftSetProps` gained `dashboardName`, `notes`, `added`.
- **Components** — `MpDaVinciBot` `visible`; `DvOrbitVoiceSurface` `name`, `draftNote`, `draftAdded`;
  `DvWidgetDraftCard` `note`, `added`, `filters`; `DvRefineDialog` / `DvExpandDialog` `error`;
  `DvSegmentCard` `savedSegmentId`; `DaVinciToastInput.tone`; `MpAlert` `live="off"` semantics (below).
- **`useDashboards.addWidgetBlocker`** — why a draft can't be added (missing dashboard, 24-widget cap,
  unsupported cloud); metric catalog `timeBasis`.

### Renames and breaking changes

- `DvDraftPreview` (+ story) **deleted** — a live `DashboardWidgetCard` replaces it.
- `DvChartCard` props `bars` / `seriesNames` → `labels`, `series`, `unit`, `saveMetricId`, `savedTo`; it is an
  Apex chart now, not CSS. The `'insight'` chat-component type is removed (an insight is an `intentCards` card).
- `DvSegmentCard` emit `preview` → `open` (offered once saved); `DvContentCard` emit `edit` removed and
  "Use in Campaign" → "Open product editor" / "Open email content".
- `useDaVinciIntents`: `performCardAction` is async; `pending` lives in the copilot store; `buildAiWidgetDraft`
  is gone from `useDashboards` (`resolveWidgetRequest` + `addWidgetBlocker`).
- **`MpAlert live="off"`** now drops the role as well as `aria-live` — `status` / `alert` are live-region
  roles, so omitting only `aria-live` never turned announcements off. The seven pre-existing call sites
  (Maropay ×3, Landing block settings, Order detail ×2, DNS setup) are all static blocks, so they now read as
  plain content; the two new ones are alerts inside the live transcript.
- `DvInsightCard` composes `MpAlert`; its action button is a flat `surface` button, not a tonal severity one.
- localStorage: `davinci-history-v1` → `davinci-history-v2` (old title-only history is dropped on load);
  `davinci-active-conversation-v1` (never written) removed.

### Token added

- `component.preview.widgetHeight.{sm,md,lg}` (200 / 384 / 480) — the definite-height frame a live
  `DashboardWidgetCard` needs (a chart card is its chrome plus a 240px plot floor).

### Deliberate visual changes

- Seeded dashboards change: contact-growth and ticket-volume charts now vary, revenue by channel splits by
  real channel, and subtitles say "Last 7 sends" / "Most recent" / "All time" where the widget ignores the range.
- The revenue chart in chat is the dashboard's chart, with its prior-week comparison.
- Insight cards recolour to the semantic container pairs; toasts show tone icons; history rows are buttons;
  the history overlay starts at the 48px header, not 56px.

### Deliberately unchanged

- While an engaged setup / campaign session is active, other requests keep redirecting to the current step
  (guide-only) — decided with the merchant-facing owner; only account scoping, never-started takeover and
  wizard exits were fixed.
- The wizards' use / change / different verbs and setup's "explore" words.

### Follow-ups this opens

- Per-widget date ranges: Da Vinci states the dashboard's range rather than honouring one from the prompt.
- History and read-aloud keys are global, not account-scoped (restoring a conversation from another demo
  account shows what was said then). Weekly grain isn't honoured by the widget data.
- `WidgetWizardDrawer` is silent at the 24-widget cap (the Da Vinci path now says why); marketing KPI deltas
  are still fabricated.
- `generateJourneyDraft` (`useJourneyGenerator`) is no longer used by the copilot — the wizard never received
  its draft. Wire it to Build with AI or delete it.
- Other viewport-height shells (store editor, retail) still ignore the expiring-trial banner; they can subtract
  `--mp-banner-offset` the way the copilot page now does.
- The app-bar Co-pilot entry on the copilot page itself; the header subtitle ellipsis; the px sweep outside
  touched files; a real-browser check that the mic prompt doesn't appear on a plain dashboard load.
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

## Da Vinci demo readiness — 2026-11-23

A QA pass on the Da Vinci voice workspace and copilot ahead of a prospect demo, on
`fix/davinci-demo-readiness`. Two parts.

### 1. The September fix set, brought up to master

`claude/davinci-flow-ui-bugs-3ef6c2` (the "Da Vinci flow + graph generation — 2026-09-29" entry above,
PR 2) was never merged, so master still had what it fixed: the voice workspace sent Gemini no store
data (it invented products and campaigns), an open clarification swallowed the next question, chips
routed to the wrong lane, history did not restore, draft previews were sample art. Master is merged
into it here. Merge decisions:

- `MpDaVinciBot.vue`: the September reply path (`useDaVinciResponder`: flows → plan → reply, queued
  turns, thread epochs) with the Catalog Co-Pilot lane from master inside `runGeneration`. A live
  catalog context makes the guided flows stand aside; a reply that answers an open clarification never
  opens the catalog. Composer pills are the derived follow-ups (none under a catalog reply).
- `component.preview`: master removed `preview.viewport.mobile`; the group now holds only
  `widgetHeight.{sm,md,lg}` (the live draft preview frames). **Token change:** `component.preview.viewport.mobile` is gone.
- `ChatComponent.type` no longer has `'insight'` (insights are cards inside `intentCards`); the three
  catalog types are added.
- `useWidgetData`: the September ticket fixes (real per-day volume, real channel tally) on master's `visibleTickets`.
- Stories: master's conventions (`overlayDocs`, `isolateStorage`, scenario names, no re-render shells)
  on the September component APIs. `DvRefineDialog`: `SingleView`, `TableDraft`, `DashboardFull`;
  `DvExpandDialog`: `KpiDraft`, `AlreadyAdded`; `MpDaVinciBot`: `AdvisorBusy` kept.

### 2. Fixes found in this pass

- **Segments answer the request** (`src/davinci/segmentRequest.ts`). "Customers who haven't purchased
  in 90 days" returned a canned "High-intent shoppers" card. A request now maps to the segment it
  describes (lapsed, inactive, cart, new, repeat, VIP, high-value, engaged) with its window; a segment
  the account already has is shown with its real count instead of drafted again; a new window is
  estimated from its nearest relative. `segmentVariants` in `dvIntentData.ts` is no longer read at runtime.
- **Campaigns keep the occasion** (`src/davinci/campaignBrief.ts`). "Draft a Black Friday campaign for
  my VIPs" was asked for its goal, then drafted as "First campaign — Special offer". A request that
  names its goal and audience goes straight to the readiness card; the draft is "Black Friday — Special
  offer". "First campaign" naming and the `Onboarding` tag are only for an account that has not sent one.
  `CampaignBrief.topic` is new. Fixed on the way: "Share a newsletter" was filed as an announcement
  (`new` matched `newsletter`).
- **Campaign wizard lets go.** A finished draft no longer answers the next message with "Campaign setup
  is paused"; a request for a segment, journey or engine mid-wizard pauses it instead of becoming its
  goal; New chat ends a brief that began in passing (the voice workspace used to show the first-campaign
  welcome screen).
- **Product descriptions use the catalogue** (`src/davinci/productMatch.ts`). The voice workspace
  alternated two invented products. It now drafts for the catalogue product named, for whatever was
  described, or for the best seller; "Open product editor" opens that product. `DvContentCard` gains
  `productId?`.
- **One product mix** (`src/stores/dashboards/productMix.ts`): the dashboard's "Sales by product name"
  widget and the store snapshot Da Vinci answers from read the same list, so "top sellers" agree to the dollar.
- **Router:** an explicit request to make a segment is a segment whatever goal it describes ("Build a
  segment of lapsed customers" was a win-back journey). 63,525 generated prompts compared old vs new:
  3,150 changed, all `journey → segment` with a segment as the verb's object.
- **Voice workspace (`DaVinciExperience.vue`):**
  - Typing over a spoken reply interrupts it. Send was disabled until Da Vinci finished talking.
  - Starter prompts ("Try saying") show until the conversation begins, mic live or not. They appeared only while the text field had focus.
  - The spoken line is a sentence-case caption on a surface wash, and the greeting is captioned. It was spaced-out capitals, unreadable across the orb's ring.
  - The "Da Vinci" label above each reply was invisible in both themes: it used `--dv-muted`, a surface colour, as text. Now `--dv-text-secondary`.
  - A blocked mic always says so under the mic (the first auto-listen failed silently); an unclassified recognition error says the mic stopped.
  - A thread carried over from the drawer no longer keeps the mic closed after the greeting.
  - "Thanks, that's all" / "Goodbye" ends a hands-free session with a short reply (`isSignOff` in `phrases.ts`).
  - Esc in the message box clears it, then blurs; it no longer leaves the page.
  - A new message scrolls to its start, not its end, so a tall reply shows its own sentence.
- **Speech stream** (`useDaVinciVoice.ts`): a streamed reply that goes quiet for 8s after it has started
  ends there instead of hanging the hands-free loop; Interrupt and End abort a reply that is still arriving.
- **Chrome heard nothing while Safari worked** (`useDaVinciVoice.ts`). Two causes, both fixed:
  - Chrome and Edge record from the microphone chosen in their own settings. When that one is dead (a
    laptop's built-in mic delivering digital silence while the merchant speaks into a headset), the
    session sat on "Listening…" for good. The first capture now checks the chosen microphone; if it is
    silent and the system's input is another, live device, recognition restarts on that track
    (`SpeechRecognition.start(track)`) and a line under the mic says so. With nothing better to use, the
    line names the silent microphone. `micNotice` is new on the voice composable; a `devicechange` resets the check.
  - A listen that another tab cut short came back empty at once, and the hands-free loop re-armed
    immediately: over a thousand restarts a second, a frozen page, and the other tab cut off just as
    often. The loop now waits longer after each cut-short listen and stops after four with "Voice input
    keeps being cut off — it may be in use in another tab or window."
  - The disabled-mic tooltip said voice needs "Chrome or Edge"; Safari supports it too.
- **Voice debug box** (`?debug=1` on the voice page). It reported only the browser's backup voice, so a
  working session and a silent one both read as two dashes. It now names the browser and system
  (`src/davinci/browserName.ts`), the build loaded, whether voice is off, what became of the greeting,
  whether the browser lets sound play, what the cloud voice last did ("no sound came out" when sound is
  held back until a click), microphone permission, and what recognition last did and on which microphone.
  `VoiceDebug` gains `cloud` and `stt`; the voice composable gains `diagnostics()`. The box moved under
  the top bar (it covered the wordmark) and wraps.
- **"Voice off" was invisible.** The setting is remembered between visits and silences the greeting and
  every reply, and the top-right button's label ("Voice on") reads like something to press. A line under
  the mic now says voice is off and where to switch it on.
- **A shared link was silent with no clear way forward.** No browser lets a page speak before one click.
  The page waited 2.4 seconds, then showed "CLICK ANYWHERE TO BEGIN" in 11px capitals under the mic, and
  not at all in a browser without voice input. It now checks at once whether sound can play, and when it
  cannot, a primary **Start Da Vinci** button takes the mic's place with one line saying why; the
  greeting plays from that click. The mic's `--invite` pulse state is removed (the button replaces it).
- **Three first-open experiences to compare** (`?start=muted | welcome | orb` on the voice page; naming
  one also shows it when sound is already allowed). "Start Da Vinci" read as a "click to start" step and
  added a button to a page that already had many. *Muted start* (the default) keeps the page as it is,
  writes the greeting out under the mic and adds one "Sound is off · tap anywhere" chip; the mic, a
  prompt or a typed message also count as the click. *Begin conversation* reuses the onboarding welcome
  card ("Meet Da Vinci", **Begin conversation**, **Type instead**). *The orb is the button* shows only the
  dimmed orb and "Tap the orb to talk to Da Vinci". Tab, Escape and modifier keys no longer start the
  greeting, and neither does the top bar. **Once one is chosen, delete the other two and the switch.**
- **The orb did not move with Da Vinci's voice.** The voice composable has always handed the orb the
  loudness of the audio being played (`OrbAudioFrame.speakEnergy`), but the shared engine
  (`public/dv-orb/dv-orb-engine.js`) never read it: while speaking it ran one made-up pulse whatever was
  said, and the shader keeps the ring's inner edge a fixed circle, so nothing visible changed. Measured
  on the greeting: the ring's radius varied by 0.5px while speaking, the same as at rest. Now the
  engine's speaking energy follows the frame (`nextSpeakEnergy`, tested in
  `tests/davinci/orbSpeakEnergy.test.ts`) and the membrane shader scales the ring by it (7% at full
  voice, 40% of that under reduced motion): the ring swells on each word and settles in the pauses
  (about 9px between a loud word and a pause on a 600px ring; radius tracks loudness at r = 0.93). With
  no audio source (landing and login pages) nothing changes. While a reply is still being fetched the
  orb now waits calmly where it used to pulse as if already talking.
- **The orb shimmers with the low end of the voice, like grains on a speaker.** After the swell, the
  ring still moved as one piece. The voice composable now cuts the orb's 16 bands from the range a voice
  lives in (up to 4 kHz; over the full range speech filled only the first few) and flags them
  (`OrbAudioFrame.voiceActive`). While Da Vinci speaks, every ring particle hops a hair off the ring with
  the voice's first three bands (`uVoiceBass`), each at its own rate, and each quarter of the ring leans
  out or in a little with its own band (`VOICE_RING`, `voiceRingOffsets`, tested; `uVoice`,
  `uVoiceShape`): broad and slow, so the outline stays calm (1.7px out of round while speaking, 1.2px at
  rest). Two stronger versions were tried and dropped: the bands fed to the particle physics (the dust
  across the page went dark enough to sit on the text), and a deep per-area wave (read as too strong).
  Under reduced motion the particles do not hop.
- **Greeting.** "I'm Da Vinci, your guide." → "I'm Da Vinci, how can I help you?" The clip
  (`public/davinci/greeting.wav`) is re-recorded in the same voice (`scripts/bake-greeting.mjs`); the
  clip is keyed by the exact words, so the two must change together.
- **Closing the voice page goes to the dashboard.** The × and Esc went to the Da Vinci landing page
  (`DaVinciAI`), a second Da Vinci screen to get out of. They now go to `Dashboard`.
- **Voice page top bar.** *Breaking:* the **Classic UI** button is removed (Esc and × still exit). The
  voice switch is an icon button (speaker / speaker crossed out) with a tooltip and `aria-pressed`,
  where it was a labelled pill whose label ("Voice on") read like something to press.
- **Advisor:** temperature 0.7 → 0.3 (the same question gets the same answer); the written reply uses
  digits and symbols, the spoken one rounds for the ear.
- Tab title: "Da vinci experience" → "Da Vinci experience" (`titleFromRouteName`).

### Not done (needs a decision)

- **Cached voice lines.** `public/davinci/lines/` holds 22 lines; none but the greeting is spoken any
  more, so every reply streams (about 1.5–2.5s to first audio). Re-baking the lines the app now says
  (campaign wizard, goodbye, offline) needs a run of `scripts/bake-lines.mjs` against the paid TTS key,
  after `listCannedSpeech()` is updated.
- The live draft preview's x-axis labels overlap in the 400px drawer for a by-category column chart.
- Follow-up chips under an advisor answer are the same four every time.
- On a 13-inch laptop the thread shows about 370px; a smaller mic while a conversation is open would give it more.
- A real-microphone pass on the fixed build (the test browser cannot grant the mic).

## Da Vinci voice page on a phone — 2026-11-30

Ross, 29–30 Nov: the voice page "doesn't seem to work on the phone", and "the X isn't really clear".
The page had only been checked on a laptop. Branch `fix/davinci-voice-phone`.

### Why a phone stayed silent

- **"Tap anywhere" listened for `pointerdown`.** A browser takes a touch as leave to play sound only when
  the finger lifts (`touchend`, `click`); `pointerdown` counts for a mouse alone. The first tap began a
  greeting that could not sound and took the "Sound is off" line away, so there was no second chance.
- **Sound was switched on after a wait**, never inside the tap. An iPhone wants it inside the tap.
- **A ready-made clip that never sounded was reported as played**, so the browser's backup voice never
  took over, and the page opened the mic as if Da Vinci had spoken.
- Only a `suspended` sound context was resumed. An iPhone also parks it as `interrupted` after a call or Siri.
- Android opened a second microphone stream (for the orb's level) beside speech recognition; Android
  gives the microphone to one listener at a time.

### Fixed

- `useDaVinciVoice.unlockAudio()`: switches sound on from inside a tap or key press (resume, one silent
  sample, the backup voice's first word). The voice page calls it on every `touchend`, `click` and
  `keydown`, so the mic, Send and the starters are heard too, and sound comes back after a phone call.
- "Tap anywhere" listens for `touchend` / `click` / `keydown`. A tap the browser does not count keeps
  the "Sound is off" line and waits for the next one.
- A held-back clip now reports `unavailable`, and the backup voice speaks that line.
- Any state but `running` is resumed.
- Phones (Apple WebKit and Android) listen with speech recognition only; the orb still moves with Da
  Vinci's own voice.
- iPhone ring switch: the page asks for `playback` sound while Da Vinci speaks and goes back to `auto`
  before the mic opens (`navigator.audioSession`), on an iPhone or iPad only. Safari on a Mac offers
  `audioSession` too and is left alone: voice already works there.
- `?debug=1` adds a "device" line: touch screen or not, and the sound mode.
- The "Sound is off" chip is `component.control.height` (40) tall.
- 375×553 (a small iPhone with the browser's bars showing): the last starter was cut off with no way to
  reach it. Below 560px the centre column now starts under the top bar and scrolls.
- A browser with no voice input says so under the mic ("Voice input is not available in this browser.
  Type below."); the reason used to sit in a tooltip a phone never shows.

### Exit button

- **Breaking (UI):** the × at the top right of the voice page is now a labelled pill, **Go to dashboard**
  (`layout-dashboard` icon, same style as New chat). Same action (`exitExperience()` → Dashboard); Esc
  is unchanged. The label stays on phones; New chat still drops to its icon there
  (`.dvx__ghost-btn--icon-on-phone`).

### Checked, and not checked

- Checked in the browser pane at 375×812, 375×667, 375×553 and laptop size: one click greets and then
  listens; a click with sound held back (stubbed) keeps the Start line and the next one greets; the
  top bar fits with all three buttons; Go to dashboard and Esc land on the Dashboard; no console errors.
  `type-check`, `test:davinci` (313) and `build` pass.
- **Android, real phone (Chrome 158, 360×642, 2026-11-30):** one tap plays the greeting, the microphone
  is granted, two phrases were heard and answered, and hands-free listening restarted on its own. A
  first try on the earlier preview said the microphone was not accessible; that did not come back and
  its cause was not found. `?debug=1` now lists the last eight microphone events with their timing.
- **Not checked: an iPhone.** This Mac has no iOS Simulator. The ring switch and the microphone on an
  iPhone are unproven until someone opens the page there with `?debug=1`.
- Left for after that check: iPhone speech recognition quirks (words that only ever arrive as interim,
  the mic re-opening without a tap after the greeting), and the app-bar Da Vinci pill being hidden
  below 900px.

## Demo readiness, batch A1: words — 2026-12-01

Ross is demoing the production app more and asked that it be "fully functional". A sweep of every
page a presenter can reach (`npm run demo:sweep`, new: `scripts/demo-sweep.mjs`) opened 237 pages on
the demo account. No page failed to load, was empty, or showed NaN / undefined / Invalid Date. What it
and a read of the sample data did find is being fixed in batches; this is the first.

- **Typos:** "Mother's Day GIft Guide", "Visual Reccomendation".
- **"prototype" on screen** (toasts, hints, notices) on the dashboard, Inventory, a sales channel's
  settings, Plans, Merchandising integrations and setup, the journey builder, New ticket, the top bar's
  Galaxy / Roadmap / System Status, Create sales channel, and Da Vinci's campaign setup. They now say
  what happened or "is not available yet". Maropay and the storefront checkout keep their notes: those
  are deliberate (`docs/maropay/decisions.md`).
- **Test names in the sample data**, most of them copied from the UAT account: landing pages
  ("yg LP test", "avtest", "bb"), product feeds and feed templates ("rstestfeed12", "him_test_19_08"),
  merchandising collections, recommendations and field rules ("Test One", "Warren test"), notifications
  ("hbt test", a UAT store address), two saved SQL queries, a form, the inventory location "Testing",
  the SMS preview's "Testing UAT 116000:", archived email names ending "test".
- **People:** "Lorem Anderson" is Laura Anderson; a customer whose address looked like a real person's
  Gmail is Rohan Bhatia at example.com (orders and tickets).
- **Renamed (data):** sales channel "Max Test Store" → "Max Outlet Store" (id `max-test-store` unchanged).
- A Vuetify deprecation warning printed on every page in development is gone (`theme.change()` in
  `useAppTheme.ts`), and two pages no longer pass a `back-label` that `MpPageHeader` never had.

Sweep before → after: pages with a warning 237 → 0, "lorem" 1 → 0, test-like names 18 pages → 1
(a store's own address, `max-test.uat.maropost.store`), links to pages that do not exist 0.
Still flagged, for later batches or a decision: seven "Coming soon" pages, a small grey ".00" on four
pages, figures that change on refresh on seven pages, a chip cut off on Retail transactions at 1280 wide.

## Demo readiness, batch A2: links and checklists — 2026-12-01

- Lead Ads "Go to Apps" pushed `/accounts/:id/integrations`, a page that does not exist, and landed on
  the dashboard. It opens the App Store (`/app_store`).
- Three sidebar links went through old redirect paths: Price Lists, Reservations and Landing Page
  Templates now point at the pages themselves.
- **Marketing setup card** read "Send a test campaign" and "Set up a welcome journey" as not done on an
  account with 22 sent campaigns and an active welcome journey. Each step is now read from the account
  (sending domain from the setup guide, as Da Vinci reads it; a contact list; a sent campaign; an
  active welcome journey), and the card is not shown once all four are done.
- **Retail setup checklist** read "Run a test transaction" as not done beside the store's sales. A
  paired register, an assigned receipt template and a sale are read from the account: 4 of 5 on the
  demo account ("Pair a payment terminal" still open).

## Demo readiness, batch A3: figures that changed on every refresh — 2026-12-01

Sample values drawn with `Math.random()` are now worked out from the record, so a page reads the same
after a refresh and two pages agree:

- **Products:** stock and variant counts (`useCommerce.ts`). Inventory's cards (9,248 units, 35 in
  stock, 2 low, 3 out), the products list, the kit and draft-order pickers and Da Vinci's low-stock
  answer are now fixed.
- **Contacts:** phone, score, revenue, orders, last-active and created dates, seeded per contact with
  the store's own `seededRandom` (`useContacts.ts`). The All Contacts table, a contact's page and the
  dashboard's Contact Growth chart no longer redraw differently.
- **Draft orders:** line prices.
- **Log Inspector:** levels follow the entry number (mostly INFO; a third of the log used to read
  ERROR), and times count back from the current minute.

Left random on purpose: a tracking number or gift-card code made when someone clicks, and Live View.
Sweep: pages whose figures differ after a refresh 7 → 0.

## Demo readiness, batch A4: one formula per campaign figure — 2026-12-01

A campaign's rates were worked out in five places, three ways. Black Friday 2025 (VIP) read 91% open on
the campaigns list and 93.2% on its own report; "click rate" was clicks ÷ opens on the list and the
dashboards, ÷ delivered on the report and ÷ sent to Da Vinci; "delivered" was 97% of sent on the
dashboards and 98.6% on the report.

- New `src/marketing/campaignRates.ts` (pure, tested in `tests/marketing/`, `npm run test:marketing`):
  `delivered`, `openRate` and `clickRate` (both of delivered), `clickToOpenRate`, `averageRate`,
  `formatRate`. The report page's definitions were the right ones and are the ones kept.
- Used by the campaigns list, a campaign's report, the Marketing landing page, eight dashboard widgets
  (`useWidgetData.ts`) and Da Vinci's context (`useDaVinciContext.ts`).
- **Changed on screen:** list rows read to one decimal and match the report (93.2%); the list's "Click
  Rate" column is clicks ÷ delivered (it was click-to-open, so it drops, 46% → 43.5% for that
  campaign); the average open rate is 51.6% on Email Campaigns and on the dashboard (it was 51% and
  50.9%); the dashboard's "Campaign sends" counts a campaign that is still sending, as Email Campaigns
  does (681,768 on both; it was 679,711).
- Formatting: the dashboard's Recent orders read "$1180.00" (now "$1,180.00"); a contact's Lifetime
  Value could read "$1,234.5" (now always two decimals).

## Demo readiness, batch A5: sample dates counted from today — 2026-12-01

Sample records written with fixed dates made the account look abandoned by December. They are now
dated from today, as commerce orders already were (`src/utils/sampleDates.ts`, pure, tested in
`tests/sample/`, `npm run test:sample`).

- **Campaigns** (`useCampaigns.ts`): three were "Scheduled" for the March before, two "Sending" since
  then, and the newest send was in July (which Da Vinci repeated as the last campaign). A sent
  campaign keeps its month and day and is the latest one that has passed, so the list now ends on
  Cyber Monday and Black Friday; a scheduled one is the next to come; one that is sending is sending
  today. **Renamed (data):** a year in a campaign's name follows its date ("Black Friday 2025 — Early
  Access VIP" reads "Black Friday 2026 …" once this year's has passed).
- **Tickets** (`useTickets.ts`): the newest inbox ticket was three months old, so Service showed no new
  tickets. Inbox and spam each move by whole days so their newest ticket is from the last day.
- **Notifications** (`useNotifications.ts`): all were from one week in August; the newest is from the
  last day, and the dates quoted inside export titles move with them.
- **Retail registers and staff** (`useRetail.ts`): an "online" register read "192d ago"; the newest
  sighting is two minutes old.
- **Transactional and Test Campaign Reports** (`useAnalytics.ts`): both opened empty on their default
  "Last 30 days"; their rows now end today (11 and 7 rows shown).

Not moved, for a later pass: segments' "last calculated", custom and recurring report dates, billing
invoice history, merchandising "updated" stamps, landing page publish windows, Monthly Totals.

## Demo readiness, batch B1: three small decisions — 2026-12-01

Agreed with Deepak after the sweep.

- **A small grey ".00" is not drawn.** On Sales Orders (row totals, line prices, line totals) and Order
  Detail (the headline amount, the totals, line prices) the cents are left off when they are zero, so
  a web order reads "$1,180" and an in-store one keeps "$124.30". Ross had read the small grey ".00"
  as a font fault. `.mp-money__cents` itself is unchanged, and Maropay keeps its cents (payments).
- **"Coming soon" pages are out of the menus:** Settings › Tracking & Analytics, Privacy & Consent,
  Security and Store Profile; Retail › Hardware and Settings; Merchandising › Search › Preview. Their
  addresses still open. Two links that led to one now go to a real page: Retail's "Pair a payment
  terminal" opens Payments, and Get Started's "Configure shipping" opens Sales Channels.
- **Buttons that did nothing say so.** App Store Connect / Manage App, Billing's Change Card / Edit /
  Delete account, the contact import's Example file, and Filters / Re-send on a contact now show
  "… is not available yet." The "coming soon" toasts and labels in Merchandising, Billing, SMS
  campaigns and a contact's engagement tab use the same words.
- **Demo controls are behind `?demo=1`.** The PLG, Catalog Co-Pilot and Maropay "demo state" panels in
  the user menu read "Demo controls — not part of the product" to anyone watching a shared screen.
  They show once the address has carried `?demo=1` (remembered for the tab, `sessionStorage`
  `mp.demo-controls`) and go with `?demo=0`. The `?plg=`, `?catalog=` address switches are unchanged.

## One business behind every number, stage 0: profile and generators — 2026-12-01

The demo account's pages each stated a different size of business, and the scooter shop sold Nike and
Dyson. Agreed with Deepak: Scooter Village is a scooter and e-bike shop taking about $480k a month,
and every total is counted from generated rows (plan: seven stages, one pull request each).

Stage 0 adds the source, used by no store yet, so nothing on screen changes:

- `src/business/profile.ts` (the business stated once), `catalogue.ts` (40 products under made-up
  brand names, in product-id order), `orders.ts` (60 days of web orders), `contacts.ts` (54,000
  contacts, exactly 45,231 subscribed), `series.ts` (daily and monthly totals), `random.ts`.
  Pure, tested in `tests/business/` (`npm run test:business`, 16 tests).
- The 60 web orders that tickets, the fulfilment queue and Maropay point at keep their id, number,
  day and total, and become each day's first order.
- Generated: 2,038 web orders and $410,376 in the last 30 days ($201 an order), 1,956 and $377,075 in
  the 30 before.
- **Speed check (the gate for the later stages):** with 54,000 contacts and 4,016 orders loaded into
  the running app's stores, the dashboard opens in about 2.7 s against about 3.0 s today, Sales Orders
  in 0.44 s, and a contact search takes 0.10 s. No slowdown; the later stages go ahead.

## One business behind every number, stage 1: the catalogue on screen — 2026-12-02

Scooter Village now sells scooters. The 40 products, their categories, brands and prices come from
`src/business/catalogue.ts`, and every other place a product was named follows it.

- **Products** (`useCommerce.ts`): names, categories, brands and prices from the catalogue. Product
  ids (1000–1039) and SKUs are unchanged. The tune-up and the repair are services, the gift card is
  digital, the rest physical (types used to cycle by row).
- **Order lines:** the 60 web orders keep their id, number, day, status, customer and total. Their
  lines are now catalogue products at catalogue prices, and what is left of the total is the delivery
  charge ($5 to $17), so every order adds up. The code that rescaled prices for the orders a ticket
  opens is gone. Draft orders are gear at catalogue prices.
- **Top sellers** (`dashboards/productMix.ts`): counted from the lines of the last 30 days of
  generated orders (`productRevenue` in `src/business/series.ts`), not five typed-in names. The
  dashboard widget and Da Vinci still read the one list.
- **Merchandising** (the store's own channel): its 40 products are the catalogue; pins, rules, search
  pins, synonyms, redirects, promo cards, the search report and collection names are a scooter
  shop's. The "Free shipping" banner says $150, the figure the orders use. The second, fashion
  channel is unchanged.
- **Products › Collections and Product Recommendations:** collections are the shop's categories and
  ranges with real counts; the recommendation catalogue, its feeds' brands and categories are the
  shop's products. Five catalogue rows carry the picture Merchandising shows for the same product.
- **Catalog Co-Pilot:** new product kinds (electric scooter, e-bike, helmet, ride light, lock) and
  category cues for the shop's six categories; a kind filed under a category the catalogue does not
  have is read off its name instead. All 40 products are suggested their own category. The four
  starting points and the example in its "tell me more" reply are scooter-shop products.
- **Elsewhere:** three campaign names and one blog campaign, two website report paths and a
  back-in-stock alert name, four image file names, contacts' abandoned carts (catalogue gear at its
  price), Maropay's bank-payment scenario ($249 spare battery, was a $184 fleece), list brands (the
  shop's own, was Acer and H&M), Live View's top products, the product wizard's and gift cards' brand
  and category options, gift card brands, the import wizard's samples, ticket 1512 (a helmet, was a
  jacket, to match its order), the lab pages' sample names, and the run-sheet's product prompt
  ("…for the Boltline Commuter Max").
- Tests: `test:business` 18 (anchor lines at catalogue prices; best sellers counted from lines),
  `test:davinci` (every product is found by the name people say), `test:maropay` updated.

**Not changed, for a decision:** the web store's sales channel is still named "Atlas Outfitters" and
its theme editor, menus and the register sell clothing (Retail was agreed to stay as it is; the web
store's name was not discussed). Product pictures are still stand-in photos. In the side drawer,
"write a description for <an existing product>" still opens a new-product draft and asks for more
(the voice page answers it properly); it did the same before this change.

## One business behind every number, stage 2: the orders — 2026-12-04

The store now holds the web orders of the last 60 days, about eighty a day, built from
`src/business/orders.ts`: 4,016 orders with the 22 in-store ones (it held 82). Everything that reads
orders adds up to the same business.

- **Dashboard (last 30 days):** $412,176 from 2,051 orders, $201 an order, against $378,321 in the
  30 days before. It read $24,530 from 43 orders. The comparison is the real previous period.
- **Each order** is placed by one of the shop's contacts (name, email, city and phone from
  `src/business/contacts.ts`), has lines that add up, and a state that fits its age: today's are being
  packed, nearly all older ones are completed and shipped, about 2.5% cancelled, 3% refunded.
- **The 60 original orders** are each day's first order and keep their id, day, total, state and
  customer, so tickets, the fulfilment queue and Maropay still open the same orders.
- **Order numbers count up in the order orders were placed** (#10000 is the oldest, today's are about
  #13,900 to #13,990). They used to follow the ids, so today's order had the lowest number.
  **Maropay's saved data moved to `mp.maropay.v2`** because a saved payment carries its order's number;
  what a browser saved before is not read again.
- **In-store order ids start at 100,000** (were 2000+, inside the web orders' range). A draft turned
  into an order takes the next web id and number; a sale at the register takes the next in-store id.
- **Today counts as a full day at any hour.** The generator can say what time each order was placed,
  but a chart that falls to nothing at its last point and totals that tick up between two pages read
  as faults in a demo. `placedBy` was removed.
- **Top sellers** (`dashboards/productMix.ts`, now `productSales(orders)`): counted from the lines of
  the orders in the period on screen, for the dashboard widget and Da Vinci alike.
- **Report date windows** (`isWithinPreset` / `isWithinRange` in `useAnalytics.ts`): whole calendar
  days in local time, today included, the same 30 days the dashboards count. They compared instants
  with a date-only string read as UTC, so Sales by Order showed 2,019 orders beside the dashboard's
  2,051 (and left today out until mid-morning east of UTC). Both read 2,051 now.
- **Wording and counts:** Sales Orders says "4,016 orders in the last 60 days · $790,497" (was
  "lifetime revenue"); tab counts and "records" totals print thousands separators
  (`MpFilterTabs`, `MpDataTableToolbar`).
- **KPI card footer** (`DashboardKpiWidget`): one line high; on a narrow card (Da Vinci drawer open)
  "Peak" wraps out of sight instead of running into a six-figure "Prev. 30d".
- Tests: `test:business` 19 (numbers in time order, states fit the order's age, top sellers add up).

**Still to come:** Sales Summary ($1.25M, 22,871 orders) and Merchandising are stage 4; the contact
list (62) is stage 3; "Revenue by channel", "Customers over time" and the live feed are stage 5.

## One business behind every number, stage 3: the contacts — 2026-12-04

The contact list is the shop's real audience: 54,012 contacts, 45,243 of them subscribed (it held 62
beside lists that claimed 45,231, 125,000, 128,430 or 450,000). Every page that states a contact
total counts the same rows.

- **Contacts** (`useContacts.ts`) come from `src/business/contacts.ts`: 54,000 generated people plus
  the 12 in-store loyalty members (their ids now follow the generated ones; they were 1000–1011).
  Exactly 1,243 have bounced, the size of the "Bounced Emails" segment; about 2,300 joined in the last
  30 days, close to "New Signups - 30 Days".
- **The people the app has always had are the first contacts**, where they were (contact 1 is still
  James Anderson), under the address their orders and tickets carry (`first.last@email.com`). The 30
  shoppers of the original orders are one list (`FIRST_SHOPPERS`) read by the orders and the
  contacts. Rohan Bhatia, Laura Anderson and Abhinav Marla, who had tickets and orders but were on no
  list, are contacts 51 to 53.
- **A contact's orders include their web orders of the last 60 days:** someone who ordered last week
  has that order and its revenue, was active that day, and was a contact before it.
- **Master Subscriber List** is the subscribed contacts, counted, in both list stores (45,243; one
  said 45,231 and the other 125,000). Its bounced and unsubscribed figures are counted too.
- **Counted instead of typed:** Billing's contact usage (was 128,430), the segment builder's audience
  (was 24,816; now the subscribed contacts), the dashboard's "Active subscribers" card (was 450,000).
  The contact cards compare with the audience as it stood when the period began, not a fixed 94%.
- **Contact search finds people.** The Contact column had no value to search or sort on, so a search
  by name or email found nobody; it reads name and email now.
- A contact's "brands" are the shop's own (`Scooter Village`, `Village Workshop`…).
- Tests: `test:business` 22.

**Left as it is:** the eRFM report's totals (46,120 on its base date, 48,250 on its comparison date
three months ago) fit an audience of 54,000 today, so its balanced matrices were not touched; its
dates are still fixed. Segment sizes stay typed-in. A contact's own page still generates its order
list and lifetime value separately from the list's figures.

## One business behind every number, stage 4: reports, Merchandising and channel pages — 2026-12-04

The reports that still stated their own size of business are added up from the same orders,
contacts and campaigns as everything else.

- **Sales Summary** reads $412,176 from 2,051 orders for the last 30 days, the dashboard's figures
  (it said $1,250,400 and 22,871). Each order has a source (`src/business/attribution.ts`): a sale at
  a register is "In store"; a web order is credited to email at a steady share that rises for two
  weeks after a campaign, up to a ceiling, and otherwise to Direct, Organic search, Paid search,
  Social or Referral. Channel rows, shares and the change on the previous period are counted from
  those orders. The date range now filters; the change is shown for the last 7 and 30 days, which the
  60 days of orders can compare, and a longer range says the orders go back 60 days.
- **Monthly Totals** is the twelve months before this one (it was seven typed-in rows, January to
  July, with a few thousand dollars each). A month the orders cover whole is added up from them; an
  earlier one is the business's usual month for the season (`monthlyTotals`). Subscribers are the
  subscribed contacts who had joined by the month's end; sends are the campaigns sent in it. The
  date-range control, which changed the title and nothing else, is gone.
- **Three campaigns fill August to October** (End of Summer Clearance, Labor Day Ride Sale, Fall
  Commuter Check); those months had no send at all.
- **Merchandising** (the store's own channel): revenue, average order and products sold are the last
  30 days of the store's own orders ($225,826, $201.45, 2,112); it said $486,200. Merchandising
  Cloud's share of it is unchanged, visits are the business's 92,000, and collection and
  recommendation revenue rows are scaled to the store's revenue. The fashion channel is unchanged.
- **A web store's channel page** shows that same report (every web store, a draft one included, read
  "$842K from 1,284 orders"); a store with no sales shows dashes.
- **Da Vinci AI page:** "Dynamic Recommendations Revenue" is what Merchandising's recommendation
  engines took.
- The "Attributed revenue" dashboard card is Sales Summary's figure. The free-shipping promotion says
  $150, like the banner and the orders.
- Tests: `test:business` 24 (email's share and ceiling; an order's source is stable and the shares
  come out as stated).

**Known until stage 6:** November in Monthly Totals ($409,046) is web orders plus the few in-store
ones on record, so it reads below October's usual month; in-store sales arrive in stage 6.
`accountMetrics` and the typed `salesChannels` rows were removed from `useAnalytics`.

## One business behind every number, stage 5: the dashboard widgets that were invented — 2026-12-05

The dashboard cards that drew a formula or a typed-in list now read the account's orders, contacts,
campaigns and visits, and compare with the real period before.

- **Visits** (`src/business/traffic.ts`): the storefront's 92,000 visits in 30 days, spread over the
  days like sales, and split by device, country and source in stated proportions that drift a little.
  "Sessions by device" reads 92k with each device's real change (it was 1,340 a day, 40k, with
  typed-in changes); "Sessions by country" is six real weeks (was four sine waves); "Traffic mix" is
  the visits by source. Merchandising and the store's channel page read the same visits.
- **Conversion** is the storefront's orders over its visits, 1.2%, on the card, in the metric
  explorer (day by day) and on the store's channel page (1.22%). It was a fixed 2.6%.
- **Revenue by channel** is revenue by where the order came from, a point a week, counted from orders
  (was six sine waves). **Revenue attribution** is the same tally as Sales Summary (was six fixed
  ratios). "Fastest growing" channel is worked out from the period before, for channels with real
  volume (it said "Marketplace" whatever happened).
- **New vs returning** and **Customers over time** use one rule (`returningOrderIds`): an order is a
  returning customer's when its buyer had bought before it. 53% of the last 30 days' orders.
  "Customers over time" was each day's revenue divided by $24.
- **Campaign funnel:** the period's campaigns from send to order: sends, opens and clicks are the
  campaigns' own, sessions the visits email brought, orders the ones credited to email ($110,163,
  Sales Summary's Email row). It ended in 10 orders and $4,450.
- **Live activity** (and the overview's Activity tab): the two newest orders, the last campaign sent,
  the largest live segment and the busiest journey. It was five invented events.
- **Needs attention:** orders on hold, products below 20 in stock, open return requests and the next
  scheduled campaign, counted. It listed products the shop does not sell and an unverified sending
  domain on an account whose domain is verified; its "View products" link pointed at a route that
  does not exist.
- **Da Vinci insights:** the best seller's share of product revenue, email's share of revenue, and
  the share of orders from returning customers, each from the last 30 days.
- **Merchandising cards** read the store's own 30 days and their real change ($225,825; they drew a
  curve around $14,000 a day with typed-in +18.4% and +23.7%).
- **Real comparisons:** average open and click rate and total sends compare with where they stood
  when the period began; "Orders" in analytics is Sales Summary's. The revenue goal is the
  business's monthly figure by the day ($480,000 for 30 days), not $1,000 a day.
- Tests: `test:business` 26 (visits add up, splits add up and drift as stated).

**Left:** the deliverability breakdown's complaint and unsubscribe rates are still fixture numbers
(no send telemetry). Retail's cards are stage 6. Widget titles are saved with a dashboard, so
"Revenue by channel" still says "Daily" under a weekly line.
- **Demo sweep** (`scripts/demo-sweep.mjs`): it waits until a page's text has stopped changing before
  reading it, names the lines that differ after a refresh, and no longer counts "Updated 37m ago"
  stamps as figures. The dashboard had been flagged in each of the last three sweeps; the cause was
  those stamps ticking over a minute between the two loads, not a figure changing.

## One business behind every number, stage 6: Retail — 2026-12-05

The five stores ring up real sales, and every Retail figure counts them. This is the last stage: the
whole account now describes one business taking about $480,000 a month.

- **In-store sales** (`src/business/storeSales.ts`): about nineteen sales a day between the five
  stores over the last 60 days, from the register's clothing range at the price list's prices and
  costs, with tax, an occasional markdown, and a few refunds, voids and parked sales. 683 completed
  sales and $73,818 in the last 30 days. The app held 22 sales spread over two months. The 22 are
  still there; receipt numbers count up in the order sales were rung up.
- **"Today" is today.** Retail's home, the channel page and the dashboard cards read today's
  completed sales against yesterday's ($2,664, 27 sales, a $99 basket). They added up every sale on
  record and called it today, with yesterday as 92% of it and typed-in changes. A store's "today"
  on its own page is what its registers rang up today (the eight locations carried typed-in figures
  that came to $35,000 a day), and follows a sale made at the register.
- **Retail dashboard cards** (revenue, sales, customers, gross profit, discounts, average sale, items
  per sale): counted from the stores' sales in the period, for the store in view. They took every
  order, web ones included, times 0.42 or 1.6, under "Newmarket, AKL" whichever store was in view;
  the discount share and items per sale were typed in. Gross profit is price less the price list's
  cost. Sales by location, top SKUs and top staff follow the period on screen.
- **The whole account, last 30 days:** $484,195 from 2,752 orders, $176 an order; in store is 15.2%
  of it on Sales Summary; November in Monthly Totals is $479,953; the revenue goal reads 100%.
- The staff panel's "Transactions today" counts today's. A loyalty note no longer cites a receipt
  number.
- `CLAUDE.md` describes `src/business/` and `npm run test:business`.
- Tests: `test:business` 29 (in-store revenue and each store's share, sales every day, a sale's sums).

**As agreed, not changed:** the stores sell clothing and are in Sydney, Melbourne, Auckland,
Vancouver and New York, while the web shop sells scooters.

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

## Commerce fast track merged with master — 2026-12-08

`feature/fast-track-to-master`: the fast track (the entries from "Vitaheal in US dollars, merged into
the demo stores" to "Whole-branch review fixes" above) merged with master (the Da Vinci, demo
readiness and "one business" entries above, the feedback round, Daybloom and fulfilment).

- **Vitaheal:** master's look stays (the Lumos look on the sections drawing, sixteen products, mega
  menu, promises strip, Purchase options block, plans with delivery options). The fast track's
  label rows, stars, three reviews, claim badges (to the Quality and testing page), FAQ page and FDA
  line are drawn on it. Product page rows: Description, the facts ("Supplement facts", or "Product
  facts" without a panel), Other ingredients, How to use, How subscriptions work (only on products
  sold on a plan), Warnings, FAQ, Shipping and returns; reviews under the product.
- **Renamed ids (breaking):** Unwind Starter Kit 2009 → 2017, Unwind Refill 2010 → 2018, Clear Focus
  Refill 2011 → 2019 (master's sixteen hold 2001-2016). Vitaheal's seeded subscription orders 3001-
  / #13001- → 700001- / #40001-. Drafts marked as paid take the next web order id and number, as on
  master; the branch's 800001- / #30001- range for them is gone.
- **Hallonvik moved to slot 8 (breaking):** products 7001-7018 → 8001-8018, collections 7901-7911 →
  8901-8911, store #17 → #18 (`2000290-18.uat.maropost.store`), customer list 907 → 908, announcement
  content 9006 → 9007, trade applications `ta-7001`… → `ta-8001`…. Daybloom keeps slot 7, #17, 907 and
  9006. The library has seven themes; Vitaheal and Daybloom are under Health and wellness.
- **Seed:** Vitaheal's `seedVersion` 3 → 4; a browser at seeds 1-3 is seeded again.
- **Copy:** shipping is free on every order (master's "free shipping over $50" is gone; the hero's
  figure reads "Free / Shipping on every order"). Nothing promises cancelling at any time on the
  3-month supply, or an email.
- **Chatbot profiles:** wellness, apparel, auto-parts, home, supplements (Daybloom), confectionery
  (Hallonvik).
- **Film (breaking):** `scripts/demo-video/record.mjs` deleted. `npm run demo:video` builds, then
  records the film `vitaheal-demo` with `record-film.mjs` (`films/vitaheal-demo.mjs`). Master's later
  scenes (a plan with delivery options, fulfilment, the theme library with Aurora) are not in it.
  The films were not recorded again, so they show the fast-track look (classic drawing).
- **Scroll:** store pages open at their top (`src/router/scroll.ts`, master's file).
- **Links:** docs point at https://future.maropost.com (master's production deploy) instead of
  ai-first-maropost.vercel.app and branch previews.
- **Docs:** `CLAUDE.md`, `demo-stores.md`, `demo-stores-qa.md` (new section M.1-M.9),
  `bkm-build-tracker.md`, `vitaheal-demo-script.md` (fourteen steps), `hallonvik-demo-script.md`.

## The shared link opens on Da Vinci and greets the visitor by name — 2026-12-08

Ross sends `future.maropost.com` to customers and prospects. It opened the dashboard, greeted everyone
as "Hi Ross", and gave a first-time visitor no hint that an application sits behind the Da Vinci page.

- **Default route (breaking):** `/` redirects to `/accounts/2000290/da-vinci/experience`, not the
  dashboard. The catch-all and every deep link are unchanged.
- **The visitor:** `useUserProfile` is the one module for who is signed in. New: `displayName`
  ("Guest" without a name), `initials`, `isGuest`, `namePromptNeeded`, `clearName()`,
  `skipNamePrompt()`. **`name` is removed (breaking)**; `setName()` now checks the name and returns
  whether it took it. `firstName` is "there" for a guest. The default name "Ross Andrew Paquette" and
  the hotlinked photo are gone. Rules and storage (`mp_demo_visitor_name`) are in
  `src/visitor/visitorName.ts`; `npm run test:visitor`.
- **`?name=`:** read on the first navigation of any page, kept if it is a name, and dropped from the
  address (router `beforeEach`).
- **New components:** `DvVisitorWelcome` (the name card on the Da Vinci page) and `DvDashboardTip`
  (the "New here?" coachmark under Go to dashboard). New tokens `component.coachmark.*`.
- **Greeting:** the words are in `src/davinci/greeting.ts`. `public/davinci/greeting.wav` ("Hi Ross")
  is deleted; `public/davinci/greeting-guest.wav` replaces it. `speak()` takes `fallbackText`: when the
  voice service does not answer, the recorded clip plays instead of the browser's voice.
  **Open:** the voice key is dead (401), so "Hi there" could not be recorded. The clip is the old
  recording with "Hi Ross" cut off ("welcome to Maropost. I'm Da Vinci, how can I help you?"). Record
  it again once a key works: `set -a; . ./.env.local; set +a; node --experimental-strip-types scripts/bake-greeting.mjs`.
- **Ross replaced by the visitor:** user menu, Settings › General, the owner row in Users and their
  audit entries (`useRbac` follows the profile), API key owners, the trade timeline's actor.
  `AccountDefaultsPage` client name is "Scooter Village". No email is made up for the visitor.
- **Deleted:** `src/views/Settings/Profile.vue` (no route or import reached it).
- **Left as they are:** every "Deepak Vaidya" (Service, Folders, the deck), the surname "Ross" in
  generated contacts, `public/davinci-voice-options.html` (its recorded samples say "Good morning, Ross").

## Profit report: from revenue to net income, by sales channel and store — 2026-12-08

Ross: "I don't see a dashboard that shows the customers how their channels are performing revenue
wise." Deepak sent a reference: a "From revenue to net income" page where every line says whether it
comes from data, is estimated, was typed in, or is still needed. Sales Summary's "Revenue by Channel"
is by marketing source (Email, Direct, Paid search), not by sales channel, and nothing showed profit.

- **New page:** Analytics › Profit (`/accounts/:accountId/analytics/profit`, route `ProfitReport`).
  The whole business, or split by sales channel or by location, for the last 30 days or the 30 before
  (the two windows the 60 days of orders hold in full).
- **Rules:** `src/profit/` (pure). Net revenue is Sales Summary's sales less cancelled, refunded and
  unpaid orders and the sales tax the stores pass on, so the two pages tie to the dollar. Cost of
  goods uses cost prices and estimates the rest at the period's average cost share. Payment fees are
  the gateway's rates (Maropay's card and PayPal rates); a marketplace keeps its selling fee instead
  (Amazon 15%, eBay 13%, Instagram Shop 5%). Ad spend is shared out by what each paid source brought.
  Operating costs and tax belong to the whole business: one channel or store stops at contribution
  profit.
- **New business figures (invented for the demo):** a cost price on 33 of the 40 catalogue products
  (about 70% of price on a vehicle, about half on gear), ad spend of $28,600 in 30 days, shipping and
  packaging at $9.20 an order until the merchant sets their own. With them the last 30 days read
  $450k net revenue, 25% contribution margin; the web store keeps 22%, Amazon 9%, the stores 65%.
- **New components (Product/Analytics):** `ProfitStatement`, `ProfitByScopeTable`,
  `ProfitOperatingCosts`, `ProfitLineDrawer`. Provenance uses the semantic pairs: data `--pos`,
  estimated `--warn` hatched, entered `--accent-default`, needed a dashed slot. No new tokens.
- **Kept per account:** `mp.profit.v1:<accountId>` (operating costs, tax rate, shipping cost, accounting
  connection). "Connect accounting" (Xero, QuickBooks, MYOB) is simulated: it fills sample figures.
- **API:** `daysAgoOf` is exported from `useAnalytics`. `CatalogueProduct.cost` is new and optional.
- **Not done:** Sales Summary's "Revenue by Channel" still means marketing source; calendar months;
  per-location overheads; a dashboard widget; a real accounting connection.

## The first screen needs a name, and Da Vinci says it — 2026-12-09

Ross, on the live link: "It doesn't say HI (name), just skips over it" and "they shouldn't be able to
skip over it". Two causes: the voice key is dead and the stand-in recording has no name in it, and the
first screen (PR #67) let a visitor start with the name field empty.

- **The name is required** for both ways in on `DvVisitorWelcome`. Label "What should we call you? *";
  the cards stay clickable and an empty or invalid field gets the reason under it and the cursor
  ("Tell us what to call you first."). **Breaking:** `talk` and `openApp` carry `[name: string]`, never
  null.
- **No way round it:** the "Go to dashboard" pill is not shown while the first screen is open; the
  screen's own Open Maropost is the way there. Esc already did nothing.
- **The voice always says the name.** The greeting no longer passes a recorded stand-in: when the voice
  service does not answer, `speak()` falls through to the browser's voice, which reads the whole
  greeting. Decided by Deepak on 2026-12-09, reversing the 2026-12-08 choice of a recorded clip.
  **Removed (breaking):** `SpeakOptions.fallbackText`.
- **Removed (breaking), orphaned by the above:** `useUserProfile().skipNamePrompt`, `.namePromptNeeded`;
  `readSkipped`, `writeSkipped`, `VISITOR_SKIPPED_KEY` in `src/visitor/visitorName.ts`.
- **Unchanged:** a visitor who opens an app page by its own address is a Guest until they add a name
  from the user menu. `public/davinci/greeting-guest.wav` is still the greeting for a visitor without a
  name on the guided setup paths, and is still the trimmed stopgap.
- **Open:** a fresh voice key. With it, Da Vinci's own voice says the name, and the clip can be
  recorded properly (`scripts/bake-greeting.mjs`).

## A guided B2B tour, and trade accounts on the parts store — 2026-12-09

Asked for as a link that can go to a customer interested in the wholesale side.

- **New: a guided tour.** `?tour=b2b` on the link (with `&name=` for a personal one) offers the B2B
  tour: Da Vinci's greeting names it, and one button under the greeting starts it in place of the four
  starter prompts. A card then leads through seven steps on Torqline Auto Parts (demo), crossing between
  the storefront and the admin: the store, the trade application, the approval, trade prices, Quick
  order, checkout with a PO number and bank transfer, and the order in Commerce. Rules in
  `src/tour/tour.ts` (`npm run test:tour`), the app's side in `src/stores/useDemoTour.ts`, kept for the
  tab under `mp_demo_tour`.
- **New components (Product/Tour):** `DemoTourCard` (presentational: `mode` offer | step | closing,
  shrinks to a pill) and `DemoTourHost` (docks it at the bottom start of the page's own area, at the end
  on a store's checkout; mounted once in `App.vue`). Not modal; a step change is announced politely.
  Sized on `component.coachmark.*`; no new tokens.
- **What the tour does for the visitor, and says on the card:** it signs them in on the store as an
  approved trade buyer (the seeded one, unless they approved their own application), and puts a sample
  order in an empty cart before the checkout. An application the visitor sent is the one the admin step
  opens.
- **Torqline takes trade accounts.** Settings (everyone sees prices, $300 minimum, bank transfer), a
  Wholesale price list at 25% off, five seeded applications (`ta-4001` to `ta-4005`). The store's
  `seedVersion` is unchanged: trade settings, applications and price lists are seeded apart from the
  catalogue, so they reach a browser that saved the store without resetting what it changed.
- **Quick order finds a row.** A field above the table narrows it to a SKU ("part number" on a store
  whose parts list vehicles) or a name; `findQuickOrderRows` in `src/b2b/ordering.ts`. On every store
  with trade accounts. Quantities typed on a hidden row still count.
- **Tests changed:** three trade tests that said only Vitaheal and Hallonvik take trade accounts now
  count Torqline; a theme-swap test uses Lumos as the store without trade accounts.
- **Known limits:** the tour's store sells car and truck parts in US dollars. A reload in the middle of
  a step keeps the step but not the card's note. Da Vinci itself has no B2B answer of its own; those
  questions still go to the AI service.

## The first screen, redesigned — 2026-12-09

The link's first screen (`DvVisitorWelcome`) keeps what it asks and how it behaves, and changes how it
looks.

- **Headline:** centred, two tones ("Welcome to the future of" in the page's secondary ink, "Maropost"
  in ink), on the `display.md` size, line height and tracking, down to `display.sm` on a phone. A line
  under it says what the name is for.
- **Field:** the large size (`density="default"`, 48). Its hint says the greeting back once the field
  holds a name: "Da Vinci will say “Hi Sarah”." (`firstNameOf`).
- **Two ways in, no longer equals:** Talk to Da Vinci is `MpOptionCard emphasis="prominent"`, Open
  Maropost the default card. The "How would you like to start?" heading is now the group's
  `aria-label`. "Press Enter to talk to Da Vinci" sits under the cards, hidden on touch devices.
- **New prop:** `MpOptionCard` gains `emphasis?: 'default' | 'prominent'` (the system's one
  visual-weight word). Prominent paints the card in `--accent-default` with every word and icon in
  `--accent-on`, hovers to `--accent-hover`, and draws a selected ring inside the card in the
  foreground colour. At most one prominent card in a group.
- **Tokens:** none added. Two pairs added to `$contrastPairs`: `accent.cyan.hover` under
  `accent.cyan.onAccent`, light (7.08:1) and dark (9.50:1), for the hovered prominent card.
- **Unchanged:** the name is required for both ways in, the error strings, Enter and Esc, focus, the
  events, an empty field for a new visitor, a filled one from `?name=` or for a returning visitor.
- **Known:** at 375 by 667 the card is taller than the screen by about 50px; the page's centre column
  scrolls, nothing is clipped.
- **Fix, found while filming:** a tour link opened on the Da Vinci page while a conversation was already
  on it (from What's new, after a chat) showed no way to start the tour: the Start button was hidden with
  the starter prompts, and the tour card waits on that page. The button now shows whenever a tour is offered.
- **Fix, found while filming:** Da Vinci said "Revenue is down 0 percent this week" when the week was
  0.3% down, because the spoken line rounds to whole percent. A change that rounds to nothing is now said
  as "about level with last week". The written reply keeps its one decimal.

## Guided tours for Profit, Marketplaces and Subscriptions — 2026-12-09

- **Tours are data.** A step in `src/tour/tour.ts` now carries the route it opens (`to`: name, params,
  query) and, by name, a set-up (`TourSetup`) or a resolver (`TourResolver`) that
  `src/stores/useDemoTour.ts` implements. **Removed (breaking):** `TourPage` and `TourStep.page`.
  `Tour.channelId` is optional (a tour of the admin alone has no store); `Tour.shopper` names who
  `signInSubscriber` signs in. `allTours()` lists them. The B2B tour's steps, words and behaviour are
  unchanged.
- **Three new tours**, offered by `?tour=profit`, `?tour=marketplaces` and `?tour=subscriptions` like
  the B2B one. Profit (5 steps, admin only) fills sample operating costs and a tax rate only when the
  account has entered none, and says so. Marketplaces (5) and Subscriptions (6) say on the card when
  the listing or the renewal a step points at was already fixed in this browser.
- **Pages that take a view from the address:** Analytics › Profit reads `?by=channel|location`;
  Subscribers reads `?tab=failed`; a marketplace channel now follows `?tab=` while it is open (it read
  it once). Switching views on the page still leaves the address alone.
- **Rule for a step's route:** the account is always added; the tour's store is added on a Storefront
  step only. An admin step that needs a channel names it in its own `params`.

## Profit on the dashboard, an Overview on the Profit report, and shares of revenue — 2026-12-09

Ross asked for profit on the dashboard, after Nelson's "owner view" mock. Deepak's decisions: the
widgets lead the Overview as real widgets, comparisons are against the same days last month only (the
demo holds 60 days of orders), the demo starts with sample fixed costs in, the statement shows each
line as a share of revenue, and **the widgets use the dashboard's own cards and colours, not the
mock's** (a first pass with a dark panel, tinted alert cards and status chips was dropped for that).

- **The owner view** (`src/profit/ownerView.ts`, pure, `tests/profit/ownerView.test.ts`): the month so
  far against the same days last month. Five figures (net revenue, gross margin, contribution profit,
  orders, returning-customer revenue), break-even against the month's fixed costs with a projection
  from day 4, gross profit by category (rows add up to net revenue; register products are "In-store
  range", what is on no product line is "Delivery and adjustments"), a watch list, and one to three
  alerts picked by rule. Only the days both months hold are compared (a shorter month, or where the
  60-day history ends).
- **No new widget types.** The figures are nine `commerce_profit_*` metrics on existing types: `kpi`
  (five), `gauge` (break-even), `bar_list` (by category), `breakdown` (watch list) and `attention`
  (alerts). `timeBasis` gains `'month'`: these widgets keep to the calendar month whatever the
  dashboard's range, and their card says "This month so far". `DashboardKpiData.comparisonLabel` lets a
  KPI name what its change is measured against ("vs Nov 1–9"); `DashboardAttentionItem.query` lets an
  alert's button land on a tab.
- **Dashboard seeds.** Eight of them lead the commerce/retail Overview (orders and their average value
  are already in the row below); the existing sixteen move down 14 rows. **Storage key bumped**
  `mp.dashboard-hub.v31` → `v33`: saved layouts start again (`v32` was a first pass of this change,
  never released). `MAX_WIDGETS_PER_DASHBOARD` 24 → 32, so the Overview's 24 leave room for the
  merchant's and Da Vinci's.
- **Fix, found while building:** a saved layout holding a widget type or metric this build does not
  have stopped the whole dashboard with "Dashboard failed to load". Such a widget is now left out when
  the saved layout is read (`isKnownWidget` in `src/stores/useDashboards.ts`).
- **Analytics › Profit** has two tabs. Overview (default) draws the same widgets with the dashboard's
  own card (`DashboardWidgetCard`, no actions); Statement is the page as it was. `?tab=statement` opens
  it, and `?by=` implies it. The Profit tour's first three steps and the film script name the tab.
- **Shares of revenue.** `shareOf(statement, amount)` in `src/profit/statement.ts`. `ProfitStatement`
  has a "% of revenue" column on every row (a cost as its size, a total with its sign); the note beside
  the two totals went, since the column says it. `ProfitByScopeTable` shows each cost's share under it.
- **Breaking, in `src/profit/`:** `StatementOptions.windowsAgo` is now `adSpend` (the period's spend by
  source; `adSpendBetween(from, to)` in `src/business/profile.ts` gives it for any run of days, and the
  two 30-day windows keep their figures). `readInputs` returns `startingInputs()` (sample costs, 25%
  tax) when nothing readable is saved, and `writeInputs` always saves, so a clear is kept.
- **Not from the mock, because the demo has no data for it:** a last-year comparison, refund reasons,
  promo codes on orders, email revenue per send. "Dead stock" is stock with over 90 days of cover;
  the refund rate is the last 30 days against the 30 before (the generator gives the newest three
  days no refunds, so a young month would always look better).
- **Known:** the demo's stock is a formula, not tied to sales, so slow stock comes to about $1.3M at
  cost against $450k of monthly revenue. The watch list shows it as a count with the value in the
  note. On the 1st to 3rd of a month the figures are thin and break-even shows no projection.

## Da Vinci takes you to a page when you ask, and offers the tours — 2026-12-09

- **The menu is a module.** `NavItem`, `NavSubGroup`, `NavGroup` and `buildNavGroups` moved, unchanged,
  from `AppSidebar.vue` to `src/navigation/appMenu.ts`, so the sidebar and Da Vinci read one menu.
- **Places** (`src/davinci/places.ts`): every page of the side menu and of Settings, plus Failed
  renewals, Marketplaces and What's new, each with an id (its trail), what it is for, the words people
  use for it and, where it belongs to one, its guided tour. A page added to the menu must get a note
  there; `tests/davinci/places.test.ts` fails until it does.
- **Two new lanes** in `routePrompt`: `navigate` (the place ids) and `tour` (a tour id, or none for
  "show me around"). A tour ask goes first; then a plain ask for a page ("take me to", "where is",
  "open the"); a softer one ("where do I see", "show me the … page", a bare "open …") only where the
  answer would otherwise be the advisor or the "can't chart that" hint, so a chart that can be drawn
  and a figure that can be given still win. No existing routing row changed.
- **New cards:** `DvPlaceCard` (one or two places, **Open <page>**, **Take the tour** where the page
  has one, "Not in this plan" with no button where the account cannot open it) and `DvTourListCard`
  (the tours, **Start**). Card types `place` and `tours` in `DvCardDescriptor`; their props are plain
  data and come back from history as they were said.
- **One access rule** (`src/router/access.ts`): `metaAccess` is what the router's own gate now calls,
  and `routeAccess` answers the same question for a page before going there. Da Vinci's places use it,
  and so does the insight card's action button, which used to push a route the gate then turned away.
- **Opening a page from the full-screen Da Vinci page** docks Da Vinci beside the page and says where
  you are ("This is Profit. …"); the insight card's button now does the same. From the docked drawer
  the page changes and the drawer stays.
- **The advisor may name a place.** `/api/gemini` takes `places` (id and label, sent by the app) and
  returns `placeId`: one of the ids it was sent, or nothing. The server cleans the list and never
  passes on an id it was not given; the app looks the place up again, checks access, and shows the
  card only when the question asked where something is. `routeName` on the insight card is unchanged.
- **Starters:** "Show me around" is the first of five on the Da Vinci page.

## Menu order, B2B under Commerce, the live map and cost shares — 2026-12-09

Four points from Ross and Akhilesh after the profit work went live.

- **Menu order** (`src/navigation/appMenu.ts`): the product groups run Commerce, Retail, Marketing,
  Service, Merchandise, Maropay, Da Vinci AI (they ran Marketing, Commerce, Retail, Maropay,
  Merchandise, Service, Da Vinci AI). Dashboards, Analytics, CDP, Products and Apps did not move.
- **Moved: Wholesale Applications and Price Lists → Commerce › B2B.** A new sub-group. They were
  CDP › Wholesale Applications and Products › Price Lists. Routes, route names and view files are
  unchanged. Da Vinci's place ids follow the trail, so `cdp/wholesale-applications` is now
  `commerce/b2b/wholesale-applications` and `products/price-lists` is `commerce/b2b/price-lists`.
  The Price Lists pages' eyebrow says Commerce.
- **A count on a sub-group item.** `AppSidebar`'s flyouts drew an item's `badge` only in groups with
  no sub-groups; the sub-group items draw it too, so the pending applications count came along.
- **Sub-group names in the flyouts** (`.rail-flyout-subhead`). A sub-group's pages were only set
  apart by a rule, so "B2B" would have been nowhere on screen, and "Plans" and "Settings" never said
  they were about subscriptions. Each sub-group now has its name over its pages (11px, muted,
  sentence case; the card's own header stays uppercase), in the rail's flyout and the expanded
  menu's. This shows in Marketing's and Commerce's menus.
- **Live View's map has no tile server.** CARTO's keyless basemap began answering every tile with
  "API key required". The map is still Leaflet (pins, popups, zoom) over `L.geoJSON` of
  `src/assets/geo/world-110m.json`: Natural Earth 1:110m country outlines (public domain), made from
  the `world-atlas` package by `scripts/geo/world-outline.mjs`, 160 KB and loaded with the page only.
  Land and borders are `--surface-primary` and `--border-default` on the `--surface-secondary` bed, so
  the map follows the theme, which the tiles never did. Zoom is 0 to 5: the outlines are too coarse
  past that, and a narrow card needs less than zoom 1 to show every market. It opens on the
  inhabited world (50°S to 74°N), which is about as wide as the card, not on the pins' own bounds.
- **New widget `commerce_profit_cost_shares`, "Where each dollar goes".** `OwnerView` gains `costs`
  (the statement's lines between net revenue and contribution profit, each a positive amount and its
  share of net revenue) and `left` (contribution profit and its share); `costShareBarList` hands them
  to the existing `bar_list` widget, a bar as long as the cost's own share. No new component. It is
  first of the four cards on Profit › Overview, which now go two by two, and it is in the dashboard's
  default Overview beside "Where your profit comes from", with break-even and the watch list on the
  row below (`OWNER_VIEW_ROWS` 14 → 21). Four across was tried on the dashboard and cut labels short.
- **Dashboard storage key v33 → v34**: saved layouts start again once.

## Transitional: components only the current app needs — 2026-12-14

LiquidSky is putting the Marobase look on the current live app. That app has components future
Maropost deliberately does not, and LiquidSky's gap list (Confluence, "Mapping LiquidSky
Implementation Components to UX Design Team Storybook and Identifying Gaps", 18 rows; call with
Rahul Rawat, 14 Dec) asks for a design for each. Decided with Deepak the same day.

- **New top-level bucket `Transitional`** (sixth; after Patterns, before Product), with
  `Transitional/Overview`. The "five buckets, nothing else" rule in `CLAUDE.md` is now six.
- **The rule:** does a page of this sandbox use it today? Yes → its tier. No → Transitional. So a
  pattern the sandbox already hand-writes (the "+ New ▾" menu button, the "+N more" cell, the Filter
  button) is a tier extraction when LiquidSky asks for it as a component, not Transitional.
- **One folder, `src/components/transitional/`, and a guard.** `npm run transitional:check`
  (`scripts/check-transitional.mjs`, in the Vercel build after `canvas:check`) fails when a file
  outside the folder imports from it, when a story in it lacks the `Transitional/` title or the
  `transitional` tag, or when a story outside uses either.
- **`transitionalDocs(why)`** in `src/stories/storyTemplate.ts`: the banner at the top of each docs page.
- **`QaComponent.transitional?: { why, retireWhen }`** in `src/stories/qa/liquidskyMap.ts`. The
  LiquidSky page lists these under "For the current app only" and no longer in the status tables.
- **New: `MpBreadcrumb`** (`src/components/transitional/`), props `items`, `ellipsis`, `ariaLabel`;
  tokens `component.breadcrumb.{gap, separatorSize, itemMaxWidth}`. The eyebrow's type with links and
  a chevron between levels. **Changed mapping:** LiquidSky's `MpBreadcrumb` pointed at
  `molecules-mppageheader--with-eyebrow`; it now points at `transitional-mpbreadcrumb--*`. The
  eyebrow story stays as future Maropost's design and is no longer in the map.
- **`MpPageTitle` is not a new component.** It maps to `MpPageHeader` with no `eyebrow` and no
  `backTo`; the breadcrumb sits above it (story `transitional-mpbreadcrumb--page-top`).
- **Dialog and drawer header: `align-content: center`** (`MpDialog.vue`, `MpFormDrawer.vue`). The
  header grid's rows stretched to fill the 88px floor, the empty eyebrow row included, so a title
  with no subtitle sat about 7px below centre (every `MpConfirmDialog`) and the 2px gap under a
  title rendered as 4px in the dialog and 5.5px in the drawer. The floor itself is unchanged. This
  is LiquidSky's "title spacing issue" as read from the gap list; the call's audio was not heard.
- **LiquidSky's names refreshed.** LiquidSky renamed `App*` / `The*` to `Mp*`. 37 names in the map
  follow, and `liquidskyPairs.ts` points at the current story ids and class names: 22 of its 23 ids
  no longer existed on staging, so `qa:compare` compared nothing. Names with no story on staging
  (`TheAppSidebar`, `TheThemeSwitcher`, `StoreSectionRail`, `TheSecondaryNavigation`, the `MpV*`
  wrappers) are left as they were, unverified.
- **Docs corrected:** `CLAUDE.md` and `docs/design-system.md` still described a `breadcrumbs` prop
  on `MpPageHeader`, which it does not have.
- **Not done here (next, in this order):** tier extractions (`MpFilterButton`, `MpSplitButton`,
  `MpExpandableList`, multi-select dropdown stories, onboarding names and a checklist component,
  `MpStepper` → `MpWizardShell` in the map, a sticky page-title story); the header (`MpSearchBar`,
  `MpUserDropdown`, an `MpHeader` slot shell that `AppBar` composes); `MpFormDrawer` →
  `MpDrawerWrapper`; then `MpAlertModal`, `MpTreeDropdown`, `MpGridTable` as Transitional. The
  LiquidSky page's "Being designed next" table carries the same list.

## Tier extractions for LiquidSky's gap list — 2026-12-15

Phase 2 of the Transitional work. By the rule (a sandbox page uses it today → its tier), the
patterns the sandbox hand-wrote become components in the tiers. No page looks different.

- **New `MpFilterButton` (Atoms).** The outlined Filter button with its count badge, out of
  `MpDataTableToolbar` (which now composes it for the drawer button and the quick-filter pill) and
  `Service/Tickets.vue`. Props `count`, `label`, `icon`, `appendIcon`; attrs fall through to the button.
- **New `MpSplitButton` (Molecules).** A button with a chevron that opens a list of actions. Replaces
  the hand-written `v-menu` + `v-btn` + `v-list` on six sites: `ProductsList.vue` (Import, New
  product), `Collections.vue`, `ProductImportLogs.vue` (which used raw `v-list-item`s), 
  `SubscriptionPlans.vue`, `Service/Tickets.vue`. Props `label`, `icon`, `items`, `emphasis`,
  `disabled`, `menuLabel`; emits `select`. One hit target, as LiquidSky's has.
- **New `MpExpandableList` (Molecules).** The first value as a chip and "+N more" in a tooltip.
  Replaces the inline cell in `ProductsList.vue` and in the Data Table pattern's Overflow Cell
  stories. `StoreNavigation.vue` shows four chips before its count and is left as it is.
- **Renamed: `OnboardingProgressBanner` → `MpProgressCard`**, moved from
  `src/components/onboarding/` to `src/components/`, story `Product/Onboarding/OnboardingProgressBanner`
  → `Molecules/MpProgressCard`, classes `.onboarding-banner*` → `.mp-progress-card*`. LiquidSky asked
  for a generic name; "banner" means the edge strip here (`MpBanner`). **The name is a proposal to
  LiquidSky**, whose component is `MpOnboardingBanner`.
- **New `MpChecklist` (Molecules)**, extracted from `GetStarted.vue` (the `.gs-step*` markup and
  styles, now `.mp-checklist*` on tokens). Props `groups`, `headingLevel`; `v-model:expanded`; slot
  `#actions`; exposes `focusTask`. The Get started page keeps its data, its buttons and its closing
  card. Also a proposed generic name for LiquidSky's `MpOnboardingScreenChecklists`, and the
  checklist-only story it asked for.
- **Form Fields: three stories for several values** (`MultipleWithChips`, `MultipleMenuOpen`,
  `MultipleSelectAll`), the design for `MpDropdown` with several values. Select all is the menu's
  first row, above a rule (`#prepend-item`).
- **New recipe story `Transitional/Recipes/Sticky Page Title`**: a pinned `MpPageHeader` is a
  wrapper the page adds, not a prop.
- **Map (`liquidskyMap.ts`):** new entries `filter-button` and `split-button`; `overflow-cell` is
  now `expandable-list` and points at `MpExpandableList`; the entry that wrongly held that key
  (expansion panels) is `expansion-panels`; `stepper` points at `MpWizardShell` first; `dropdown`
  gains the three stories; the onboarding entries point at `MpProgressCard` and `MpChecklist`.
  Story ids changed with the moves, so `public/qa-reference/` was re-exported.
- **Not done here:** the header (`MpSearchBar`, `MpUserDropdown`, `MpHeader`), the
  `MpFormDrawer` → `MpDrawerWrapper` rename, and the Transitional `MpAlertModal`, `MpTreeDropdown`
  and `MpGridTable`.

## The app bar as a frame with its parts — 2026-12-15

Phase 3 of the Transitional work: LiquidSky asked for `MpHeader` (a frame that child components are
added to), `MpSearchBar` and `MpUserDropdown` as their own components. The bar looks and behaves as
before: 48 screenshots of it (default, tablet, mobile, the three skins, every menu, the search typed
into, the demo controls; light and dark) are pixel-identical before and after.

- **New `MpHeader` (`src/components/layout/`, Patterns › App Shell).** The `v-app-bar`, its height,
  insets, the spacer and the rule before the last part; slots `#start`, `#actions`, `#end` and
  default. `.mp-appbar`, `.mp-appbar-shell` and `.appbar-divider` moved here with their class names,
  which `shell-variants.css` hooks on.
- **`AppBar` is not renamed.** It composes `MpHeader` and keeps what is this app's own: the search
  sources, quick create, the Da Vinci menu, the mobile search sheet and the demo controls. It went
  from 2,135 lines to 1,055. LiquidSky's "rename AppBar to MpHeader" is met by the frame.
- **New `MpSearchBar` (Molecules).** The search field and the panel it opens, with the keyboard
  handling. Props `items`, `tabs`, `placeholder`, `ariaLabel`, `shortcut`; models `v-model`,
  `v-model:open`, `v-model:tab`; emits `select`; slot `#brand`. AppBar still builds the items and
  runs the one that is chosen. Class names `.appbar-search*` and `.cmd-*` are unchanged.
- **New `MpUserDropdown` (Molecules).** The avatar trigger and its panels, store-driven. Prop
  `accounts`; slot `#extra="{ close }"`, where AppBar puts the PLG, Catalog Co-Pilot, Maropay and
  Trial Lab rows. Class names `.user-pill`, `.user-menu-card` and `.um-*` are unchanged.
- **`src/styles/_user-menu-rows.scss`**: the `.um-divider`, `.um-section`, `.um-subheader` and
  `.um-item*` rules, used by the scoped styles of both `MpUserDropdown` and `AppBar` (its Da Vinci
  menu and its `#extra` rows draw the same rows). A partial two components use, not a global
  stylesheet; it is not in `app-styles.ts`.
- **Fixed: the AppBar story "Profile Menu (Open)"** clicked `.user-menu-trigger`, a class that does
  not exist, so the story and its QA reference showed the menu closed. It clicks `.user-pill`.
- **Found, not changed:** in the search, the down and up arrows move focus to the panel's first
  control instead of moving the highlighted row (the `v-menu` takes the keys first), and a click on
  the field closes the panel that focus has just opened. Both were so before the split and are
  recorded as a gap in `MpSearchBar`'s docs.
- **Map:** `header` is `MpHeader`; `search-bar` is matched on `MpSearchBar`; `user-menu` is
  `MpUserDropdown` with measured parts.

## Renamed: MpFormDrawer → MpDrawerWrapper — 2026-12-15

Phase 4 of the Transitional work. LiquidSky asked for the drawer to carry one name in both
Storybooks, and "form" undersold it: the same frame holds filters and folder management.

- **Component:** `src/components/MpFormDrawer.vue` → `MpDrawerWrapper.vue` (and its stories file).
  The API is unchanged: `title`, `subtitle`, `size`, `guarded`, `v-model`, `close`, the three slots.
- **Story title and ids:** `Molecules/MpFormDrawer` → `Molecules/MpDrawerWrapper`;
  `molecules-mpformdrawer--*` → `molecules-mpdrawerwrapper--*`. A link to an old story id no longer opens.
- **CSS classes:** `.mp-form-drawer*` → `.mp-drawer-wrapper*` (the component, `global.scss`, the
  film scripts `subscriptions.mjs` and `whats-new.mjs`, four stories, the LiquidSky map).
- **Every use:** 131 files, 555 replacements, across `src/`, `scripts/`, `design-kit/`, `.cursor/`,
  `figma.config.ts`, `scripts/verify-setup.sh` and the reference docs (`CLAUDE.md`, `AGENTS.md`,
  `docs/design-system*.md` and the playbooks).
- **Not renamed, on purpose:** dated records keep the name the component had when they were written
  (the earlier sections of this file, `CHANGES.md`, `GAPS.md`, `POLISH-AUDIT.md`, the audits and
  trackers under `docs/`, `docs/rebuild/**`). **Wherever one of them says `MpFormDrawer`, it means
  `MpDrawerWrapper`.** The page archetype "form drawer" (`/templates/form-drawer`,
  `TemplateFormDrawerPage.vue`) is the name of a pattern, not of the component, and stays.
- `MpDialog` and `MpConfirmDialog` keep their names (decided 2026-12-14); LiquidSky's
  `MpDialogWrapper` and `MpConfirmationDialog` are bridged by the map.
- `public/qa-reference/` re-exported for the new story ids.

## Three Transitional designs: alert modal, tree dropdown, grid table — 2026-12-15

Phase 5, the last of the work for LiquidSky's December gap list. Each is something the current
app has and future Maropost does not, so each lives in `src/components/transitional/`.

- **New `MpAlertModal`.** A notice with one call to action: the tone's icon, title, a line under
  it, a message, and a confirm button beside Dismiss. It composes `MpDialog` (the card, header band
  and footer are the dialog's) and adds `tone` (the feedback-severity vocabulary), `position`
  (centre or a corner) and `scrim`. With no scrim the page stays usable: a click outside does not
  close it, focus is not held, the page scrolls. No new tokens.
- **New `MpTreeDropdown`.** A `v-autocomplete` whose list is a tree. Row: an arrow that opens the
  children (a leaf keeps its space), a checkbox with `multiple`, the name, a muted child count.
  With `multiple` the value is the chosen leaves; a branch is checked, half-checked or empty from
  its leaves and choosing it chooses them all. `selectAll` adds a pinned first row; `maxChips`
  cuts the chips to "+N more"; `leafOnly` and `showPath` as named. Search lists matches from every
  level with their branches. New tokens `component.tree.{indent, toggleSize}`.
- **New `MpGridTable`.** A table whose cells are fields. Header and row line are the Data Table's;
  the grid adds a line between columns, cells `control.height` tall whose field fills them, and a
  2px focus ring on the cell's edge. Column types text, number, currency and boolean; read-only
  columns; prefix and suffix. A change is kept on leaving the cell and emitted as `change`; Undo
  and Redo step through changes; search narrows rows; arrow keys and Enter move between cells;
  a number column refuses anything else. New tokens `component.grid.{cellPaddingInline, columnMinWidth}`.
- **Decided while building:**
  - The grid is modelled on the sandbox's size-chart table (every cell always a field), not on
    click-to-edit, so there is one state per cell and the keyboard works without a mode.
  - The tree's Select all is pinned, because the menu opens scrolled to the first chosen value.
  - A currency sign sits at the start of its cell and the figure at the end, as in a ledger.
- **Left out, and said so in each component's docs:** the grid's first column is not pinned and it
  has no column filter; the tree has no async loading, paging or "create new" row, and the left and
  right arrow keys do not open a branch; the alert modal with no scrim does not close on Escape.
- **Map:** `alert-modal`, `tree-dropdown` and `grid-table` were partial with "no dedicated design";
  all three are matched and carry `transitional`. `QA_BUILD_ONLY` is empty and the
  `NO_DEDICATED_DESIGN` marker is gone. The LiquidSky page's table is renamed "The December 2026
  gap list"; every row is Ready.
- **Still without a design** (not on the gap list): `MpAppsDropdown`, `MpTimezone`, the folder
  tree, the value-display helpers and expansion panels.

## The search field takes its own arrow keys and clicks — 2026-12-15

The two quirks recorded when `MpSearchBar` was split out of `AppBar` are fixed in `MpSearchBar.vue`.

- **Down and Up move the highlighted row.** The `v-menu`'s activator keydown handler took the two
  keys first, moved focus to the panel's first control and stopped the event, so the field's own
  handler never ran and `aria-activedescendant` never changed. That handler is left off the field
  (`withoutMenuKeys`). Focus stays in the input; Down also opens a closed panel; Tab still moves
  into the panel, to the type tabs.
- **A click on the field no longer closes the panel.** Focus opened it and the menu's click toggle
  then closed it. The menu has `open-on-click="false"`; focus opens the panel and `click:control`
  opens it again after Escape.
- **Closing the panel resets the type tab only when there are tabs.** With none it set the tab to an
  empty string, which emptied the results of a consumer that filters by tab (found in the story).
- Checked by tracing focus, the highlighted row and `aria-activedescendant` through click, arrows,
  Escape, typing, Tab and Enter, on `AppBar` and on the `MpSearchBar` story; the 24 screenshots of
  the bar from the split are still pixel-identical. `MpSearchBar`'s docs no longer list a gap.

## Storybook visual pass: alignment, spacing and broken stories — 2026-12-15

Every story (1,182) was screenshotted in light theme, and the design-system tiers (410) again in dark,
cropped to their content and reviewed by eye, with an in-page check for clipped text, overlapping
text, off-centre icons, small targets and horizontal scroll. The smoke check found no console errors
or Vue warnings. What was wrong, and what changed:

**Design-system components**
- **`MpListRow`** — interactive plain and divided rows bleed into the card inset with negative
  margins, but kept `width: 100%`, so they shifted left and stopped 24px short on the right: the
  divider, the hover fill and the meta column sat off-centre in every card. The row is now wider by
  both bleeds.
- **`MpFilterButton`** (and the column-toggle badge beside it in `MpDataTableToolbar`) — the count
  badge sat over the label's last letter (offset 8/6). It is centred on the pill's corner (2/2), clear
  of the label and of the next control.
- **`MpSegmentedControl`** — rendered 42px (md) and 34px (sm): the 1px border came on top of
  padding + segment + padding. The hairline is an inset ring now, so md is 40 and sm 32, level with
  buttons and fields.
- **`MpUsageMeter`** — the track was invisible: an 8% `bg-color` multiplied by Vuetify's own 12%
  track opacity. It uses Vuetify's default track (the bar colour at 12%), as `MpProgressCard` does.
- **`MpTagChip`** — the remove button's focus ring (2px offset) spilled past the chip onto the
  name. The ring is drawn tight and the name/button gap is 4.
- **`MpStatusChip`** — `variant="flat"` gave the neutral tone a pale grey with muted ink beside solid
  green, amber and red. It takes the ink panel pair.
- **`MpMenuItem`** and every `v-menu` list — Vuetify's 16px title, 24px icon box and 32px icon gap
  sat larger than the 14px field a menu opens from and than the user menu. Menu text is 14px, the
  icon box 20 and the gap the list row's 12 (global.scss); `MpMenuItem` carries the same geometry
  itself, so it reads the same in its stories.
- **`MpAlert`** — a text button leading the actions row started 14px in from the alert text (its own
  padding). It is pulled back onto the text edge.
- **`MpFormField`** — chips in a chip group touched: the gap was set on `.v-chip-group`, but the chips
  sit in `.v-slide-group__content`, and their margins were zeroed.
- **`MpDrawerWrapper`** — the panel takes focus on open; opened without a pointer, Chrome drew its
  default ring round the whole drawer, clipped to two edges. The panel has no ring.

**Global**
- **Switches** — off, the track was surface-variant at 60% (about 1.1:1 on the canvas and a card), so
  only the thumb showed. It takes `--border-strong`, the control-boundary token (settings-form.scss).
- **Field hints and errors** — Vuetify's 12px line height and `hyphens: auto` set wrapped hints with
  touching lines and split words. Line height compact, no automatic hyphens (settings-form.scss).
- **`fontFamily.mono`** — neither JetBrains Mono nor Fira Code is loaded, so mono text was Courier.
  The system mono fonts come before the generic fallback.

**Stories**
- Foundations › Buttons › Sizes said small and default differ; both are 40 (the theme's control-height
  floor). The captions say so.
- Foundations › Icons, Radius, Colors — names broke mid-word (`break-all`); they wrap at their hyphens.
- `MpDataTableToolbar` › States — the "narrow" example was 720px, wider than the 640px at which the
  toolbar stacks, so it showed nothing narrow. It is 480px.
- `MpSectionHeader` and `MpStatusChip` stories — "View All" in title case and accent colour where the
  app uses a neutral "View all"; "Ready For Fulfillment".

**More design-system fixes from the review**
- **`MpAlert` / `MpBanner` never drew their tone icon.** `icon?: string | false` compiles to a
  `[String, Boolean]` prop, and Vue casts a Boolean prop that is left out to `false`, which the
  components read as "no icon". Every alert and banner in the app had lost its icon. `icon` now
  defaults to `undefined` (as `MpAlertModal` already did).
- **Icon buttons** — the VBtn default wrote `min-height: 40px` and the button inset as an inline
  style on every `v-btn`, so a small icon button was a 32×40 pill (the row kebab's hover was a
  stadium; tables with a row-actions column were 69px a row). Both moved to global.scss for text
  buttons only (`.v-btn:not(.v-btn--icon)`); icon buttons keep Vuetify's square sizes.
- **Menus** — the selected option's trailing ✓ never showed: it shares `::after` with Vuetify's
  list focus outline (`left: 0`, `opacity: 0`). A checkbox in a menu row now has the glyph's size,
  so multi-select rows are 36 like the rest (they were 52).
- **Fields** — select/autocomplete placeholders missed the placeholder rule (their input sits
  inside `.v-field__input`) and showed at Vuetify's 0.38 opacity, about 2:1. A disabled field's
  chevron and icons are muted with its text. A compact switch's box was 28px wide under a 36px
  track, so the thumb hung 6px past both edges; the box is the switch's real 40.
- **`MpDrawerWrapper`** — the full-height body let Vuetify's `.v-input { flex: 1 1 auto }` stretch
  the fields of a short form (a text field 257px tall). Body children neither shrink nor grow.
- **`MpSegmentedControl`** stretched across flex-column hosts with its segments packed left; it is
  as wide as its segments.
- **`MpKpiCard`** — in a row of equal-height cards a value without a trend dropped 56px; values
  are top-aligned, the sparkline stays at the foot.
- **`MpChatBubble`** — the meta row (author, time, ⋯) ran the full width past a short bubble; the
  column is capped instead of the bubble. `pre-line` replaces `pre-wrap`, which kept the space a
  slot written on its own line starts with.
- **`MpDataTableToolbar`** — a title with no record count sat 6px above the controls' centre
  line; the heading block is at least the control height, centred.
- **Tables** — the select-all checkbox took the header's 11px muted type (17px against 21px row
  boxes).
- **Smaller:** `MpNotificationsMenu` list inset 16 (rows bleed 12; at 4 the list scrolled
  sideways once `MpListRow` was fixed); `MpDateRangeSelect` on field tokens (radius 10, control
  height, the ring only when open) and wide enough for a full custom range; `MpComingSoonTiles`
  nested tiles at radius 12; `MpChecklist` heading flush with its card; `MpExpandableList`'s
  tooltip capped at the state measure; fullscreen dialogs lose the card radius, border and
  shadow; the date picker's chosen day takes the accent pair.
- **Charts** — `readableInkOn` (heatmap and eRFM cells) split light and dark ink at luminance 0.5,
  but the two inks cross at about 0.2, so mid-tone cells got white text at 4.2:1 down to 1.9:1. It
  now picks whichever ink has the higher contrast.
- **Stories** — `MpFormSection`'s heading-only mode adds only `sectionGap − groupGap` and expects a
  host that gaps on `groupGap` (a dialog or drawer body); its stories and the `MpFormGrid` gift-card
  story used a plain `<div>`, so headings sat on the fields. They have the host's gap now and the
  usage docs say so. `MpFolderSelect` › Open menu never opened (its play looked for an exact label
  that now ends in the folder name; it also failed silently — it throws now). Checkboxes meant to be
  ticked used a bare `model-value` (an empty string): `MpFormField`, `MpDialog` and the app's
  preference-page preview.
- **Play functions that fail silently** — 49 plays click with `?.click()`, so a selector that stops
  matching skips the step instead of failing. Checked by smoke-testing a copy of the build with every
  `?.click()` made a plain `.click()`: two missed. PLG › Talk to sales › Filled in never chose its
  option (a Vuetify select opens on mousedown on the field, not a click on its root); it does now
  and throws if a step's target is missing. Storefront footer › on a phone only misses at desktop
  width (its toggle exists in the phone layout the viewport addon gives it).

**Feature areas** (Product stories; fixed in parallel by area, each finding checked first)
- **Dashboards** — horizontal bars labelled every channel "$NaNk" (the money formatter ran on
  categories); after a resize a chart could lose its y-axis formatter ("19000.000000000000")
  because vue3-apexcharts sends option changes as JSON, which drops functions — the options object
  is now stable and changes go through `updateOptions`; donuts spilled over the card top (fixed
  200px chart in a shrinking block); the widget wizard's preview chart grew without end (a resize
  feedback loop, now a fixed-height frame); lists clipped their last row (now a bottom scroll
  shadow); crowded x axes thin their labels; legend markers were 16px (Apex reads `size` as a
  radius); the gauge label overflowed at three-quarter sweep; the KPI fallback sparkline always
  rose, even beside a falling delta. Stories framed below any real grid cell were resized.
- **Da Vinci** — four cards used `variant="outlined"`, a text-coloured border and no fill, unlike
  their siblings; invisible onboarding progress tracks; the expand dialog squeezed a KPI to 92px;
  the history drawer's three left edges; stories that showed nothing they promised (toasts cropped
  by the padded canvas, a dashboard tip pointing 230px away, the orb drawn dark on dark).
- **Storefront** — the vehicle selector crushed its selects to 40px in a narrow container (now a
  container query); a dark footer's Sign up button was the footer's own colour; a tinted band ran
  into the untinted section before it; the boxed card's stars sat outside its text inset; Trial
  Lab's name drawer opened empty when it mounted open (`immediate` missing on its watch).
- **Commerce, Maropay, POS, settings** — a raw `v-alert` in the user access drawer shrank to 16px;
  POS notices dropped their icon onto its own line; store preview product rows were all "Details"
  (the storefront's row naming is shared now, `rowTitleOf`); journey mini previews cut off their
  branches; the add-section dialog's rows sat flush with its edge; provider cards in one row had
  different heights; money cells wrapped their minus sign; several stories seeded the wrong record
  or never opened their state (no-orders, 3DS verifying, refused refund).

**Left as they are, with the reason**
- "On a phone" storefront stories render the desktop layout in a 1280 capture: the product page's
  stacking is window-based in seven files and the swipe gallery is chosen in JS; a container-query
  rewrite is its own piece of work.
- `MpComingSoonTiles` is tinted with the Retail cloud's teal in every use (Retail pages and the
  template gallery): a colour decision, not a defect.
- A ` *` typed into a field label is grey, while `MpFormField` / `MpFormSection` draw their mark
  red: both are sanctioned, but they differ. Which colour is the system's is a decision.
- A disabled field's hint keeps Vuetify's fade (a recorded decision citing WCAG 1.4.3), even where
  the hint says why the field is disabled.


## "+N more" opens a bounded panel, not a tooltip — 2026-12-15

Deepak's catch on the Data Table's Overflow Cell story: the rest of the values were one line of
text in a tooltip, which grew sideways with the list and ran off the window at ten values. A cell
can hold twenty or more.

- **`MpExpandableList`: the rest opens in a panel** (a `v-menu` with a `v-list`), one value to a
  line, in place of the `v-tooltip`. Props are unchanged.
- **One size limit however many values there are.** New tokens `component.expandableList.panelMaxWidth`
  (320px; a long value wraps) and `panelMaxHeight` (316px; the list scrolls). 316 is eight and a
  half menu rows on purpose: the cut row shows there is more, where a scrollbar may be hidden.
- **How it opens:** hover, click, tap, Enter or Space. "+N more" is now `role="button"` and is
  named with the values it stands for, so they are read without opening anything. It does not open
  on focus alone: Escape hands focus back to it, which reopened the panel. Tab moves into the open
  panel, where the arrow keys scroll; Escape closes it and returns focus.
- This also closes the gap the component's docs listed (a tooltip is not reachable on a touch
  screen), and matches LiquidSky's own component, which lists the rest in a popover.
- **Supersedes** the `max-width` the Storybook visual pass put on the tooltip (pull request 92): a
  width limit alone still grows downwards without bound and cannot scroll.
- New story `Molecules/MpExpandableList › Many Values` (thirty values, one of them long). The Data
  Table's Overflow Cell stories use the same component and follow.

## Dialog and drawer headers lose their 88px floor — 2026-12-15

Rahul's rows 3 and 5 ("Fix title spacing issue") were still open after the Phase 1 fix, which had
only centred the title inside the band. Measured against LiquidSky's own build, the difference was
the band's height: a title-only header was 88px here (34px above and below the title) and 61px
there (20px above and below). Deepak's decision: match it.

- **Removed** `min-height` from `.mp-dialog__header` and `.mp-drawer-wrapper__header`, and the
  `align-content: center` that only mattered inside the floor. The band is now its lines plus
  `component.dialog.padding`: 61px with a title, 81px with a subtitle, 79px with an eyebrow; 53 / 73
  / 71 below `layout.breakpointCompact`. The first line is 20px (16 compact) from the band's top,
  the last 20px from its bottom, the same inset as the sides.
- **Breaking: token `component.dialog.headerMinHeight` is deleted** (no consumer left). This
  reverses P6-1's "one floor so the band does not jump when the subtitle is absent": the band now
  differs by 20px between a title-only and a title+subtitle shell, as it does in LiquidSky.
- Unchanged: the grid, the lead and close button pinned to the title's line box (the close button
  is still on the title's centre line, measured 0 off, and inside the band), the 2px title to
  subtitle gap, the scroll shadow.
- Every `MpDialog`, `MpConfirmDialog`, `MpDrawerWrapper` and `MpAlertModal` is affected. Measured in
  all 52 of their stories at 900px and 400px.
- **Figma:** the variable `dialog/header-min-height` is dropped from `variable-plan.json`,
  `variable-map.md` and `build-variable-plan.mjs`. It still exists in the Figma file
  (`build-state.json`, `component-map.md` record that build as it is) and should be removed from
  the Dialog component there.
- LiquidSky's title+subtitle header is 83px against our 81: their gap under the title is wider.
  Not changed here.

## Rahul's review of the gap list: multi-select and page header stories — 2026-12-15

From Rahul's reply on the pending points (7 and 17 are done as they are; 18 is the panel above;
3 and 5 are the header floor above).

- **Row 10, `MpDropdown`: the multi-select is a field people can type in.** The three stories
  under Patterns › Form Fields (`Select — Multiple (Chips)`, `(Menu Open)`, `(Select All)`) used
  `v-select`; they now use `v-autocomplete`, and a new story `Select — Multiple (Typing)` shows
  text typed into the field narrowing the list. Story ids are unchanged. A plain `v-select` with
  several values stays right for a handful of fixed options nobody would search.
- **Row 15, `MpPageTitle`: the page header's eyebrow stories are removed.** QA for the current app
  read the eyebrow as that app's breadcrumb. Removed: the story `Molecules/MpPageHeader › With
  Eyebrow` (id `molecules-mppageheader--with-eyebrow`), the "with eyebrow" specimen of `States`,
  and the eyebrow on the `#title-append` specimen. **The `eyebrow` prop is unchanged** and is
  still the way a future-Maropost page says where it sits; it is documented in the component's
  Don'ts and can be set with the `eyebrow` control on `Default`. If the missing reference hurts,
  restore the story from this commit's parent.

## One dashboard widget card: MpWidgetCard — 2026-12-21

The ask: the current app's Marketing dashboard widgets (`/current`) were slightly different
from the target dashboard's, and the design-system team had no component to build them from. The
two dashboards drew their widgets with two hand-written cards (`DashCard` in `src/current/`, and
`DashboardWidgetCard`), and only the second had a story, one that needs a `widget`, `filters` and
the mock stores.

- **New `MpWidgetCard`** (`Molecules/MpWidgetCard`): the card alone, with no data. Header (title,
  subtitle, `#lead`, `#title-append`, `#actions`, a grip with `draggable`, a kebab with `#menu`),
  a headline figure (`value`, `valueCaption`, `trend`, `trendPositive`, `trendAgainst`, `#value`,
  `#value-aside`), the widget, and one footer band (`stats` or `#footer`). `flush` is the card for
  a widget that draws its own top row. Two stories are the two dashboards: Classic Dashboard Widget
  and Target Dashboard Widget. No new tokens.
- **Both dashboards draw through it.** `DashCard` keeps its props and adds what is the replica's
  own (Remove Widget, Move earlier / later, the native drag). `DashboardWidgetCard` keeps the data
  side (which widget to draw, the subtitle's wording, the empty state, the Da Vinci chip, the
  Trend / Compare toggle, the source footer).
- **Where the two differed, the target's look won:** `--border-subtle`, the 18px kebab glyph, the
  hover lift, the footer rule edge to edge.
- **Decided for both:**
  - The title's line is one control row: the title is padded to `control.height` (40) and the
    controls beside it are centred on it, and a subtitle hangs 4px under the title. A title is
    then at one place in every card (11px lower than the target had it, where it sat on the card
    inset), whether the header has a date range, only a kebab, a subtitle or nothing else. The
    first build centred the whole heading in the header instead, which put a title with a
    subtitle 10px above one without in the same row (the current app's Commerce dashboard). A
    header is 68 tall, 77 with a subtitle; the target's was 65.
  - Titles and subtitles wrap. The target cut them with an ellipsis and offered no way to read
    the rest.
  - The footer's inline inset is `card.padding` (20), the same as the header and body; the target's
    footer was at 16. Its block inset stays `space.10`.
  - Grip and kebab are a pair at the end of the header, after any controls (`widget.actionGap`).
- **Breaking:**
  - `DashboardWidgetActionMenu` is the kebab's items only; the kebab is the card's. Its
    `widgetTitle` prop is gone.
  - The target card's part classes are the shared card's: `.dashboard-widget-card__header`,
    `__header-copy`, `__title-row`, `__title`, `__subtitle`, `__actions`, `__kpi-actions`,
    `__drag-handle` and `__foot` are now `.mp-widget-card__header`, `__heading`, `__title-row`,
    `__title`, `__subtitle`, `__actions`, `__tools--floating`, `__grip` and `__footer`. The root
    class `.dashboard-widget-card`, its modifiers and `__body` stay. The three chart skins
    (`stripe`, `bloomreach`, `shopifyAdmin`) were repointed.
  - The widget kebab's name is "Widget actions for <title>" on both dashboards (the target said
    "Actions for <title>").
  - `DashboardGrid` starts a drag from `.dashboard-widget-drag` or `.mp-widget-card__handle`.
- **The campaign report pages too.** The two `/current` campaign report pages (Dashboard and ISP)
  drew their cards with a third hand-written card, `DashWidget.vue`. They use `MpWidgetCard`
  directly now and the file is deleted. Their card titles go from the section title (16) to the
  widget title (14), so the two headings inside a card ("Details", "Top Countries") step down to
  the meta label, as the dashboard's Contact Search does for "Top contacts".

## One value per role: what the spec contract showed — 2026-12-21

Measuring every LiquidSky reference for the spec contract (60 entries, 402 parts, light and dark)
put the design system's computed values side by side for the first time. Four roles were drawn in
two values, because Vuetify draws some of them itself; two other things were wrong.

- [x] **Accent blue.** W-08 darkened `color.light.primary` to `#0071A8` and left the accent, the
  focus ring and `info` on `#0073AB`. They alias `color.light.primary` now. Contrast pairs added for
  the accent as text on `background` and `surfaceVariant`, light and dark.
- [x] **Main text.** Vuetify drew its own text at 87% in light. `maropostLight` sets
  `high-emphasis-opacity: 1`, as dark already did.
- [x] **Muted text.** `.text-medium-emphasis` was on-background at 60% (about 4.3:1 on
  surfaceVariant) beside `--text-muted`. It draws `--text-muted` now (`global.scss`). A
  `theme="maropostLight"` region inside a dark app takes the light aliases through its theme class
  (`mp-theme-aliases.css`), as `.mp-force-light` already did.
- [x] **Card outlines and table rows.** Vuetify's `border-color` was black (white in dark) at 12%.
  Both themes set it to `color.*.border` at full strength. `AudienceView.vue`'s toolbar dropped a
  hand-set 10% border.
- [x] **A disabled switch that is on** lost its colour and its track (Vuetify drops the colour
  when disabled) and all but disappeared. Disabled switches take the off track
  (`settings-form.scss`).
- [x] **The notifications reference measured the bell at 48px**, the bare story; in the bar it is
  the 40px icon button measured under `MpHeader`. The entry no longer measures its size.

**Found, not fixed: each needs a design decision.**

- [ ] Small-caps headings come in three styles: 11px 600 with 0.66px tracking (form section, KPI
  label, eyebrows), 11px 700 with 0.88px (section rail group title), 11px 700 with none (user menu
  group heading).
- [ ] 20px titles at two weights: 500 (coming-soon card) and 700 (wizard step card).
- [ ] A second line in a menu item is Vuetify's subtitle (14px at 60%); in `MpListRow` it is 13px
  `--text-muted`. Vuetify's subtitle and label opacities are still its own.
- [ ] The hairline family: `borderSubtle` (#E2E8F0), `border` (#E5E5E5), `borderDividerMuted`
  (6% ink) and `borderTableRow` (6% ink) are four lines for similar jobs. Table rows now draw
  `border` through the theme, not `borderTableRow`.
- [ ] Chip type: status chip 12px 600, tag chip 12px 500, source chip 11/12/13px by size.
- [ ] `#0073AB` is still in the chart ramps (out of the contrast scope by rule), three mock-data
  stores and the Figma kit's accent variable.

## Storybook bug pass — 2026-12-22

All 1,218 stories opened in light, dark and at 375px: axe, console errors, Vue warnings, clipped and
off-screen content, screenshots. No story threw or warned. Fixed:

- [x] **Every progress bar looked full (regression from 21 Dec, `0ca2dbde`).** Vuetify reuses
  `--v-border-opacity` for the track of a progress bar, skeleton bones and the active page button, so
  the theme's `border-opacity: 1` painted the track at full colour. `global.scss` sets those three back
  to 0.12. Seven bars whose `bg-color="surface-variant"` track disappears at 12% dropped the prop.
- [x] **Disabled fields had no outline in dark drawers and dialogs**: `borderSubtle` is the overlay
  surface's own colour. They draw `border`.
- [x] **Focus rings at 18–60% of the focus colour** (page header, landing cards, section rail, sidebar
  flyout, Da Vinci, dashboard table, trial chip, account search) are at full strength; the sidebar's
  own ring token goes from 22% to 55%.
- [x] **Roles that hid controls from a screen reader:** a jumpable `MpWizardSteps` step was announced
  as a list item, not a button (the list item wraps it now); the heatmap was an image around its cell
  buttons; `DashboardTabsWidget`'s tablist held a link; `MpDrawerWrapper` was a dialog on a `nav`.
- [x] **A drawer or dialog that mounts already open** never took focus, so Escape and Tab did not
  work in it (`useFocusTrap` only watched for the change).
- [x] **Text under 4.5:1:** Add section dialog, the selected row of the user menu (dark), journey
  preview branch labels, size chart problem links, the voice echo (dark).
- [x] **A store's radios, checkboxes and selects were drawn dark** on its light pages when the admin was
  in dark. `StorefrontLayout` (and the story frames) set `color-scheme: light`.
- [x] **Phones:** `MpWizardShell`'s last-step buttons ran off the edge; `StoreProviderRow` crushed the
  provider's name to one letter a line.
- [x] **Wording:** `MpStatusChip` starts every status with a capital ("active" in Users); a permission
  label wraps instead of being cut; invoice dates read "Dec 18, 2026", not 2026-12-18; the checkout
  said a payment method's description twice.
- [x] `ErfmMatrix`'s total cell used an undefined variable; `DvContentCard`'s scrolling draft takes
  keyboard focus; the B2B payment options stories sit on the store's theme (unreadable in dark).

**Breaking:** the drawer's root element is a `div`, not a `nav`; `.mp-wizard-step` sits inside a
`role="listitem"` element.

**Found, not fixed:**

- [ ] Vuetify's own markup: closed tooltips with no name, separators and checkboxes inside select
  lists, unnamed button and field loaders.
- [ ] Heatmap mid-blues: neither ink reaches 4.5:1 on `#1381CC` (4.25:1). A chart ramp decision.
- [ ] The Size control sits inside the widget kebab's `role="menu"`, which only allows menu items.

After the merge (PR 120):

- [x] **The trailing-edge shade on tables that scroll sideways was as dark as the dialog scrim** and
  covered the last visible column. New token `color.{light,dark}.scrollShade` (8% / 24%), aliased as
  `--scroll-shade`; `--scrim-overlay` is only the dialog and drawer backdrop again.

## Business accounts, and applications without messages — 2026-12-22

From a product review of the B2B demo. Screens, not design-system components, but names changed:

- [x] "Trade account" and "Trade Applications" read **Business account** and **Business Applications**
  everywhere a person sees them. Addresses, file names, code names and storage keys did not change;
  Da Vinci, the chatbots and store search still understand the old words.
- [x] An application holds no messages: the Conversation card, Request info, the "Info requested" tab and
  the reply are gone. `StorefrontTradeStatus` no longer emits `reply` or exports `ReplyFile`; in
  `src/b2b/applications.ts` `requestInfo` and `reply` are gone, `reject` takes a `note`, and `sharedReason`
  replaces `rejectionForApplicant`. `savedApplication` brings a browser's saved applications up to date.
- [x] `npm run b2b:shots` takes the walkthrough's pictures again.

**Found then, fixed after** (both in `MpDrawerWrapper`, both older than this change):

- [x] With the system's Reduce Motion on, a select inside a drawer opened its list at twice the field's
  distance from the corner, outside the window. So did every list in `MpDialog` and every menu in the
  app bar. `global.scss` gave `*` a `transition-duration` of 0.01ms, and any duration switches the
  default `transition: all` on for every element: Vuetify placed a list, measured it before the move
  had happened, and added the offset again. It is 0s.
- [x] On a page that is scrolled, a drawer's scrim covered only the first window's height of the page:
  Vuetify's is absolute and the drawer is teleported to `body`. It is fixed. `MpDialog`'s always was.

`Molecules/MpDrawerWrapper › On Scrolled Page` guards both (the smoke check runs with Reduce Motion on).

## Da Vinci makes a store, step 1: the question, the brief and the brand — 2026-12-24

The first of seven steps toward "tell Da Vinci what you sell, get a store". A page of its own
(`/accounts/:id/da-vinci/store`, route `DaVinciStore`), not linked from the app yet: the ways in come with the
store itself (step 3).

- **New components** (Product › Da Vinci): `DvBrandCard`, `DvBrandBook`, `DvStoreBrief`, `DvStoreComposer`.
- **New tokens:** `component.brandBoard.*` (the board of a brand: `minHeight` 188, `minHeightCompact` 84,
  `chipWidth` 132, `chipWidthCompact` 48), `layout.storeMakerThreadWidth` 680, `layout.storeMakerBriefWidth` 320.
- **Colours that are not tokens, on purpose:** a merchant's brand is data. It reaches the page only as `--bk-*`
  (`brandVars.ts`), always a fill with the ink that reads on it, and `tests/store-maker` holds every pair at 4.5:1.
- **Three fonts added to `themeFonts`:** Fredoka, Fraunces and Bricolage Grotesque. The eleven before them had no
  rounded or characterful face, so every brand came out sober. The theme builder offers them too.
- **`fontStack` is exported** from `themeSections.ts`, and `hexToHsl` / `hslToHex` from `brandContrast.ts`.
- **`askModel` split out of `generateReply`** (`src/server/gemini.ts`), shared with `storeBrief.ts`. No change to
  what `/api/gemini` answers.

## Da Vinci makes a store, step 2: the catalog — 2026-12-24

- **New components** (Product › Da Vinci): `DvStoreCatalog` (product tiles; `size="sm"` is a strip of pictures for the
  brief panel and for earlier catalogs in the conversation), `DvStoreProductDrawer` (one product, by hand).
- **Drawn products.** `src/storeMaker/productArt.ts` draws 34 everyday things flat, in the brand's own five colours, so
  a store without photos looks like one shop. It is separate from `packShot.ts`, which draws the demo stores' packs
  with their names on.
- **No new tokens.** Tiles are at least `component.brandBoard.chipWidth` wide.
- **A price is never made up.** What the rules read and what the AI answers are both held to the numbers in the
  merchant's own message (`tests/store-maker/catalog.test.ts`). The set's price is an offer, and waits for a yes.
- **`npm run type-check` and `npm run build` ask for 8 GB of heap.** The project needs 4.7 GB at full heap and only
  just fitted Node's 4 GB default; it ran out here on some runs.

## Da Vinci makes a store, step 3: the store — 2026-12-24

- **New components** (Product › Da Vinci): `DvStoreFrame` (the live store: address, desktop / phone, Launch; the
  desktop view is drawn at 1280 and scaled, so it is the layout shoppers get), `DvStoreLaunch` (what to check before
  it opens), `DvStoreOpened` (it is open).
- **New token:** `layout.storeMakerDockWidth` 384, the conversation beside the live store.
- **New banner layout:** `image-banner` takes `contentPosition: 'Beside'` ("Beside the photo" in the theme builder):
  the picture in its own half, nothing over it, and above the words on a phone. A drawing under a wash was a ghost.
- **`marquee` repeats a short list** until each half spans a wide screen. Four short names used to run out partway.
  Lists of twelve or more are drawn as before.
- **`demoStoreFor()` also finds stores Da Vinci made** (`BlueprintId` = a demo store's id or `made-…`). `DEMO_STORES`,
  the theme library and the demo stores themselves are unchanged.
- **`webStore.unopened`:** a store that has its theme but is not open. The storefront says "opening soon".

## Da Vinci makes a store, step 4: change it by talking — 2026-12-24

- **`DvStoreFrame`:** new props `changes`, `draft`, `look` and events `undo`, `publish`; the slot `actions` is now
  `open`, shown when an open store has nothing to publish. Its page is known by the frame's name, not by
  `?preview=davinci`.
- **The storefront in that frame keeps nothing it writes** (`src/storeMaker/frameSandbox.ts`). An order tried there used
  to be an ordinary order.
- **"Warmer" and "cooler"** no longer turn a colour the short way round the wheel: an orange asked to be cooler stopped
  at pink. The brand's own accent leads when it is what was asked for.
- **Store data:** `useStorefront` keeps a store's own name and menu words (`chrome.v1`), `useStoreThemes.redraw()` drops a
  draft that has come back to what is published, `useCommerce.changeStoreProducts()` changes a store's products in place.

## Da Vinci makes a store, step 5: ask for a new feature — 2026-12-24

- **New pages:** `StorefrontBooking` (`/book` and `/book/:bookingId` in a store) and `StoreBookings` (a store's page ›
  Bookings), in the store's menu only while it takes bookings or has some.
- **`STORE_EDITOR_ITEMS` has a conditional item** (`bookings`); `StoreEditorSidebar` decides.
- **`StoreSnapshot.booking`** (a blueprint may take bookings) and **`StoreCore.features`**; briefs kept before are
  given an empty one.
- **The store maker looks like the rest of Da Vinci** (the product owner's note, the same day). It keeps the
  experience's white page and aura on every step; it no longer paints the page in the shop's color. Replies have the orb
  beside them, words first and the card under them; the merchant's messages are `MpChatBubble tone="solid"`; answers are
  the chat's own light pills; the message box is the chat's rounded one with the gradient send. "Building" is Da Vinci's
  orb with the steps, and `DvStoreOpened` a card like `DvPlaceCard`. The shop's colors stay on what is the shop's: its
  brand card, its swatch and its store.
- **`DvStoreBrief` and `DvStoreLaunch`** say what the store does beyond selling. `useStoreChanges.sectionId` is now
  `placeOf`: a change can be on another page of the store, and the frame opens it.
- **Store data:** `useSubscriptions.putPlan()` and `useProductExtras.putPriceList()` put a record in place by its id.

## Da Vinci makes a store, step 6: new trial merchants — 2026-12-25

- **`/signup` ends on Da Vinci's question** (`DaVinciStore`) instead of Get started, for an account made just now. The
  replica's sign-up, the comparison lab and an account made earlier open where they did.
- **Da Vinci fills the empty store a trial comes with** (`useDemoStores().ownStoreOf`, `fill`, `unfill`;
  `useSalesChannels().remake`). A store's `blueprint.original` can now change, so a second tab seeds such a store again.
- **`storesFull()`** moved from `CreateSalesChannel` to `useDemoStores`; the question page shares it.

## Sign-up opens on Get started again — 2026-12-25

- [x] **`/signup` ends on Get started**, not on Da Vinci's question, and Get started's product task has no Set up with
  Da Vinci. The store maker stands on its own: its page, Da Vinci's chat and first screen, and Sales channels lead to it.
  On a trial it still fills the one empty store. This takes back the first point of step 6.

## Da Vinci makes a store, step 7: the film — 2026-12-25

- [x] **A framed film** (`scripts/demo-video/framed/`): the app in a window on bold colour, big word cards, camera
  moves, music, no voice. Backdrops are Da Vinci's blue, violet and teal until the shop has its own colours, then the
  shop's. The last card is Da Vinci's own page and orb. `films/store-from-idea.mjs` is the first one.
- [x] `record-film.mjs` hands a film that exports `framed` to it. The build is served by `serve.mjs`, for both.

**Breaking:** none.

## Five pages: useful first, colour from the content — 2026-12-24

The product owner's note on Account & Billing, the Maropay introduction, a store's Merchandising
overview, New Product and the App Directory: good, but "missing some soul". Two versions were turned
down the same day: dark lead panels with every section kept ("too heavy", "too much", "still too
basic"), then light panels with a bloom of colour and one animated object each ("a bit too fancy, we
need to make balance between aesthetics and usability").

**Rule:** anything that draws the eye has a job: it is information the merchant needs or a control
they can use. Colour comes from the content (product pictures, app tiles, payment marks, a cloud's own
colour), not from panels, gradients or motion. No lead panel, nothing that plays by itself.

- [x] **Billing:** three facts first (next bill, payment method, last bill), one list of what is in the
  plan with what each cloud did this month, one row of what can be added. Clouds were listed three
  times. A shared start and renewal date is said once.
- [x] **Maropay introduction:** the payment methods beside Set up; the six benefits in a grid; the rate
  table works out what each method leaves of an order the merchant types (`MaropayRatesTable` `order`);
  what is needed as four steps; four stores with the rest behind "Show all".
- [x] **Merchandising overview:** what Merchandising brought in and from where, a search to try (real
  ranking, `useMerchSearch`, shared with Search preview), top searches with pictures, and what shoppers
  do not find. Ten KPI tiles are one card.
- [x] **New Product / Edit Product:** the product's shop tile beside the form, and what is still missing as
  chips that open the field. The read-only Product URL field is gone (the search snippet shows the
  address), and the search listing's fields open from the snippet, on their own when one needs attention.
- [x] **App Directory:** each app has a mark of its own colour (`AppMark`, `color.appMark.*`), connected and
  ready to add apart, and the side menu's link to one app (`?app=`) marks its card.
- [x] The scooter shop's products are drawn (`src/business/productArt.ts`); Merchandising showed random
  stock photos. The fashion store's samples use the garment pack shot.

**Breaking:** none for a consumer. `MerchandisingAnalytics` draws its `snapshot` through `MerchSnapshot.vue`.

## Key pages, store pages and builders: useful first — 2026-12-25

The rule of the five pages above, applied to the pages a menu item opens onto, the two kinds of store
page, the builders and the template galleries. Two faults came up again and again: tiles that repeat the
side menu, and a placeholder where the shop's own things could be.

- [x] **New:** `MpColumnChart` (columns over time, one series or one against another, the figures as a table
  for assistive tech; `component.columnChart.*`) and `.mp-figure-table` (`src/styles/figure-table.scss`), the
  short read-only table inside a card.
- [x] **`ModuleLandingPage` is smaller. Breaking:** `eyebrow`, `primaryActions`, `quickActions`, `recentActivity`,
  `setupCard`, `daVinciCard` and `inkDaVinciCard` are gone. It takes `title`, `description`, `childPages`
  (`{ icon, title, fact, to }`) and `pagesTitle`, with an `#actions` slot and a default slot for the module's
  own work. A page's `fact` comes from the account ("42 campaigns, 6 drafts"), never a description.
- [x] **Retail** and an offline store's page share `StoreDay`. **A web store's page** starts with its sales.
- [x] **Sales Channels** and Merchandising's store list: `ChannelMark` (`color.channelMark.*`,
  `component.channelMark.*`) and 30-day sales. **Products, Inventory, Recommendations:** `productPicture()`.
- [x] **Email blocks:** `image` takes `src`, and there is a `products` block (three at most). `createContent`
  takes a template's blocks. Landing image blocks take `src`. Both choose from `LibraryImagePicker`.
- [x] **Galleries draw the real template** (`EmailThumb`, `LandingThumb`, `JourneyMiniPreview`), and an email or
  form template gives what it shows (`sampleEmails.ts`, `formTemplates.ts`).
- [x] **Toolbars:** a state is said once (the store and checkout builders said "Published" three times), and what
  is rare or can't be undone (Clear canvas, Unpublish) sits in the menu, not beside Save.

## Da Vinci: one round over the voice page and the copilot, and its first jobs — 2026-12-25

Every flow of Da Vinci walked by voice, typing and keyboard, at three sizes. The rules are in `src/davinci/`,
each with tests; what only shows in the running app is in `scripts/bug-hunt/davinci/` (start `serve.mjs`, then
`prompts`, `figures`, `voice`, `walks` and `behaviours`; the advisor's answers are replayed from recordings).

- **Conversations** belong to an account (`davinci-history-v3:<account>`); the old shared list goes to the account in
  use. An answer lands in the conversation it was asked in (`useCopilot.land`), the open question is kept with the
  record, and two tabs on one conversation keep both sides (`withOtherTab`).
- **The voice page has one loop** (`converse` in `DaVinciExperience.vue`): the only place that opens the microphone
  after an answer, so it is never open while Da Vinci speaks. What is sent meanwhile waits its turn.
- **A campaign brief** reads a message as a whole (`campaignTurn.ts`): a yes, a change, another job or an answer. Its
  cards carry their brief, so an earlier card acts on its own campaign.
- **Figures:** `revenuePeriod.ts`, `revenueSource.ts` and `moneyAsked.ts` say what was asked; a figure in an advisor's
  answer that is not in the facts sent with the question is not shown.
- **Product drafts** are merged with the form by `draftFields.ts`: a change keeps what was edited by hand, another
  product starts clean. The form is read again for every request.
- **Jobs** (`src/davinci/jobs/`, `useDaVinciJobs.ts`, `DvJobCard`): find an order, what is running low, a coupon
  (Confirm, with Undo), a refund or a cancellation (opens the order's page with the form filled in).
- **Drawer over a page:** `copilot.overlays` (set by `App.vue`), `openBeside` and `makeWay`: where the panel would cover
  the page Da Vinci opens, it steps aside.
- **A missing file never reloads the page on screen** (`staleChunk.ts`): a chart shows `ChartMissing`, and offline
  nothing is loaded afresh. A page that is being opened still is.
- **`useKeptFocus`:** a control that goes away or switches off as it is pressed hands the keyboard on.
- Removed: the 22 recorded lines (9.6 MB) and their script, and the canned conversation data nothing used.

Left for a decision: the orb's drift under reduced motion, and the white microphone on its bright button in the
drawer's voice mode (2.57:1).

## Key pages, round two: useful first — 2026-12-25

The same rule as the two rounds before (useful first, colour only from the content), on the pages they left out. About 100
screens were looked at; the ones that already worked stayed as they are.

- **Orders** — Order detail opens with the products and the money, the customer moved to the side, each status is said once at
  the top and once where it is acted on. The Summary card and the payment card's Amount row are gone: both repeated the total.
  The line Status, Coupon and Discount columns show only when they say something. Fulfillment detail, Subscribers and
  Subscription detail show product pictures.
- **Audiences** — Segments say their rule in plain words (`src/segments/plainWords.ts`) and their share of all contacts; names
  in Segments and Lists are links. Web Tracking is install steps and what was recorded. Contact detail runs newest first, its
  purchases are the contact's own orders, and its averages are worked out, not typed. Users no longer break an address mid-word.
- **Products and stores** — Collections show pictures and a count from one live rule (`src/commerce/collectionRules.ts`,
  `useCollectionProducts`); the sample automated collections have true rules. Stock by location: a zero is quiet and the row
  says Out of stock. Reservations come from open fulfillments (`src/commerce/reservations.ts`) instead of
  another shop's products; an order's hold is changed on its order, a hold made by hand here.
- **Marketing** — `FormThumb` joins `EmailThumb` and `LandingThumb`; the sample campaigns have real emails behind them.
  Campaign report uses `MpColumnChart` and one blue for the funnel.
- **Analytics** — Sales Summary's bar list repeated its table; it is one table with a bar column under a chart over time.
  Campaign and Journey Reports show rates under their counts.
- **API** — `MpColumnChart` columns take an optional `axis`. `EmailThumb` takes `size` sm, md or lg and `LandingThumb` sm or md;
  the defaults look as before.

## One account menu and the "?" menu — 2026-12-25

Jagdeep's proposal (Confluence, "One account menu for the whole Maropost app"), asked for by Akhilesh as an add-on to
the design system roll-out under way. It is built in this app only; `/current` stays as the live app is (until
2026-12-28: see the entry of that day).

- [x] **New:** `MpHelpMenu`, `MpAccountDropdown` (with `account/AccountSwitchList`), `settings/SettingsAskAdmin`,
  `Settings › Background jobs`, and the message for a link to an account you are not a user of (`AccountNoAccess`).
- [x] **`MpUserDropdown`** has the proposal's rows and emits `find`. Its `accounts` and `#extra` are unchanged.
- [x] **Look** has Auto, which follows the computer (`useAppTheme`: `choice` is what was picked, `mode` what is shown).
- [x] **Renamed:** Settings › General is Profile & security, Notifications is Preferences (with time zone and language),
  and Connections is split into API keys and HTTP Post URLs. The old addresses forward.
- [x] An account has a role (`roleIn`, `canManage`): 2000300 is a member's, 2000291 an Admin's, the rest the owner's.
- [x] **The gear is out of the bar** (same day, a follow-up): Settings opens from All settings in the menu, or from the search.

Left for a decision: a member is not shown the keys or the users (the proposal shows the list). The LiquidSky reference
(`npm run qa:export`) was not exported again, so what is built now is still checked against the menu before this.

## Da Vinci: what using it live showed — 2026-12-25

After the round above went live, reviewers used it the way a merchant would. Each point has tests in `tests/davinci/`
(`asAsked`, `figureScope`, `jobs`, `revenuePeriod`) or a case in `scripts/bug-hunt/davinci/behaviours.mjs`.

- **A figure says what it covers** (`figureScope.ts`, `beyondTotal`): a part of the business a total cannot be split by is
  named before the whole shop's figure. A word that is only not known costs a sentence, never the answer. An average, a best
  day and two channels or periods side by side are worked out; a goal and the sales tax lead to the Profit report.
- **Dates:** `datesWritten.ts` turns the ways to write a date into one form ("last months sales", "the first of december",
  "1/11 to 30/11", "on thurs"), and `revenuePeriod.ts` reads that. "The same day last week" is counted from the dates it is
  set beside. After a date is read, any time word that is left over ("yesterday *morning*", "the *first two weeks of*
  December") means it was not the date meant: Da Vinci says so and gives no figure.
- **Orders and refunds** (`jobs/ask.ts`, `besideOrder`): the reason is set aside, the order and the amount are taken out, and
  any word that is left is asked about; nothing is prepared on a guess. The reply names the customer. Customers of one name
  are listed. Only a whole order can be cancelled, and that is said. Coupons are kept in this browser (`mp.commerce.promotions.v1`).
- **The voice page:** a key held down or a button pressed twice counts once, and what a screen reader hears is what the
  hint shows.
- **The checks run against a deployed site** (`live.mjs`): the same scripts, with a count that stops before the paid
  calls go too far.
- **The app bar on a narrow phone:** Quick create gives way to the trial chip up to 400 px (without the chip, at
  344 px and below).
- **Stock is told to the advisor once, by product** (`useDaVinciContext.ts`), with the first names. With the Inventory page's
  count by size and color beside it, one was passed off as the other.


## Da Vinci: useful first — 2026-12-25

The same rule as the key pages, taken to every Da Vinci surface: the drawer, its full page, the landing page, the voice page and
the catalogue helper. The orb, the voice, the greeting's words and the first-visit page are as they were.

- **One card** — `DvAnswerCard` is the frame of every answer (it replaced a hand-drawn frame per card, their icon discs and three
  button layouts). A thing is said once: the sentence is the finding, the card shows the thing.
- **The shop itself** — product pictures on orders, best sellers and low stock (`DvProductPicture`), the journey's own steps, the
  products an engine would show, a segment in plain words. Pictures are looked up when a card is drawn, never kept.
- **Figures** — a kpis card followed by a chart is drawn as one, so conversations kept from before gain it too. A long period's
  preview goes by week; the widget that is added is unchanged.
- **Today** — one count (`useDaVinciToday`) for the start panel, "What needs my attention today?" and the advisor's facts. Sales
  Orders takes `?show=to-ship`, `returns` or `unpaid`, so a row opens the orders it counted.
- **Suggestions** fit the page, the plan and the role, and after an answer its subject; each is sent through the router in a test.
- **Voice page** — the ring frames the microphone only; letterspaced capitals are ordinary text; "How I got this" stands under
  the answer.
- **Full page** — a 760px measure; below 960px the history opens from "Conversations".
- **API** — `DvKpiRow` is drawn inside `DvFigureCard`; `DvLandingHero` takes `today`; tours have a short `line`.

## Da Vinci in an account someone signed up for — 2026-12-25

Its answers read `useAccountRecords`, as the pages do: revenue, orders, stock, product descriptions, a segment's size, the
suggestions and the facts the advisor is given. With nothing sold it says so and gives no figure; after that only the account's
own orders count. A segment there is counted contact by contact (`src/segments/ownCount.ts`), and the demo company's segments
are never taken for the merchant's. The demo company's profit and refunds leave out such an account's orders, as its revenue does. What the prototype can only work out from the demo company (profit, ad spend, goals, sales by source, widgets)
is said to be not there yet. The advisor is told that the campaigns, journeys and segments such an account lists are samples.
`tests/davinci/ownRecords.test.ts` signs an account up and asks; `tests/support/bareRouter.mjs` gives it the page names.

## An account someone signed up for starts empty, on every admin page — 2026-12-25

About 60 pages showed the demo company's rows in a new trial. Plain lists a store states once are now handed over per account by
`keepOwnRows` (`src/stores/ownRows.ts`, kept under `mp.own.<name>.v1:<accountId>`, a number is never given twice); stores that
already kept rows per account leave their samples out; rows that belong to a store or an order are filtered in
`useAccountRecords`; reports are worked out from the account's own orders. A list with no rows shows only its `MpEmptyState`: no
toolbar, table head or pager. The seeded accounts were compared page by page (207 pages of 2000290) and are unchanged.


## Da Vinci: orders and the day — 2026-12-25

The first set of merchant jobs after finding an order, a coupon and a refund.

- **"What needs my attention today?"** is answered by the app, not the advisor (`todayAnswer` in `src/davinci/today.ts`): where to
  begin, then the counts. Tickets that are new or open are counted with the orders, returns, payments and low stock. An account
  with neither orders nor tickets still gets the advisor, and a new trial has none of the demo company's tickets.
- **"Mark orders 128874 and 128873 as shipped"** is read piece by piece (`src/davinci/jobs/ship.ts`): an order, a carrier, a tracking
  number or a small word, else it is asked about. Taking out what is known and looking at what is left, as refunds do, let
  "it should be 128873" and "one item of" through. By number, list, span, customer, "it", "these three" or "the second one".
- **The card** says how each order goes. A tracking number nobody gave is marked as a sample; on hold and not paid stand beside
  the order; what cannot ship is named and left out. Ten at most: more is Sales Orders. Confirm checks the role, each order
  and its label again.
- **A short message under a waiting card is about that card** (`saidToCard` in `jobs/card.ts`), for coupons too: "yes" says which
  button to press, "cancel that" drops the card and never the order, "undo that" points to Undo. "With UPS, tracking …" is for
  the orders on it, and what the card holds stays when it is asked for again.
- **After the press** the result is said aloud in place of the line being read, the keyboard is on Undo, and the second press of a
  double-click opens no row (`DvJobCard`). The result line of `DvAnswerCard` is there before it speaks, for screen readers.
- **The order's history** says "by Da Vinci for" the person. `takeBackShipment` (`useCommerce`) brings an order back as it was, that
  day, also after a refresh, unless something else has happened to it.
- **What is sent of the sample orders is kept for the day** (`mp.commerce.sample-shipments.v1`): shipments, and every step on the
  Fulfillment page. They are made again on every load, so before this a refresh undid it. Two tabs follow each other.
- **The advisor is told only what the plan and the role may see** (`HIDES` in `useDaVinciContext.ts`).
- Sample order #127957 waits for approval, so its fulfillment has not left any more: it was counted as to ship and could not be.

## Da Vinci: products and stock — 2026-12-26

The second set of merchant jobs: a price, a product's place in the store, stock, and draft orders.

- **One reader per job** (`src/davinci/jobs/price.ts`, `inStore.ts`, `stock.ts`, `draftOrder.ts`), together in `goods.ts`. What stands
  where a product is named has to fit the catalogue word for word (`products.ts`): "the red Glide 350" is not the Glide 350, and
  is asked about. The same goes for places (`placesCalled`: by name, town, state or kind) and customers.
- **A request can be written out in full and read the same way again** (`priceSaid`, `shownSaid`, `stockSaid`, `draftSaid`; a test
  sends every sentence through it). Chips send that text, an open question holds it, and "make it $439", "from Bondi instead",
  "add 2 bells" change it (`goodsFollowOn`).
- **A request only the shop can tell** ("hide the Glide 350", "how much is it?") is asked last, where nothing else answers, and
  goes to the advisor when no product is called that (`fits` in `useDaVinciGoods.ts`).
- **The card holds from and to** (`ProductChange` in `src/commerce/productChange.ts`). Confirm is refused when the product or the
  stock has changed since, and Undo when it is no longer as the card left it.
- **Before the press it says what a slip would do:** half the price or less, a loss against the cost, a price on the other side of
  today's ("lower it to $500"), another currency, what the marketplaces and the subscribers keep.
- **Stock follows the Inventory page's rules:** who may approve changes it at once, anyone else sends what they take off for
  approval, under their own name so that they can withdraw it. Movements say "Da Vinci for" the person.
- **A draft order** goes to the business's own buyer, at the price its price list gives it, in its store; "the same as last time"
  is its last order at today's prices. It is saved as a draft and reaches nobody.
- **The demo company's products and drafts keep a change for the day** (`mp.commerce.sample-products.v1`, `sample-drafts.v1`), as
  its shipments do: price, crossed-out price, status and hidden, whoever changed them. Before this a refresh undid it.
- **A marketplace lists what the product costs now** (`priceOf` in `listingsFor`): it kept the price the catalogue started with.
- **"What needs my attention today?" where nothing can be counted** says so: the next setup step in a new account, the email
  campaigns for a person who sees neither orders nor tickets. The advisor is told never to call that clear.
- **Nothing that was said is dropped.** A limit ("in store only", "max $480", "for new customers"), a second half ("5 to SoHo"), a
  correction ("no, 12"), a time to come or a "not damaged" is acted on, offered next, or said back. A name with more than a name
  in it goes to the advisor, and no button is offered that would lose the rest (`isMisread`).
- **An open question takes "yes", "no", "both", "2" and more than it asked** ("in Bondi, they were stolen"). A new request that
  names a product starts afresh: nothing of the unanswered one goes into it. Rows under "Which one is it?" are the answer (`JobAct`
  of kind `answer`), and the person's bubble shows the words on what they pressed (`src/davinci/pressed.ts`).
- **A button finds the same thing again.** A size's code in the product's own SKU is that size, not part of the name, and what
  shares its name with another product is asked for by SKU (`saidAs`).
- **Undo is exact.** A move keeps what both places had, a draft everything that is in it and when it was made. A stock change and its
  Undo leave a count that waits as it was (`UNDONE` in `src/commerce/stocktake.ts`). Only the person who sent a request withdraws it.
- **The product's page and its wizard take over a change made beside them** (price, status, hidden): Save wrote the old one back.
- **A draft keeps the business it is for** (`DraftOrder.companyId`): the list shows and finds it, and its order goes to that shop.

## `/current` gets the new account menu — 2026-12-28

Leadership compared the app with the target and asked for the account button, Help and Settings under the profile in
this release, so `/current`, which the developers build from, has them.

- [x] `src/current/shell/`: `CurrentAccountMenu` (the account button), `CurrentHelpMenu` ("?") and `CurrentUserMenu` in the
  target's shape. `CurrentAccountList` is the one list of accounts, and `accounts.ts` who is signed in.
- [x] The Settings gear is out of the bar: All Settings in the user menu opens Settings.
- [x] Rows keep live's names, and nothing leads outside `/current` but the help links (`docs/current-app/specs/shell.md` ›
  Deviations).

Left as live has them: the side menu's order and its groups without headings, and "Merchandising (Unified)".

### The profile menu's rows, from the proposal — 2026-12-28

- [x] `CurrentUserMenu` has the rows, names and order of Jagdeep's One account menu proposal, with your role on the account
  card and in the account list, Auto in Look, and Find any page or setting.
- [x] `src/current/nav/findPages.ts` is the menu's rows and what the top bar's search finds (side menu, user menu, Settings).
- [x] **New page:** Settings › API keys at `/current`, as the proposal draws it (`docs/current-app/specs/settings-api-keys.md`).
- [x] **Renamed pages:** Users & permissions → Users & roles, Process Queue → Background jobs, API Keys → API keys.
- [x] **One line a row** in Quick create, Help, DaVinci and the user menu at `/current`: no second lines, `component.menu.itemHeight`,
  the same groups. The future app's menus keep theirs.
- [x] **Filter sits in the table card** on eleven `/current` lists that had it in the page head (Sales Orders, Returns, Fulfillments,
  Products, Collections, Product Tax Category, Price Lists, Product Categories, Shipping Zones, Custom Shipping, Storefront
  Campaigns), as in the Data Table pattern. Export, Import and New stay in the head.
- [x] **A table's select is the round pill** on seventeen `/current` pages (`src/current/kit/CurFilterSelect.vue`): the toolbar's
  one-choice quick filter, `MpFilterButton` with a chevron and a menu. A box with 10px corners is a form's field.
- [x] **No greeting on the dashboards** at `/current`: Marketing and Service had "Good Afternoon, Alex!" under the title.

Open: the Connections page's address (the proposal forwards it to Integrations; its Infusionsoft setup has no home yet), and what a member sees.

## Da Vinci: marketing — 2026-12-28

The third set of merchant jobs: journeys and campaigns, text messages, contacts.

- **One reader per job** (`src/davinci/jobs/campaigns.ts`, `textMessage.ts`, `people.ts`), together in `marketing.ts`, in the shape of the
  products' ones: each request can be written out in full and read the same way again (`…Said`), an open question holds it, and
  "pause it", "no, the birthday one", "compare it with the last one", "make it say …" change it (`marketingFollowOn`). What only the
  account can tell ("pause the abandoned cart") is asked last (`fits`).
- **"All" keeps the name beside it:** "both spring campaigns", "all the campaigns on March 20", "all but the welcome journey" (`except`).
  An exception nobody can find picks nothing.
- **Whom is looked up in one place** (`lookUp` in `useDaVinciContacts.ts`), for a tag, a file and a text: a list or a segment by its whole
  name or by the words in it, a tag, people by name, two groups together, all but one, fewer of a group ("VIPs who spent over
  $1,000"). What can't be looked up is said, never dropped.
- **Who is in it** is `src/composables/useAudienceMembers.ts`, which the Lists page's own export uses too. A list or a segment of the demo
  company holds as many as its page says, who fit it (`src/segments/members.ts`), by the tags they came with; the shoppers of a store
  are on its list. A description ("everyone who spent over $2,000") is everyone who fits, subscribed or not, as All Contacts counts.
- **A card is pressed for the people it was made for** (`printOf`), and not for as many others.
- **Pausing says who is in it** and marks what the campaign held (`stampOf`): Undo gives it its day back only while nobody has worked on
  it and that day is still to come, and says how each one stands. A text campaign can be paused on its own page too.
- **Sending is never done here.** "Send the spring campaign", "launch the referral journey" open the one that is there (`sendAsked`,
  `isWaiting` in the router's context); a new one is drafted only where there is none of that name.
- **Two side by side** is a table with the report's own figures (`campaignRates.ts`), the better value in bold. More sent is not
  better, and is not bold. "The one before" is the one sent before the other. An email and a text are not set side by side.
- **A text message** is drawn as it arrives (`MpChatBubble`), with its length and the opt-out line. It is read to its very end ("we are
  closed today"), claims nothing that was not said ("20% off helmets" is not "20% off"), and new words from the advisor carry no
  promise nobody made. Its audiences and counts are the SMS page's own (`useTextAudiences.ts`).
- **How a text is written is not what it is about** (`TextAsk.style`): "in Spanish", "with emojis", "funny" go to the advisor, whose words are
  checked for promises in the usual languages too (`PROMISES_ABROAD`). When it has none, the card says what is not in it.
- **Finding who is in a group reads the contacts past Vue** (`everyone` in `useAudienceMembers.ts`): 54,000 of them through proxies held the
  page for half a second.
- **Tags put on many at once** are kept for the day (`src/segments/tagChanges.ts`, one bit per contact) and put on again after a reload,
  since the demo company's contacts are made anew on every load. Undo takes the tag off exactly those who got it, the later change
  first. The Tags page counts the contacts, and a new name or a delete there reaches them. All Contacts filters by a tag (`?tag=`).
- **"In a while"** means lapsed (90 days) wherever a segment is described; the words were dropped, which left everyone who never bought.
- **The greeting no longer waits for the opening sound** when the connection stalls: it goes on after one second.

## Da Vinci: customer service — 2026-12-28

The fourth set of merchant jobs: support tickets.

- **One reader** (`src/davinci/jobs/tickets.ts`) for summing up, listing, changing and answering, in the shape of the other sets: `…Said`
  writes a request out in full, an open question holds it, `ticketFollowOn` reads "to Sushant instead", "close the second one", "say it
  ships on Monday". It is asked first, because a reply can be about a refund, a coupon or a parcel.
- **Which ticket** is never guessed: "this ticket" is the one on the page, "it" the one we were talking about; several that fit are
  listed, and a row under a question is its answer. "Them", after a list that was cut, is the ones that were listed, and the card says so.
- **A reply is written from what the order says** (`src/service/answer.ts`): refunded, cancelled, sent, or not sent yet, and only what is
  certain. "Shipped" is "was sent", never "is on its way"; a sale at the register was never sent; a refund recorded by hand may not have
  been paid out; an order that was not charged has nothing to give back. The order is the one the customer names, before the linked one,
  and a number that is not theirs is said to be so. Without one order it asks which; where the app knows nothing, it says so. After the
  team has answered, it does not start again. An internal note is never in it. It goes into the ticket's reply box above
  the sign-off (`src/service/drafts.ts`), under what somebody has written there, and a person sends it.
- **A stranger's words do not go to the advisor.** What a customer wrote, a subject and a note are on the card (`bubbles`, `rows`), and not
  in Da Vinci's message, which the advisor gets as history. It is told the number of the ticket that is open, and nothing else of it.
- **"Solved" is no state here.** "Close the solved ones" lists those the team answered and the customer has not written back to, and asks.
  Closing one that waits for an answer, or has an unsent reply, says so.
- **Undo** gives each ticket back to whoever had it, and leaves alone what somebody changed since. On a reply it looks at the whole box (Cc,
  attachments, a note behind it), and not only at the words. A forward in the box is never written into.
- **"Waiting for an answer"** leaves out what the team has answered, and says how many are new or open, which is what the page and Today count.
  Where the Tickets page has no filter for a list, the answer says so.
- **Giving a ticket to somebody else** needs "Assign & escalate"; taking one needs only the right to edit. A plan without the Service Cloud is
  told so: the pages themselves open in every plan that has not ended, so the menu's own rule is asked (`placeRef(…).locked`).
- **"If he orders 200"** is no order number (`ORDER_NUMBER`), and a style that came back without words is said to be missing, for texts too.

## Da Vinci: the rest of the business — 2026-12-28

The fifth and last set of merchant jobs: subscriptions, business accounts, trade invoices and invitations.

- **Two readers**: `src/davinci/jobs/subscriptions.ts` (whose, which ones, skip / move / pause / resume, and what its page finishes) and
  `src/davinci/jobs/business.ts` (applications, invoices, an invitation, and the union the rest of the app uses). They are asked before orders and
  coupons: "cancel Emma's subscription" is no order. The merchant's own ("cancel my subscription", "my Maropost invoice") is left to the advisor.
- **On the button**: a delivery is skipped or moved, a subscription paused or resumed. The card carries the subscription as it stood; another one when
  the button is pressed is left alone, and Undo puts that very one back, unless something else has happened to it since.
- **On the page**: a cancellation, a charge or a retry, another plan, quantity, product or address (`SubscriptionDetail?start=`), a decision on an
  application, a payment (`TradeInvoices?invoice=`) and an invitation. The address of a person never goes into the address of a page: the invitation is
  handed over in the store (`useRbac().inviteDraft`) and taken once.
- **A form opens after the address is tidied**, not before: a drawer closes when the address changes.
- **Whoever is named is meant**, never the one on the card or the page; two customers of one name are asked about, also when it could be done for one of
  them only. An answer to "whose?" keeps what was not understood in the request.
- **A list of days** counts every charge in them, not only the next one; "failed", "paused" and "cancelled" go by the day it happened.
- **"Until March", "the next two deliveries"** are not what the button does. Da Vinci says so and offers what it can do.
- **The advisor is told** how many subscriptions there are and how they stand, how many applications wait, and which company owes what. Without the last, it
  said that a company with two unpaid invoices owed nothing.
- **Two sentences are two requests** ("Assign ticket 1519 to Priya. Set its priority to high."), and somebody who is removed "from my account" is no product.

## Inter everywhere — 2026-12-28

- [x] Vuetify's text utilities (`text-body-2`, `text-caption`, `text-h6` and the rest) and its badge name Roboto, which the app
  never loads, so that text fell to Arial or Helvetica where Roboto is not installed. One rule in `src/styles/global.scss`
  makes them take the font around them, and drops the letter spacing they add for Roboto (`text-overline` and
  `text-button` keep theirs). Sizes, weights and line heights are as before.
- [x] Figures of one width (`tabular-nums`) are for a table's end-aligned columns, not every cell: in Inter they also widen the
  hyphen ("Long - Tail E - Bike"). A figure in another column takes `.num` or `.mp-money`.

## `/current` widgets tell what UAT's tell — 2026-12-28

- [x] Product owner: "for now we will keep widget information same UAT in current". The dev team builds UAT to match `/current`, so
  anything extra there is work nobody asked for. Taken out: Contact Search's contacts (Marketing) and their spend and orders
  (Service), the foot of Average Contact Lifecycle and Total Campaign Revenue, the revenue's change, the Calendar's last and next
  campaign. Put in, because UAT has them: Retail's Add register, Recent Sent Campaigns' last 10, 15 and 20, shares in Email
  Address by Domain. Each was read on UAT first (Light theme, accounts 2000290 and 2000291).
- [ ] The ⓘ icons still have no tooltip; UAT's have one each.

## `/current` Create New Campaign has large cards — 2026-12-28

- [x] Product owner: "make email campaign screen card bigger with icons like UAT". The two types are square cards with live's own
  drawings (`CampaignArt.vue`) over the name, in place of small option cards. New Form and New Journey are not changed.

## `/current` has one account switcher — 2026-12-30

- [x] Product owner, agreed with the team: one account switcher is enough, the one in the account menu. The account button is out
  of the `/current` bar (`CurrentAccountMenu.vue` deleted, with the rules that let a long account name give way); Switch in
  `CurrentUserMenu` is the way at every width, as in UAT's Marobase look. The future app keeps `MpAccountDropdown` in its bar.

## The partner portal, every side — 2026-12-31

- [x] New at `/partners` (the partner), `/apps` and `/agencies` (merchants) and `/partner-admin` (Maropost), over one set of records
  (`src/stores/usePartnerNetwork.ts`), so what one side does the others show. Decisions, what is new and what today's portal has already,
  and open questions: `docs/partner-portal/decisions.md`.
- [x] `MpStatusChip` has a `partner` type: reviews of apps, themes and profiles, referrals, sandbox accounts and handing one over, team,
  agreement and applications.
- [x] `ProductMediaField` says "There is room for 4 pictures" when too many are dropped, in place of "A product has up to 4": an app's
  listing uses the field too.
- [x] `useOpenRecord` (`src/composables/`): a record shown in a drawer and named by `?open=`. `MpDrawerWrapper` closes itself on every change
  of address, so a page that puts the open record in the address has to open it after that change, not with it. `useNewForm`, beside it,
  opens a page's form for `?new=1` (the search, a step on Home), and `useFindInList` shows one record in a list for `?find=`; both take their
  word out of the address again. A second record chosen while one is open opens too: the drawer closing itself used to clear it.
- [x] The portal's bar has a search and a bell. For them `MpSearchBar` takes `panelWidth` and an `#empty` slot, and points a screen reader at no
  row when there is none; `MpNotificationsMenu` takes `feed`. Without them each is as before. `NavGroup.exact` marks a menu row as the current
  page on its own page only: every page of the portal said "Home, current page" to a screen reader.
- [x] `useQuickFilter` (`src/composables/`): what a list needs for the quick filter of `MpDataTableToolbar`. Maropost's lists of partners,
  submissions and accounts use it.
- [x] Reviewed by four people, each finding checked by another, and fixed: the bell told an agency nothing about its profile, one opened
  review marked another as read, Maropost's search showed partners' drafts, a second Enter in the search opened a form, sorting Maropost's
  accounts doubled rows, and names with "&" were not found by "and". `tests/partners/bar.test.ts` now fails on each of them.
- [x] `useKeepClickedField` (`src/composables/`), in the portal's frame and its public forms: Vuetify 3.12 gives the focus back to a list
  (`v-select`, `v-autocomplete`, `v-combobox`) once its menu has closed, also when the person has clicked on another field by then. What they
  typed next went to the list.
- [ ] Known: the same in the rest of the app, wherever a list stands beside other fields. The composable in App.vue would cure it.
- [x] A page's current row in the menu (`NavGroup.exact`) stays marked with a slash or a query in the address; `MpSearchBar` closes on Tab
  when it found nothing; a page of the portal or `/current` that loads itself afresh draws nothing before that, and is dark from the start.
- [x] The links to the portal's sides moved from the user menu to an icon of their own, and the partner is switched as an account is in the
  app: `_account-pill.scss` and `account/SwitchList` came out of `MpAccountDropdown` and `AccountSwitchList`, which look as before.
- [x] The partner portal waits for its first page before it is drawn (`src/main.ts`), as `/current` does: every address of it showed the
  merchant's menu for a moment. A first page that cannot load mounts the app too, so the message about it shows; `/current` was blank then.
- [ ] Known: the letters in the app's own "+" menu (AppBar, CurrentAppBar) do nothing until the focus is inside the menu.
- [x] Compared with other partner programmes, app stores and to-do lists, then clicked through as an agency, an app maker, Maropost and by
  keyboard on a phone: what each found is fixed. The ones that cost work or money: Home's month of earnings opened once and never again; a
  reply or a listing was lost by leaving the page; a plan could cost less than nothing; a live app could be saved without its description;
  one kept record that no longer fits threw away all the others (`usableBook` in `src/partners/storage.ts` keeps them now).
- [x] `PartnerSaveBar`: a long form's Save and Discard at the foot of the window. The portal's frame clips its corners with `overflow: clip`,
  not `hidden`, as nothing sticks inside `hidden`. The app's own `.mp-content-frame` still hides.
- [x] The tier sets what a partner earns (`src/partners/rates.ts`), and Maropost raises a partner that has what the next one takes.
- [x] Read by three reviewers before the merge, with the clock set to January too. Fixed: a second change of tier rewrote past months, a sale
  moved with the month when a kept app was read later, a payout on hold did not say so on every page, a partner opened in one tab switched
  the other and lost what was typed there, and an applicant could get the ID of a partner that was there.
- [x] After the merge: what is typed in a drawer's form was lost without a question from the menu, the top bar, Back or another partner
  (`PartnerFormDrawer`, `anyChange` in `useDirtyLeaveGuard`), a half-written reply by another tab of the page, Help opened behind an open
  drawer, and the save bar lay over the field that Tab had reached.
- [ ] Not looked at: the merchant app's own drawers, whose menu stays in reach beside them too.
- [x] Today's portal or the future one is the tab's own choice (`settle()` in `PartnerLayout.vue`). Kept for the browser, a link to one of
  them switched the other in the next tab, and Back from today's portal stayed in it. Each step in the history keeps the view it was seen in.
- [x] "Skip to main content" (App.vue) lies over the bar, where it can be read, and leads past the portal's own menu and bar.
- [x] Audit and redesign of the key pages (home, my apps, one app, referrals, app store, directory, overview, app pipeline): tasks in three
  groups, figures as one short card on a phone (`PartnerFigures`), what is next for every app, late items said in words and colour, apps told
  apart by their drawing, a live app opening on its stores and reviews.

## The partner portal after its first review — 2027-01-01

- [x] Today's portal has an address of its own, `/partners-today`, under a strip that says what it is. This replaces the tab's own choice
  above: one address showed two portals. `PORTAL_ROUTE` and `enterPortal` (`src/partners/menu.ts`) decide, and links with `?view=` still work.
- [x] Renamed on Maropost's side: Agency profiles is now Agency partners. The address stays `/partner-admin/profiles`.
- [x] An agency is Platinum from 50 active customers and a rating of 4.5, and stands in the top group of the directory, not in first place.
- [x] The directory says who comes first: the best match, the tier, then rating and number of reviews. Each tier has a heading, and there
  are 20 to a page, each page a step for Back.
- [x] The current page of every `v-pagination` was a solid block that hid its number: the tint rule in `global.scss` set the border opacity
  on the list, and Vuetify's theme class set it back to 1 on each button. The rule now names the button.
- [x] `demo:sweep` opens the partner portal's pages again, those of today's portal too: it did not know a parameter without a slash before it.

## The partner portal: two people, reports and own terms — 2027-01-02

- [x] New page at Maropost, Approvals (`/partner-admin/approvals`): freezing an app, suspending a partner, bringing either back and terms of a
  partner's own all take a second person. The rules are `src/partners/approvals.ts` and `suspension.ts`; decisions 29 to 36 in
  `docs/partner-portal/decisions.md` say what is still to confirm.
- [x] New page for each partner (`/partner-admin/partners/:companyId`). Moved there from the rows of Partners: the tier, which is now set in a
  dialog that says first what it changes, and the button that raises a partner. The row opens the page.
- [x] Sales by app (Apps, Sales; a live app's page) and by agency (Agency partners), each with a CSV. `src/partners/reports.ts` cuts them out of
  the statements App billing adds up, and a test holds the two together.
- [x] A partner's own terms are a version of its agreement. `termsOf(company, own)` is the one place a rate comes from: the tier table, the help
  chat, Earnings and App billing read the tier's rate before and would have disagreed.
- [x] Who accepts the standard terms on Become a partner is in at once when its details fit. The tick for the terms is a choice of two now.
- [x] `MpStatusChip`, type `partner`: Frozen, Stopped, Suspended and the states of a request.
- [x] `PartnerSayDialog` and `PartnerTermRows` are new (Product/Partners). `PartnerTierTable` takes `yours`, what a partner agreed on for itself.
- [x] Earnings: an amount on hold no longer names a payout day, and months that waited go out on one day, as one figure on Home.
- [x] Four reviewers, each finding checked by a second one, then fixed. The ones that mattered: from a form left open in another tab one person
  could undo what two had decided (`ask` in `usePartnerAdmin` looks at what there is to do); a refused company was in at once under a slightly
  different name; new terms took the number of the ones they replaced, so a tick set for 15% signed 5%; terms that wait for a signature could not
  be taken back; a suspended partner could still send what was open. Every action that can come too late says so (`TOO_LATE`) and changes nothing.
- [x] One part of a kept book that does not fit costs only itself: an application, a request or a tier too, as a record did already.
- [x] A `watch` on a getter that makes a new array runs on every change of anything: a reason being typed in Approvals, Themes or Submissions
  was lost when another tab changed something. Watch the values, as `watch([() => a, () => b], …)`.
- [x] `PartnerFormDrawer` has `#footerStart`, and is the drawer of Approvals, Applied and Themes too: Escape and the X ask before a reason is lost.
- [ ] Known: nothing proves that who applies owns the address; an email with a link would.

## The partner portal after its first day live — 2027-01-02

- [x] Three people who had not seen it tried it on the live site, and a second one repeated each finding: 36 held up, 35 are fixed here.
- [x] A field with `auto-grow` did not grow, anywhere in the app: our `min-height` for outlined fields took the place of the one Vuetify
  computes. `settings-form.scss` reads it now, with this ramp's own padding, so a field that holds no more than its rows is as tall as before.
  Da Vinci's question box got a limit of eight rows with that.
- [x] `MpDialog`: a field in a fullscreen dialog was stretched over the screen (the portal's search on a phone). It no longer grows, as in the drawer.
- [x] `MpDialog` and `MpDrawerWrapper`: a double click on what opens one closed it again. For 400 ms a click beside it does nothing, and the
  field that has the cursor keeps it (`useOneClickOpens`).
- [x] A long word breaks in `MpPageHeader`, `MpDialog`, `MpDrawerWrapper`, `MpEmptyState`, `.mp-label-value` and the switchers; it ran under
  the buttons or out of the card.
- [x] One "Discard changes" is for everything on the screen: a page and a dialog over it that both held something asked in turns, without end
  (`useDirtyLeaveGuard`).
- [x] `PartnerLeaveQuestion`: Back or a link asks before something typed in a dialog, Become a partner or Get started is lost.
- [x] A button that makes way for the next decision in the same place (Start testing, then Approve) no longer passes a double click on
  (`useNewButton`): that approved an app without a test.
- [x] `useTabInAddress`: a tab in the address on a page that also opens records in a drawer (Approvals, Themes). A link to a request that is not
  here says so.
- [x] What a partner does too late says so in the portal too, such as Go live on an app that was frozen meanwhile.
- [x] The warning that a browser keeps nothing spoke of a demo store and its pictures on every page; `keepInBrowser` takes words of its own.
- [ ] Known: on a slow connection the first page of the whole prototype is white until its first file has arrived.
